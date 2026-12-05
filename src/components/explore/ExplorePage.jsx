import React, { useEffect, useMemo, useRef, useState } from "react";
import {
	createTCGdexCard,
	getTCGdexCardDetails,
	fetchTCGdexSetCards,
	fetchTCGdexSets,
	getTCGdexVariantOptions,
} from "../../services/tcgdex";
import { tcgdexLanguages } from "../../data/tcgdexLanguages";
import CardGridControls from "../cards/CardGridControls";
import {
	exploreSortOptions,
	getUniqueCardValues,
	getVariantPrintType,
	sortCards,
} from "../cards/cardGridUtils";
import VariantArtwork from "../cards/VariantArtwork";
import styles from "./ExplorePage.module.css";
import ui from "../../styles/ui.module.css";

const pageSize = 24;
const games = [
	{ id: "tcg", name: "Pokémon TCG" },
	{ id: "pocket", name: "Pokémon TCG Pocket" },
];

const getVariantEntryId = (cardId, variant) => `${cardId}::${variant.key}`;

export default function ExplorePage({
	collectionCards,
	watchlistCards,
	columns,
	onColumnsChange,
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
	const [categoryFilter, setCategoryFilter] = useState("all");
	const [rarityFilter, setRarityFilter] = useState("all");
	const [variantFilter, setVariantFilter] = useState("all");
	const [sortBy, setSortBy] = useState("name-asc");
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
						requestError instanceof Error
							? requestError.message
							: "Could not load sets from TCGdex.",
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
		setCategoryFilter("all");
		setRarityFilter("all");
		setVariantFilter("all");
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
						requestError instanceof Error
							? requestError.message
							: "Could not load cards for this set.",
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
			(card) => {
				const matchesCategory =
					categoryFilter === "all" || card.category === categoryFilter;
				const matchesRarity =
					rarityFilter === "all" || card.rarity === rarityFilter;
				const matchesQuery =
					!normalizedQuery ||
					`${card.name} ${card.localId}`
						.toLowerCase()
						.includes(normalizedQuery);
				return matchesCategory && matchesRarity && matchesQuery;
			},
		);
		return sortCards(filtered, sortBy);
	}, [setCards, query, categoryFilter, rarityFilter, sortBy]);
	const pageCount = Math.max(1, Math.ceil(filteredCards.length / pageSize));
	const visibleCards = useMemo(
		() => filteredCards.slice(page * pageSize, (page + 1) * pageSize),
		[filteredCards, page],
	);
	const selectedSet = sets.find((set) => set.id === selectedSetId);
	const gridFilters = [
		{
			id: "category",
			label: "Type",
			value: categoryFilter,
			onChange: (value) => {
				setCategoryFilter(value);
				setPage(0);
			},
			options: [
				{ value: "all", label: "All types" },
				...getUniqueCardValues(setCards, (card) => card.category).map(
					(value) => ({
						value,
						label: value === "Pokemon" ? "Pokémon" : value,
					}),
				),
			],
		},
		{
			id: "rarity",
			label: "Rarity",
			value: rarityFilter,
			onChange: (value) => {
				setRarityFilter(value);
				setPage(0);
			},
			options: [
				{ value: "all", label: "All rarities" },
				...getUniqueCardValues(setCards, (card) => card.rarity).map(
					(value) => ({ value, label: value }),
				),
			],
		},
		{
			id: "variant",
			label: "Print",
			value: variantFilter,
			onChange: setVariantFilter,
			options: [
				{ value: "all", label: "All prints" },
				{ value: "normal", label: "Normal" },
				{ value: "holo", label: "Holo" },
				{ value: "reverse", label: "Reverse holo" },
				{ value: "other", label: "Other" },
			],
		},
	];
	const gridStyle =
		columns === "auto"
			? undefined
			: { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };
	const visibleVariantEntries = useMemo(
		() =>
			visibleCards.flatMap((card) => {
				const cardVariants = variantData[card.id];
				if (cardVariants?.status !== "ready") return [];
				return cardVariants.variants
					.filter(
						(variant) =>
							variantFilter === "all" ||
							getVariantPrintType(variant) === variantFilter,
					)
					.map((variant) => ({
						card,
						details: cardVariants.details,
						variant,
						entryId: getVariantEntryId(card.id, variant),
					}));
			}),
		[visibleCards, variantData, variantFilter],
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
	const selectedCount = selectedCards.length;

	const clearVariantSelections = () => {
		variantRequests.current.forEach((request) => request.controller.abort());
		variantRequests.current.clear();
		setVariantData({});
		setSelectedVariantIds([]);
	};

	const loadCardVariants = (card) => {
		if (variantData[card.id]?.status === "ready")
			return Promise.resolve();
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
							message:
								requestError instanceof Error
									? requestError.message
									: "Could not load print variants.",
						},
					}));
				}
			})
			.finally(() => {
				if (
					variantRequests.current.get(card.id)?.controller === controller
				)
					variantRequests.current.delete(card.id);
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
				if (request) {
					request.controller.abort();
					variantRequests.current.delete(card.id);
				}
			});
		};
	}, [cardsStatus, visibleCards, language, selectedSetId]);

	const toggleVisibleCards = () => {
		const visibleIds = selectableVisibleVariants.map((entry) => entry.entryId);
		if (allVisibleSelected) {
			setSelectedVariantIds((current) =>
				current.filter((id) => !visibleIds.includes(id)),
			);
		} else {
			setSelectedVariantIds((current) => [
				...new Set([...current, ...visibleIds]),
			]);
		}
	};

	const addSelectedCards = () => {
		if (selectedCount === 0) return;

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
				requestError instanceof Error
					? requestError.message
					: "Could not add the selected cards.",
			);
		} finally {
			setIsAdding(false);
		}
	};

	const resetGridFilters = () => {
		setQuery("");
		setCategoryFilter("all");
		setRarityFilter("all");
		setVariantFilter("all");
		setPage(0);
	};

	return (
		<section className={styles.page}>
			<div className={styles.header}>
				<div>
					<div className={ui.eyebrow}>
						<span className={ui.eyebrowLine} />
						THE TCGDEX CARD CATALOG
					</div>
					<h1 className={styles.heading}>
						Find your next card<span>.</span>
					</h1>
					<p className={styles.intro}>
						Browse sets and languages. Each available print version is its own card.
					</p>
				</div>
			</div>

			<div className={styles.exploreControls}>
				<div className={styles.gameField}>
					<span className={styles.fieldLabel}>TCG OPTION</span>
					<div className={styles.gameOptions} role="tablist" aria-label="TCG option">
						{games.map((option) => (
							<button
								key={option.id}
								role="tab"
								aria-selected={game === option.id}
								className={`${styles.gameOption} ${game === option.id ? styles.active : ""}`}
								onClick={() => {
									if (game !== option.id) setGame(option.id);
								}}>
								{option.name}
							</button>
						))}
					</div>
				</div>
				<label className={styles.selectField}>
					<span className={styles.fieldLabel}>LANGUAGE</span>
					<select
						value={language}
						onChange={(event) => setLanguage(event.target.value)}>
						{tcgdexLanguages.map((option) => (
							<option key={option.id} value={option.id}>
								{option.name}
							</option>
						))}
					</select>
				</label>
				<label className={styles.selectField}>
					<span className={styles.fieldLabel}>SET</span>
					<select
						value={selectedSetId}
						onChange={(event) => {
							setSelectedSetId(event.target.value);
							clearVariantSelections();
							setAddError("");
							setSuccess("");
						}}
						disabled={setsStatus !== "ready" || sets.length === 0}>
						{setsStatus === "loading" && <option value="">Loading sets…</option>}
						{setsStatus === "error" && <option value="">Sets unavailable</option>}
						{setsStatus === "ready" && sets.length === 0 && (
							<option value="">No sets available</option>
						)}
						{sets.map((set) => (
							<option key={set.id} value={set.id}>
								{set.name} · {set.cardCount?.official ?? set.cardCount?.total ?? 0}
							</option>
						))}
					</select>
				</label>
			</div>

			{selectedSet && (
				<div className={styles.setSummary}>
					{selectedSet.logo && (
						<img src={`${selectedSet.logo}.webp`} alt="" loading="lazy" />
					)}
					<div>
						<h2>{selectedSet.name}</h2>
						<p>
							{selectedSet.cardCount?.official ?? selectedSet.cardCount?.total ?? 0}{" "}
							cards in this set
						</p>
					</div>
					<div className={styles.destination}>
						<label htmlFor="explore-destination">ADD TO</label>
						<select
							id="explore-destination"
							value={destination}
							onChange={(event) => {
								setDestination(event.target.value);
								setSelectedVariantIds([]);
								setSuccess("");
								setAddError("");
							}}>
							<option value="collection">Collection</option>
							<option value="watchlist">Watchlist</option>
						</select>
					</div>
				</div>
			)}

			<div className={styles.cardToolbar}>
				<div className={styles.cardCount}>
					<strong>{filteredCards.length}</strong>
					<span>{query ? "matching card names" : "card names in set"}</span>
				</div>
				<label className={styles.search}>
					<span aria-hidden="true">⌕</span>
					<input
						value={query}
						onChange={(event) => {
							setQuery(event.target.value);
							setPage(0);
							setSuccess("");
						}}
						placeholder="Filter this set..."
						aria-label="Filter cards in the selected set"
					/>
				</label>
			</div>
			<CardGridControls
				columns={columns}
				onColumnsChange={onColumnsChange}
				sortBy={sortBy}
				onSortChange={setSortBy}
				sortChoices={exploreSortOptions}
				filters={gridFilters}
			/>

			<div className={styles.bulkActions}>
				<label className={styles.selectVisible}>
					<input
						type="checkbox"
						checked={allVisibleSelected}
						onChange={toggleVisibleCards}
						disabled={
							!allVisibleVariantsReady ||
							selectableVisibleVariants.length === 0 ||
							isAdding
						}
					/>
					Select visible
				</label>
				<div className={styles.addActions}>
					<span>{selectedVariantIds.length} selected</span>
					<button
						className={ui.addButton}
						onClick={addSelectedCards}
						disabled={selectedCount === 0 || isAdding}>
						{isAdding
							? "Adding cards…"
							: `Add ${selectedCount || ""} to ${destination}`}
					</button>
				</div>
			</div>

			{setsStatus === "loading" && (
				<p className={styles.status}>Loading TCGdex sets…</p>
			)}
			{cardsStatus === "loading" && (
				<p className={styles.status}>Loading cards for {selectedSet?.name}…</p>
			)}
			{error && <p className={styles.error} role="alert">{error}</p>}
			{addError && <p className={styles.error} role="alert">{addError}</p>}
			{success && <p className={styles.success} role="status">{success}</p>}
			{cardsStatus === "ready" && visibleCards.length > 0 && (
				<>
					{visibleVariantEntries.length > 0 || hasPendingVariantRows ? (
						<div className={styles.cardGrid} style={gridStyle}>
							{visibleCards.flatMap((card) => {
								const cardVariants = variantData[card.id];
								if (cardVariants?.status === "error") {
									return [
										<div className={styles.variantLoadingCard} key={card.id}>
											<strong>{card.name}</strong>
											<span>{cardVariants.message}</span>
											<button
												type="button"
												onClick={() => loadCardVariants(card)}>
												Retry
											</button>
										</div>,
									];
								}
								if (cardVariants?.status !== "ready") {
									return [
										<div className={styles.variantLoadingCard} key={card.id}>
											<strong>{card.name}</strong>
											<span>Loading print variants…</span>
										</div>,
									];
								}

								return cardVariants.variants
									.filter(
										(variant) =>
											variantFilter === "all" ||
											getVariantPrintType(variant) === variantFilter,
									)
									.map((variant) => {
										const entryId = getVariantEntryId(card.id, variant);
										const alreadyAdded = existingIds.has(entryId);
										const selected = selectedVariantIds.includes(entryId);
										const image = card.image || cardVariants.details.image;
										return (
											<label
												className={`${styles.cardOption} ${selected ? styles.cardSelected : ""} ${alreadyAdded ? styles.cardAdded : ""}`}
												key={entryId}>
												<input
													type="checkbox"
													checked={selected}
													disabled={alreadyAdded || isAdding}
													onChange={() => {
														setSelectedVariantIds((current) =>
															selected
																? current.filter((id) => id !== entryId)
																: [...current, entryId],
														);
														setSuccess("");
														setAddError("");
													}}
													aria-label={`Select ${card.name}, ${variant.label}`}
												/>
												<VariantArtwork
													src={image}
													variant={variant}
													className={styles.cardVisual}
													placeholder={
														<span className={styles.cardImagePlaceholder}>
															✧
														</span>
													}
												/>
												<span className={styles.cardInfo}>
													<strong>{card.name}</strong>
													<span>#{card.localId}</span>
													<span className={styles.cardVariantLabel}>
														{variant.label}
													</span>
													{alreadyAdded && (
														<span className={styles.addedLabel}>Added</span>
													)}
												</span>
											</label>
										);
									});
							})}
						</div>
					) : (
						<div className={styles.emptyState}>
							<span>⌕</span>
							<h2>No print versions on this page match this filter.</h2>
							<p>Choose another print type to see more versions.</p>
							<button onClick={() => setVariantFilter("all")}>
								Show all prints
							</button>
						</div>
					)}
					{pageCount > 1 && (
						<div className={styles.pagination}>
							<button
								onClick={() => setPage((current) => Math.max(0, current - 1))}
								disabled={page === 0}>
								Previous
							</button>
							<span>
								Page {page + 1} of {pageCount}
							</span>
							<button
								onClick={() =>
									setPage((current) => Math.min(pageCount - 1, current + 1))
								}
								disabled={page >= pageCount - 1}>
								Next
							</button>
						</div>
					)}
				</>
			)}
			{cardsStatus === "ready" && visibleCards.length === 0 && (
				<div className={styles.emptyState}>
					<span>⌕</span>
					<h2>No cards match these filters.</h2>
					<p>Adjust your search or clear the selected filters.</p>
					<button onClick={resetGridFilters}>Clear filters</button>
				</div>
			)}
		</section>
	);
}
