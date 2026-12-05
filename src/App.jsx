import React, { useMemo, useState } from "react";
import Components from "./components";
import { sortCards } from "./components/cards/cardGridUtils";
import useCardLibrary from "./hooks/useCardLibrary";
import { isCardInBinder } from "./services/binderTargets";
import styles from "./App.module.css";

const {
	BinderPage,
	CardDetailsModal,
	CollectionPage,
	ExplorePage,
	Sidebar,
	TCGdexSearchModal,
	WatchlistPage,
} = Components;

const pageTitles = {
	collection: "Collection",
	binder: "Binder",
	watchlist: "Watchlist",
	explore: "Explore",
};

export default function App() {
	const {
		activeBinder,
		activeBinderId,
		addCards,
		addToCollection,
		addToWatchlist,
		assignCardToBinders,
		binderCards,
		binders,
		cards,
		createBinder,
		removeFromCollection,
		removeFromWatchlist,
		setActiveBinderId,
		storageError,
		watchlist,
	} = useCardLibrary();
	const [page, setPage] = useState("collection");
	const [collectionSort, setCollectionSort] = useState("number-asc");
	const [gridColumns, setGridColumns] = useState("3");
	const [search, setSearch] = useState("");
	const [searchTarget, setSearchTarget] = useState(null);
	const [selectedCard, setSelectedCard] = useState(null);
	const visibleCards = useMemo(() => {
		const query = search.trim().toLowerCase();
		const matchingCards = cards.filter(
			(card) =>
				!query ||
				`${card.name} ${card.set} ${card.kind}`.toLowerCase().includes(query),
		);
		return sortCards(matchingCards, collectionSort);
	}, [cards, collectionSort, search]);
	const assignedBinderIds = selectedCard
		? binders
				.filter((binder) => isCardInBinder(binder, selectedCard))
				.map((binder) => binder.id)
		: [];
	const collectionCardIds = cards.map((card) => card.id);
	const isSelectedCardInCollection = selectedCard
		? cards.some((card) => card.id === selectedCard.id)
		: false;
	const isSelectedCardInWatchlist = selectedCard
		? watchlist.some((card) => card.id === selectedCard.id)
		: false;

	const openCardSearch = (target) => setSearchTarget(target);
	const closeCardSearch = () => setSearchTarget(null);
	const closeCardDetails = () => setSelectedCard(null);
	const createAndActivateBinder = (name, configuration) => {
		const binder = createBinder(name, configuration);
		setActiveBinderId(binder.id);
		return binder;
	};
	const addSearchResult = (card) => {
		if (searchTarget === "collection") {
			addToCollection(card, page === "binder" ? [activeBinderId] : undefined);
			return;
		}
		addToWatchlist(card);
	};
	const showPageFromCardDetails = (nextPage) => {
		setPage(nextPage);
		closeCardDetails();
	};

	return (
		<div className={styles.appShell}>
			<Sidebar
				currentPage={page}
				cardCount={cards.length}
				watchlistCount={watchlist.length}
				onNavigate={setPage}
			/>
			<main className={styles.mainContent} id="collection">
				<header className={styles.topbar}>
					<div className={styles.breadcrumb}>
						Library <span>/</span> <strong>{pageTitles[page]}</strong>
					</div>
					<div className={styles.topbarRight}>
						<span
							className={`${styles.syncStatus} ${
								storageError ? styles.syncError : ""
							}`}
							role={storageError ? "alert" : undefined}
							title={storageError || undefined}>
							<i />
							{storageError ? "Not saved on this device" : "Saved on this device"}
						</span>
						<button className={styles.helpButton} aria-label="Help">
							?
						</button>
					</div>
				</header>
				{page === "collection" && (
					<CollectionPage
						cards={cards}
						columns={gridColumns}
						onColumnsChange={setGridColumns}
						search={search}
						onSearchChange={setSearch}
						visibleCards={visibleCards}
						sortBy={collectionSort}
						onSortChange={setCollectionSort}
						onClearSearch={() => setSearch("")}
						onAddCard={() => openCardSearch("collection")}
						onSelectCard={setSelectedCard}
					/>
				)}
				{page === "binder" && (
					<BinderPage
						cards={binderCards}
						collectionCards={cards}
						binders={binders}
						activeBinder={activeBinder}
						activeBinderId={activeBinderId}
						onBinderChange={setActiveBinderId}
						onCreateBinder={createAndActivateBinder}
						onAddCard={() => openCardSearch("collection")}
						onSelectCard={setSelectedCard}
					/>
				)}
				{page === "watchlist" && (
					<WatchlistPage
						cards={watchlist}
						columns={gridColumns}
						onColumnsChange={setGridColumns}
						onAddCard={() => openCardSearch("watchlist")}
						onRemoveCard={removeFromWatchlist}
						onSelectCard={setSelectedCard}
					/>
				)}
				{page === "explore" && (
					<ExplorePage
						collectionCards={cards}
						watchlistCards={watchlist}
						columns={gridColumns}
						onColumnsChange={setGridColumns}
						onAddCards={addCards}
						onSelectCard={setSelectedCard}
					/>
				)}
			</main>
			{searchTarget && (
				<TCGdexSearchModal
					cards={searchTarget === "collection" ? cards : watchlist}
					target={searchTarget}
					onAddCard={addSearchResult}
					onClose={closeCardSearch}
				/>
			)}
			{selectedCard && (
				<CardDetailsModal
					card={selectedCard}
					binders={binders}
					assignedBinderIds={assignedBinderIds}
					defaultBinderId={binders[0]?.id}
					isInCollection={isSelectedCardInCollection}
					isInWatchlist={isSelectedCardInWatchlist}
					collectionCards={cards}
					collectionCardIds={collectionCardIds}
					onAddToCollection={addToCollection}
					onAssignToBinders={assignCardToBinders}
					onCreateBinder={createBinder}
					onRemoveFromCollection={removeFromCollection}
					onRemoveFromWatchlist={removeFromWatchlist}
					onViewCollection={() => showPageFromCardDetails("collection")}
					onViewExplore={() => showPageFromCardDetails("explore")}
					onClose={closeCardDetails}
				/>
			)}
		</div>
	);
}
