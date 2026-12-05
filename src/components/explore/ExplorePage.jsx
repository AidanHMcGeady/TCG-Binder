import React from "react";
import CardGridControls from "../cards/CardGridControls";
import { exploreSortOptions } from "../cards/cardGridUtils";
import ExploreCatalogControls from "./ExploreCatalogControls";
import ExploreCardGrid from "./ExploreCardGrid";
import ExploreSetGrid from "./ExploreSetGrid";
import useExploreCatalog from "./useExploreCatalog";
import { cameoSourceUrl } from "../../services/cameoDatabase";
import styles from "./ExplorePage.module.css";
import ui from "../../styles/ui.module.css";

function CardGroups({
	groups,
	variantData,
	existingIds,
	selectedVariantIds,
	isAdding,
	gridStyle,
	onRetry,
	onToggleVariant,
}) {
	return groups.map(({ set, cards }) => (
		<section className={styles.setResultsGroup} key={set.id}>
			<div className={styles.resultSetHeading}>
				{set.logo && <img src={`${set.logo}.webp`} alt="" loading="lazy" />}
				<div>
					<h2>{set.name}</h2>
					<span>{cards.length} matching cards</span>
				</div>
			</div>
			<ExploreCardGrid
				cards={cards}
				variantData={variantData}
				existingIds={existingIds}
				selectedVariantIds={selectedVariantIds}
				isAdding={isAdding}
				gridStyle={gridStyle}
				onRetry={onRetry}
				onToggleVariant={onToggleVariant}
			/>
		</section>
	));
}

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
		selectedCount,
		selectedSet,
		selectedSetId,
		selectedVariantIds,
		selectableVisibleVariants,
		sets,
		setsStatus,
		setAddError,
		setDestination,
		setError,
		setIncludeCameos,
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
		toggleVisibleCards,
	} = catalog;
	const searchTerm = query.trim();
	const showingSetCatalog = !selectedSetId && !searchTerm;
	const searchTooShort = !selectedSetId && searchTerm.length === 1;
	const showingCards = Boolean(selectedSetId || searchTerm.length >= 2);
	const gridStyle =
		columns === "auto"
			? undefined
			: { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };

	const changeSet = (nextSetId) => {
		setSelectedSetId(nextSetId);
		setQuery("");
		setPage(0);
		clearVariantSelections();
		setAddError("");
		setSuccess("");
	};

	const returnToSets = () => {
		setSelectedSetId("");
		setQuery("");
		setPage(0);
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

	const changeCameoOption = (enabled) => {
		setIncludeCameos(enabled);
		clearVariantSelections();
		setSuccess("");
		setAddError("");
	};

	const changeSearch = (nextQuery) => {
		setQuery(nextQuery);
		setPage(0);
		if (nextQuery.trim()) {
			setSelectedSetId("");
			clearVariantSelections();
		}
		setError("");
		setSuccess("");
		setAddError("");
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
						Browse expansion logos or search card names across the catalog.
					</p>
				</div>
			</div>

			<ExploreCatalogControls
				game={game}
				language={language}
				selectedSet={selectedSet}
				destination={destination}
				onGameChange={setGame}
				onLanguageChange={setLanguage}
				onDestinationChange={changeDestination}
				onBackToSets={returnToSets}
			/>

			<div className={styles.cardToolbar}>
				<div className={styles.cardCount}>
					<strong>{showingSetCatalog ? sets.length : filteredCards.length}</strong>
					<span>
						{showingSetCatalog
							? "expansions"
							: searchTerm
								? "matching cards across expansions"
								: "cards in this expansion"}
					</span>
				</div>
				<div className={styles.searchTools}>
					<label className={styles.search}>
						<span aria-hidden="true">⌕</span>
						<input
							value={query}
							onChange={(event) => changeSearch(event.target.value)}
							placeholder="Search card names across expansions..."
							aria-label="Search card names across expansions"
						/>
					</label>
					{searchTerm.length >= 2 && (
						<div className={styles.cameoControls}>
							<label className={styles.cameoToggle}>
								<input
									type="checkbox"
									checked={includeCameos}
									disabled={game === "pocket"}
									onChange={(event) =>
										changeCameoOption(event.target.checked)
									}
								/>
								Include cameo cards
							</label>
							<a
								className={styles.cameoSource}
								href={cameoSourceUrl}
								target="_blank"
								rel="noreferrer">
								Curated list ↗
							</a>
							<span className={styles.specialIssueHint}>
								TCGdex promo and event-stamped prints are highlighted when listed.
							</span>
						</div>
					)}
				</div>
			</div>

			{showingSetCatalog && (
				<>
					{setsStatus === "loading" && (
						<p className={styles.status}>Loading expansions for this language…</p>
					)}
					{setsStatus === "error" && error && (
						<p className={styles.error} role="alert">
							{error}
						</p>
					)}
					{setsStatus === "ready" && sets.length > 0 && (
						<>
							<p className={styles.catalogHint}>
								Choose an expansion to browse its cards.
							</p>
							<ExploreSetGrid sets={sets} onSelectSet={changeSet} />
						</>
					)}
					{setsStatus === "ready" && sets.length === 0 && (
						<div className={styles.emptyState}>
							<span>⌕</span>
							<h2>No expansions are available.</h2>
							<p>Choose another language or TCG option.</p>
						</div>
					)}
				</>
			)}

			{searchTooShort && (
				<div className={styles.emptyState}>
					<span>⌕</span>
					<h2>Search across every expansion.</h2>
					<p>Enter at least 2 characters to find matching card names.</p>
				</div>
			)}

			{showingCards && (
				<>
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

					{cardsStatus === "loading" && (
						<p className={styles.status}>
							{searchTerm
								? `Searching all expansions for “${searchTerm}”…`
								: `Loading cards for ${selectedSet?.name}…`}
						</p>
					)}
					{error && (
						<p className={styles.error} role="alert">
							{error}
						</p>
					)}
					{includeCameos && cameoStatus === "loading" && (
						<p className={styles.status}>
							Looking up cameos for the exact Pokémon name…
						</p>
					)}
					{includeCameos && cameoStatus === "error" && (
						<p className={styles.error} role="alert">
							{cameoError}
						</p>
					)}
					{includeCameos &&
						cameoStatus === "ready" &&
						cameoCards.length === 0 &&
						searchTerm.length >= 2 && (
							<p className={styles.cameoEmpty} role="status">
								No curated cameo cards found for “{searchTerm}”.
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
							{visibleCardGroups.length > 0 && (
								<CardGroups
									groups={visibleCardGroups}
									variantData={variantData}
									existingIds={existingIds}
									selectedVariantIds={selectedVariantIds}
									isAdding={isAdding}
									gridStyle={gridStyle}
									onRetry={loadCardVariants}
									onToggleVariant={toggleVariant}
								/>
							)}
							{visibleCardGroups.length === 0 &&
								!hasPendingVariantRows && (
									<div className={styles.emptyState}>
										<span>⌕</span>
										<h2>No print versions are available.</h2>
										<p>Try another card page or expansion.</p>
									</div>
								)}
							{pageCount > 1 && (
								<div className={styles.pagination}>
									<button
										onClick={() =>
											setPage((current) => Math.max(0, current - 1))
										}
										disabled={page === 0}>
										Previous
									</button>
									<span>
										Page {page + 1} of {pageCount}
									</span>
									<button
										onClick={() =>
											setPage((current) =>
												Math.min(pageCount - 1, current + 1),
											)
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
							<h2>
								{searchTerm
									? "No cards match this name."
									: "This expansion has no cards."}
							</h2>
							<p>
								{searchTerm
									? "Try another card name."
									: "Choose another expansion to continue browsing."}
							</p>
							{searchTerm && (
								<button onClick={() => changeSearch("")}>Clear search</button>
							)}
						</div>
					)}
				</>
			)}
		</section>
	);
}
