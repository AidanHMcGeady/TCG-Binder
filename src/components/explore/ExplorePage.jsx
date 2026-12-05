import React from "react";
import CardGridControls from "../cards/CardGridControls";
import { exploreSortOptions } from "../cards/cardGridUtils";
import ExploreCatalogControls from "./ExploreCatalogControls";
import ExploreCardGrid from "./ExploreCardGrid";
import useExploreCatalog from "./useExploreCatalog";
import styles from "./ExplorePage.module.css";
import ui from "../../styles/ui.module.css";

export default function ExplorePage({
	collectionCards,
	watchlistCards,
	columns,
	onColumnsChange,
	onAddCards,
}) {
	const catalog = useExploreCatalog({
		collectionCards,
		watchlistCards,
		onAddCards,
	});
	const {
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
		selectedCount,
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
	} = catalog;
	const gridStyle =
		columns === "auto"
			? undefined
			: { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };

	const changeSet = (nextSetId) => {
		setSelectedSetId(nextSetId);
		clearVariantSelections();
		setAddError("");
		setSuccess("");
	};

	const changeDestination = (nextDestination) => {
		setDestination(nextDestination);
		setSelectedVariantIds([]);
		setSuccess("");
		setAddError("");
	};

	const changeSearch = (nextQuery) => {
		setQuery(nextQuery);
		setPage(0);
		setSuccess("");
	};

	const toggleVariant = (entryId, selected) => {
		setSelectedVariantIds((current) =>
			selected
				? current.filter((id) => id !== entryId)
				: [...current, entryId],
		);
		setSuccess("");
		setAddError("");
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

			<ExploreCatalogControls
				game={game}
				language={language}
				sets={sets}
				setsStatus={setsStatus}
				selectedSetId={selectedSetId}
				selectedSet={selectedSet}
				destination={destination}
				onGameChange={setGame}
				onLanguageChange={setLanguage}
				onSetChange={changeSet}
				onDestinationChange={changeDestination}
			/>

			<div className={styles.cardToolbar}>
				<div className={styles.cardCount}>
					<strong>{filteredCards.length}</strong>
					<span>{query ? "matching card names" : "card names in set"}</span>
				</div>
				<label className={styles.search}>
					<span aria-hidden="true">⌕</span>
					<input
						value={query}
						onChange={(event) => changeSearch(event.target.value)}
						placeholder="Search this set..."
						aria-label="Search cards in the selected set"
					/>
				</label>
			</div>
			<CardGridControls
				columns={columns}
				onColumnsChange={onColumnsChange}
				sortBy={sortBy}
				onSortChange={setSortBy}
				sortChoices={exploreSortOptions}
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
			</div>
			<div
				className={styles.addActions}
				role="region"
				aria-label="Add selected cards">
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

			{setsStatus === "loading" && (
				<p className={styles.status}>Loading TCGdex sets…</p>
			)}
			{cardsStatus === "loading" && (
				<p className={styles.status}>Loading cards for {selectedSet?.name}…</p>
			)}
			{error && (
				<p className={styles.error} role="alert">
					{error}
				</p>
			)}
			{addError && (
				<p className={styles.error} role="alert">
					{addError}
				</p>
			)}
			{success && (
				<p className={styles.success} role="status">
					{success}
				</p>
			)}
			{cardsStatus === "ready" && visibleCards.length > 0 && (
				<>
					{visibleVariantEntries.length > 0 || hasPendingVariantRows ? (
						<ExploreCardGrid
							cards={visibleCards}
							variantData={variantData}
							existingIds={existingIds}
							selectedVariantIds={selectedVariantIds}
							isAdding={isAdding}
							gridStyle={gridStyle}
							onRetry={loadCardVariants}
							onToggleVariant={toggleVariant}
						/>
					) : (
						<div className={styles.emptyState}>
							<span>⌕</span>
							<h2>No print versions are available on this page.</h2>
							<p>Try another card page or set.</p>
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
					<h2>No cards match this search.</h2>
					<p>Try another card name or number.</p>
					<button onClick={clearSearch}>Clear search</button>
				</div>
			)}
		</section>
	);
}
