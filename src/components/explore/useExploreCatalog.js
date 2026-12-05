import { useEffect, useMemo, useRef, useState } from "react";
import {
	createTCGdexCard,
	fetchTCGdexSetCards,
	fetchTCGdexSets,
	getTCGdexCardDetails,
	getTCGdexVariantOptions,
	searchTCGdexCatalogCards,
} from "../../services/tcgdex";
import { searchCameoCards } from "../../services/cameoDatabase";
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
	const [setCardsStatus, setSetCardsStatus] = useState("idle");
	const [searchCards, setSearchCards] = useState([]);
	const [searchStatus, setSearchStatus] = useState("idle");
	const [includeCameos, setIncludeCameos] = useState(false);
	const [cameoCards, setCameoCards] = useState([]);
	const [cameoStatus, setCameoStatus] = useState("idle");
	const [cameoError, setCameoError] = useState("");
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
		setSearchCards([]);
		setSearchStatus("idle");
		setCameoCards([]);
		setCameoStatus("idle");
		setCameoError("");
		if (game === "pocket") setIncludeCameos(false);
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
				setSelectedSetId("");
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
			setSetCardsStatus("idle");
			return undefined;
		}

		const controller = new AbortController();
		setSetCardsStatus("loading");
		setSetCards([]);
		setVariantData({});
		setSelectedVariantIds([]);
		setPage(0);
		setError("");
		setSuccess("");

		fetchTCGdexSetCards(selectedSetId, language, controller.signal)
			.then((set) => {
				if (controller.signal.aborted) return;
				setSetCards(
					set.cards.map((card) => ({ ...card, setId: selectedSetId })),
				);
				setSetCardsStatus("ready");
			})
			.catch((requestError) => {
				if (!controller.signal.aborted) {
					setError(
						getErrorMessage(
							requestError,
							"Could not load cards for this set.",
						),
					);
					setSetCardsStatus("error");
				}
			});

		return () => {
			controller.abort();
			variantRequests.current.forEach((request) => request.controller.abort());
			variantRequests.current.clear();
		};
	}, [selectedSetId, language]);

	useEffect(() => {
		const normalizedQuery = query.trim();
		if (normalizedQuery.length < 2) {
			setSearchCards([]);
			setSearchStatus("idle");
			return undefined;
		}
		if (setsStatus !== "ready") {
			setSearchStatus("loading");
			return undefined;
		}

		const controller = new AbortController();
		setSearchCards([]);
		setSearchStatus("loading");
		const timeout = window.setTimeout(async () => {
			setError("");
			try {
				const results = await searchTCGdexCatalogCards(
					normalizedQuery,
					language,
					controller.signal,
				);
				if (controller.signal.aborted) return;
				const setsById = [...sets].sort(
					(first, second) => second.id.length - first.id.length,
				);
				const mappedResults = results.flatMap((card) => {
					const set = setsById.find((entry) =>
						card.id.startsWith(`${entry.id}-`),
					);
					return set ? [{ ...card, setId: set.id }] : [];
				});
				setSearchCards(mappedResults);
				setSearchStatus("ready");
			} catch (searchError) {
				if (!controller.signal.aborted) {
					setError(
						getErrorMessage(
							searchError,
							"Could not search cards in the TCGdex catalog.",
						),
					);
					setSearchStatus("error");
				}
			}
		}, 300);

		return () => {
			window.clearTimeout(timeout);
			controller.abort();
		};
	}, [query, sets, setsStatus, language]);

	useEffect(() => {
		const normalizedQuery = query.trim();
		if (!includeCameos || normalizedQuery.length < 2) {
			setCameoCards([]);
			setCameoStatus("idle");
			setCameoError("");
			return undefined;
		}
		if (game === "pocket") {
			setCameoCards([]);
			setCameoStatus("ready");
			setCameoError("");
			return undefined;
		}
		if (searchStatus !== "ready" || setsStatus !== "ready") {
			setCameoCards([]);
			setCameoStatus("loading");
			return undefined;
		}

		const exactNameMatches = searchCards
			.filter(
				(card) =>
					card.name.trim().toLocaleLowerCase() ===
					normalizedQuery.toLocaleLowerCase(),
			)
			.slice(0, 3);
		if (exactNameMatches.length === 0) {
			setCameoCards([]);
			setCameoStatus("ready");
			setCameoError("");
			return undefined;
		}

		const controller = new AbortController();
		setCameoCards([]);
		setCameoStatus("loading");
		setCameoError("");

		const loadCameos = async () => {
			const details = await Promise.all(
				exactNameMatches.map((card) =>
					getTCGdexCardDetails(card.id, language, controller.signal),
				),
			);
			const dexIds = [
				...new Set(
					details.flatMap((card) =>
						card.category === "Pokemon" && Array.isArray(card.dexId)
							? card.dexId
							: [],
					),
				),
			];
			if (dexIds.length === 0) return [];

			return searchCameoCards({
				dexIds,
				game,
				language,
				availableSets: sets,
				pokemonName: normalizedQuery,
				signal: controller.signal,
			});
		};

		loadCameos()
			.then((results) => {
				if (controller.signal.aborted) return;
				setCameoCards(results);
				setCameoStatus("ready");
			})
			.catch((requestError) => {
				if (!controller.signal.aborted) {
					setCameoError(
						getErrorMessage(
							requestError,
							"Could not load cameo cards from the curated database.",
						),
					);
					setCameoStatus("error");
				}
			});

		return () => controller.abort();
	}, [
		includeCameos,
		query,
		searchCards,
		searchStatus,
		setsStatus,
		sets,
		language,
		game,
	]);

	const availableCards =
		destination === "collection" ? collectionCards : watchlistCards;
	const existingIds = useMemo(
		() => new Set(availableCards.map((card) => card.id)),
		[availableCards],
	);
	const selectedSet = sets.find((set) => set.id === selectedSetId);
	const searchCardsWithCameos = useMemo(() => {
		if (!includeCameos || cameoCards.length === 0) return searchCards;
		const mergedCards = new Map(searchCards.map((card) => [card.id, card]));
		cameoCards.forEach((card) => {
			mergedCards.set(card.id, {
				...mergedCards.get(card.id),
				...card,
			});
		});
		return [...mergedCards.values()];
	}, [searchCards, cameoCards, includeCameos]);
	const activeCards = query.trim() ? searchCardsWithCameos : setCards;
	const cardsStatus = query.trim()
		? searchStatus
		: selectedSetId
			? setCardsStatus
			: "idle";
	const filteredCards = useMemo(() => {
		const normalizedQuery = query.trim().toLowerCase();
		const filtered = activeCards.filter(
			(card) =>
				!normalizedQuery ||
				card.isCameo ||
				`${card.name} ${card.localId}`
					.toLowerCase()
					.includes(normalizedQuery),
		);
		return sortCards(filtered, sortBy);
	}, [activeCards, query, sortBy]);
	const pageCount = Math.max(1, Math.ceil(filteredCards.length / pageSize));
	const visibleCards = useMemo(
		() => filteredCards.slice(page * pageSize, (page + 1) * pageSize),
		[filteredCards, page],
	);
	const visibleCardGroups = useMemo(() => {
		if (!visibleCards.length) return [];
		if (!query.trim()) {
			return selectedSet ? [{ set: selectedSet, cards: visibleCards }] : [];
		}

		return sets.flatMap((set) => {
			const cards = visibleCards.filter((card) => card.setId === set.id);
			return cards.length ? [{ set, cards }] : [];
		});
	}, [query, selectedSet, sets, visibleCards]);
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
			activeCards.flatMap((card) => {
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
		[activeCards, variantData, selectedVariantIds, existingIds],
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

	return {
		addError,
		addSelectedCards,
		allVisibleSelected,
		allVisibleVariantsReady,
		cardsStatus,
		cameoCards,
		cameoError,
		cameoStatus,
		clearVariantSelections,
		destination,
		error,
		existingIds,
		filteredCards,
		game,
		hasPendingVariantRows,
		includeCameos,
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
		setIncludeCameos,
		setDestination,
		setError,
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
		visibleCardGroups,
		visibleVariantEntries,
		toggleVisibleCards,
	};
}
