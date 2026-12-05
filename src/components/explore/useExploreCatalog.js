import { useEffect, useMemo, useRef, useState } from "react";
import {
	createTCGdexCard,
	fetchTCGdexSetCards,
	fetchTCGdexSets,
	getTCGdexCardDetails,
	getTCGdexVariantOptions,
} from "../../services/tcgdex";
import { sortCards } from "../cards/cardGridUtils";

const pageSize = 24;
const getVariantEntryId = (cardId, variant) => `${cardId}::${variant.key}`;

function getErrorMessage(error, fallback) {
	return error instanceof Error ? error.message : fallback;
}

export default function useExploreCatalog({
	collectionCards,
	watchlistCards,
	onAddCards,
}) {
	const [game, setGame] = useState("tcg");
	const [language, setLanguage] = useState("en");
	const [sets, setSets] = useState([]);
	const [setsStatus, setSetsStatus] = useState("loading");
	const [selectedSetId, setSelectedSetId] = useState("");
	const [setCards, setSetCards] = useState([]);
	const [cardsStatus, setCardsStatus] = useState("idle");
	const [query, setQuery] = useState("");
	const [sortBy, setSortBy] = useState("number-asc");
	const [destination, setDestination] = useState("collection");
	const [variantData, setVariantData] = useState({});
	const [selectedVariantIds, setSelectedVariantIds] = useState([]);
	const variantRequests = useRef(new Map());
	const [page, setPage] = useState(0);
	const [error, setError] = useState("");
	const [addError, setAddError] = useState("");
	const [success, setSuccess] = useState("");
	const [isAdding, setIsAdding] = useState(false);

	useEffect(() => {
		const controller = new AbortController();
		setSetsStatus("loading");
		setSets([]);
		setSelectedSetId("");
		setSetCards([]);
		setVariantData({});
		setSelectedVariantIds([]);
		setQuery("");
		setPage(0);
		setError("");
		setAddError("");
		setSuccess("");

		fetchTCGdexSets(game, language, controller.signal)
			.then((results) => {
				if (controller.signal.aborted) return;
				setSets(results);
				setSetsStatus("ready");
				setSelectedSetId(results.at(-1)?.id || "");
			})
			.catch((requestError) => {
				if (!controller.signal.aborted) {
					setError(
						getErrorMessage(
							requestError,
							"Could not load sets from TCGdex.",
						),
					);
					setSetsStatus("error");
				}
			});

		return () => {
			controller.abort();
			variantRequests.current.forEach((request) => request.controller.abort());
			variantRequests.current.clear();
		};
	}, [game, language]);

	useEffect(() => {
		if (!selectedSetId) {
			setSetCards([]);
			setCardsStatus("idle");
			return undefined;
		}

		const controller = new AbortController();
		setCardsStatus("loading");
		setSetCards([]);
		setVariantData({});
		setSelectedVariantIds([]);
		setPage(0);
		setError("");
		setSuccess("");

		fetchTCGdexSetCards(selectedSetId, language, controller.signal)
			.then((set) => {
				if (controller.signal.aborted) return;
				setSetCards(set.cards);
				setCardsStatus("ready");
			})
			.catch((requestError) => {
				if (!controller.signal.aborted) {
					setError(
						getErrorMessage(
							requestError,
							"Could not load cards for this set.",
						),
					);
					setCardsStatus("error");
				}
			});

		return () => {
			controller.abort();
			variantRequests.current.forEach((request) => request.controller.abort());
			variantRequests.current.clear();
		};
	}, [selectedSetId, language]);

	const availableCards =
		destination === "collection" ? collectionCards : watchlistCards;
	const existingIds = useMemo(
		() => new Set(availableCards.map((card) => card.id)),
		[availableCards],
	);
	const filteredCards = useMemo(() => {
		const normalizedQuery = query.trim().toLowerCase();
		const filtered = setCards.filter(
			(card) =>
				!normalizedQuery ||
				`${card.name} ${card.localId}`
					.toLowerCase()
					.includes(normalizedQuery),
		);
		return sortCards(filtered, sortBy);
	}, [setCards, query, sortBy]);
	const pageCount = Math.max(1, Math.ceil(filteredCards.length / pageSize));
	const visibleCards = useMemo(
		() => filteredCards.slice(page * pageSize, (page + 1) * pageSize),
		[filteredCards, page],
	);
	const selectedSet = sets.find((set) => set.id === selectedSetId);
	const visibleVariantEntries = useMemo(
		() =>
			visibleCards.flatMap((card) => {
				const cardVariants = variantData[card.id];
				if (cardVariants?.status !== "ready") return [];
				return cardVariants.variants.map((variant) => ({
					card,
					details: cardVariants.details,
					variant,
					entryId: getVariantEntryId(card.id, variant),
				}));
			}),
		[visibleCards, variantData],
	);
	const selectableVisibleVariants = visibleVariantEntries.filter(
		(entry) => !existingIds.has(entry.entryId),
	);
	const allVisibleVariantsReady =
		visibleCards.length > 0 &&
		visibleCards.every((card) => variantData[card.id]?.status === "ready");
	const hasPendingVariantRows = visibleCards.some(
		(card) => variantData[card.id]?.status !== "ready",
	);
	const allVisibleSelected =
		selectableVisibleVariants.length > 0 &&
		selectableVisibleVariants.every((entry) =>
			selectedVariantIds.includes(entry.entryId),
		);
	const selectedCards = useMemo(
		() =>
			setCards.flatMap((card) => {
				const cardVariants = variantData[card.id];
				if (cardVariants?.status !== "ready") return [];
				return cardVariants.variants
					.filter((variant) => {
						const entryId = getVariantEntryId(card.id, variant);
						return (
							selectedVariantIds.includes(entryId) &&
							!existingIds.has(entryId)
						);
					})
					.map((variant) => ({
						details: cardVariants.details,
						variant,
					}));
			}),
		[setCards, variantData, selectedVariantIds, existingIds],
	);

	const clearVariantSelections = () => {
		variantRequests.current.forEach((request) => request.controller.abort());
		variantRequests.current.clear();
		setVariantData({});
		setSelectedVariantIds([]);
	};

	const loadCardVariants = (card) => {
		if (variantData[card.id]?.status === "ready") return Promise.resolve();
		const existingRequest = variantRequests.current.get(card.id);
		if (existingRequest) return existingRequest.promise;

		const controller = new AbortController();
		setVariantData((current) => ({
			...current,
			[card.id]: { status: "loading" },
		}));
		const promise = getTCGdexCardDetails(card.id, language, controller.signal)
			.then((details) => {
				if (controller.signal.aborted) return;
				const variants = getTCGdexVariantOptions(details);
				setVariantData((current) => ({
					...current,
					[card.id]: { status: "ready", details, variants },
				}));
			})
			.catch((requestError) => {
				if (!controller.signal.aborted) {
					setVariantData((current) => ({
						...current,
						[card.id]: {
							status: "error",
							message: getErrorMessage(
								requestError,
								"Could not load print variants.",
							),
						},
					}));
				}
			})
			.finally(() => {
				if (variantRequests.current.get(card.id)?.controller === controller) {
					variantRequests.current.delete(card.id);
				}
			});
		variantRequests.current.set(card.id, { controller, promise });
		return promise;
	};

	useEffect(() => {
		if (cardsStatus !== "ready") return undefined;
		let cancelled = false;

		const loadVisibleVariants = async () => {
			for (let index = 0; index < visibleCards.length; index += 6) {
				await Promise.all(
					visibleCards
						.slice(index, index + 6)
						.map((card) => loadCardVariants(card)),
				);
				if (cancelled) return;
			}
		};

		loadVisibleVariants();
		return () => {
			cancelled = true;
			visibleCards.forEach((card) => {
				const request = variantRequests.current.get(card.id);
				if (!request) return;
				request.controller.abort();
				variantRequests.current.delete(card.id);
			});
		};
	}, [cardsStatus, visibleCards, language, selectedSetId]);

	const toggleVisibleCards = () => {
		const visibleIds = selectableVisibleVariants.map((entry) => entry.entryId);
		setSelectedVariantIds((current) =>
			allVisibleSelected
				? current.filter((id) => !visibleIds.includes(id))
				: [...new Set([...current, ...visibleIds])],
		);
	};

	const addSelectedCards = () => {
		if (selectedCards.length === 0) return;

		setIsAdding(true);
		setAddError("");
		setSuccess("");
		try {
			const cards = selectedCards.map(({ details, variant }) =>
				createTCGdexCard(details, variant, language),
			);
			onAddCards(destination, cards);
			setSelectedVariantIds([]);
			setSuccess(
				`Added ${cards.length} ${cards.length === 1 ? "card" : "cards"} to your ${destination}.`,
			);
		} catch (requestError) {
			setAddError(
				getErrorMessage(requestError, "Could not add the selected cards."),
			);
		} finally {
			setIsAdding(false);
		}
	};

	const clearSearch = () => {
		setQuery("");
		setPage(0);
	};

	return {
		addError,
		addSelectedCards,
		allVisibleSelected,
		allVisibleVariantsReady,
		cardsStatus,
		clearSearch,
		clearVariantSelections,
		destination,
		error,
		existingIds,
		filteredCards,
		game,
		hasPendingVariantRows,
		isAdding,
		language,
		loadCardVariants,
		page,
		pageCount,
		query,
		selectedCount: selectedCards.length,
		selectedSet,
		selectedSetId,
		selectedVariantIds,
		selectableVisibleVariants,
		sets,
		setsStatus,
		setAddError,
		setDestination,
		setGame,
		setLanguage,
		setPage,
		setQuery,
		setSelectedSetId,
		setSelectedVariantIds,
		setSortBy,
		setSuccess,
		sortBy,
		success,
		variantData,
		visibleCards,
		visibleVariantEntries,
		toggleVisibleCards,
	};
}
