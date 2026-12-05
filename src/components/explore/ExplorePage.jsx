import React, { useEffect, useMemo, useState } from "react";
import {
	fetchTCGdexSetCards,
	fetchTCGdexSets,
	getTCGdexCard,
} from "../../services/tcgdex";
import { tcgdexLanguages } from "../../data/tcgdexLanguages";
import styles from "./ExplorePage.module.css";
import ui from "../../styles/ui.module.css";

const pageSize = 24;
const games = [
	{ id: "tcg", name: "Pokémon TCG" },
	{ id: "pocket", name: "Pokémon TCG Pocket" },
];

export default function ExplorePage({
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
	const [destination, setDestination] = useState("collection");
	const [selectedIds, setSelectedIds] = useState([]);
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
		setSelectedIds([]);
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

		return () => controller.abort();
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
		setSelectedIds([]);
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

		return () => controller.abort();
	}, [selectedSetId, language]);

	const availableCards =
		destination === "collection" ? collectionCards : watchlistCards;
	const existingIds = useMemo(
		() => new Set(availableCards.map((card) => card.id)),
		[availableCards],
	);
	const filteredCards = useMemo(() => {
		const normalizedQuery = query.trim().toLowerCase();
		return setCards.filter(
			(card) =>
				!normalizedQuery ||
				`${card.name} ${card.localId}`.toLowerCase().includes(normalizedQuery),
		);
	}, [setCards, query]);
	const pageCount = Math.max(1, Math.ceil(filteredCards.length / pageSize));
	const visibleCards = filteredCards.slice(page * pageSize, (page + 1) * pageSize);
	const selectableVisibleCards = visibleCards.filter(
		(card) => !existingIds.has(card.id),
	);
	const selectedCount = selectedIds.filter((id) => !existingIds.has(id)).length;
	const selectedSet = sets.find((set) => set.id === selectedSetId);
	const allVisibleSelected =
		selectableVisibleCards.length > 0 &&
		selectableVisibleCards.every((card) => selectedIds.includes(card.id));

	const toggleSelected = (id) => {
		setSelectedIds((current) =>
			current.includes(id)
				? current.filter((selectedId) => selectedId !== id)
				: [...current, id],
		);
		setSuccess("");
		setAddError("");
	};

	const toggleVisibleCards = () => {
		const visibleIds = selectableVisibleCards.map((card) => card.id);
		setSelectedIds((current) =>
			allVisibleSelected
				? current.filter((id) => !visibleIds.includes(id))
				: [...new Set([...current, ...visibleIds])],
		);
		setSuccess("");
		setAddError("");
	};

	const addSelectedCards = async () => {
		const selectedCards = setCards.filter(
			(card) => selectedIds.includes(card.id) && !existingIds.has(card.id),
		);
		if (selectedCards.length === 0) return;

		setIsAdding(true);
		setAddError("");
		setSuccess("");
		try {
			const details = await Promise.all(
				selectedCards.map((card) => getTCGdexCard(card.id, language)),
			);
			onAddCards(destination, details);
			setSelectedIds([]);
			setSuccess(
				`Added ${details.length} ${details.length === 1 ? "card" : "cards"} to your ${destination}.`,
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
						Browse games, sets, and languages, then add a handful at once.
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
							setSelectedIds([]);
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
								setSelectedIds([]);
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
					<span>{query ? "matching cards" : "cards available"}</span>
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

			<div className={styles.bulkActions}>
				<label className={styles.selectVisible}>
					<input
						type="checkbox"
						checked={allVisibleSelected}
						onChange={toggleVisibleCards}
						disabled={selectableVisibleCards.length === 0 || isAdding}
					/>
					Select visible
				</label>
				<div className={styles.addActions}>
					<span>{selectedCount} selected</span>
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
					<div className={styles.cardGrid}>
						{visibleCards.map((card) => {
							const alreadyAdded = existingIds.has(card.id);
							const selected = selectedIds.includes(card.id);
							return (
								<label
									className={`${styles.cardOption} ${selected ? styles.cardSelected : ""} ${alreadyAdded ? styles.cardAdded : ""}`}
									key={card.id}>
									<input
										type="checkbox"
										checked={selected}
										disabled={alreadyAdded || isAdding}
										onChange={() => toggleSelected(card.id)}
										aria-label={`Select ${card.name}`}
									/>
									{card.image ? (
										<img
											className={styles.cardImage}
											src={`${card.image}/low.webp`}
											alt=""
											loading="lazy"
										/>
									) : (
										<span className={styles.cardImagePlaceholder}>✧</span>
									)}
									<span className={styles.cardInfo}>
										<strong>{card.name}</strong>
										<span>#{card.localId}</span>
										{alreadyAdded && <span className={styles.addedLabel}>Added</span>}
									</span>
								</label>
							);
						})}
					</div>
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
					<h2>No cards match this search.</h2>
					<p>Try a different name or choose another set.</p>
				</div>
			)}
		</section>
	);
}
