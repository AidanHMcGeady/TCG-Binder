import React, { useMemo, useState } from "react";
import CardDetailsModal from "./components/CardDetailsModal";
import BinderPage from "./components/BinderPage";
import CollectionPage from "./components/CollectionPage";
import ExplorePage from "./components/ExplorePage";
import Sidebar from "./components/Sidebar";
import TCGdexSearchModal from "./components/TCGdexSearchModal";
import WatchlistPage from "./components/WatchlistPage";
import { starterCards } from "./data/starterCards";
import styles from "./App.module.css";

export default function App() {
	const [cards, setCards] = useState(starterCards);
	const [watchlist, setWatchlist] = useState([]);
	const [page, setPage] = useState("collection");
	const [activeFilter, setActiveFilter] = useState("All cards");
	const [search, setSearch] = useState("");
	const [searchTarget, setSearchTarget] = useState(null);
	const [selectedCard, setSelectedCard] = useState(null);

	const pageTitles = {
		collection: "Collection",
		binder: "Binder",
		watchlist: "Watchlist",
		explore: "Explore",
	};

	const filters = useMemo(
		() => ["All cards", ...new Set(cards.map((card) => card.kind))],
		[cards],
	);

	const visibleCards = useMemo(
		() =>
			cards.filter((card) => {
				const matchesFilter =
					activeFilter === "All cards" || card.kind === activeFilter;
				const query = search.trim().toLowerCase();
				return (
					matchesFilter &&
					(!query ||
						`${card.name} ${card.set} ${card.kind}`
							.toLowerCase()
							.includes(query))
				);
			}),
		[cards, activeFilter, search],
	);

	const addCards = (target, newCards) => {
		const addUnique = (current) => {
			const currentIds = new Set(current.map((card) => card.id));
			return [
				...newCards.filter((card) => !currentIds.has(card.id)),
				...current,
			];
		};
		if (target === "collection") {
			setCards(addUnique);
		} else {
			setWatchlist(addUnique);
		}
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
						<span className={styles.syncStatus}>
							<i /> All changes saved
						</span>
						<button className={styles.helpButton} aria-label="Help">
							?
						</button>
					</div>
				</header>
				{page === "collection" && (
					<CollectionPage
						cards={cards}
						filters={filters}
						activeFilter={activeFilter}
						onFilterChange={setActiveFilter}
						search={search}
						onSearchChange={setSearch}
						visibleCards={visibleCards}
						onAddCard={() => setSearchTarget("collection")}
						onSelectCard={setSelectedCard}
						onSort={() =>
							setCards((current) =>
								[...current].sort((a, b) => a.name.localeCompare(b.name)),
							)
						}
					/>
				)}
				{page === "binder" && (
					<BinderPage
						cards={cards}
						onAddCard={() => setSearchTarget("collection")}
						onSelectCard={setSelectedCard}
					/>
				)}
				{page === "watchlist" && (
					<WatchlistPage
						cards={watchlist}
						onAddCard={() => setSearchTarget("watchlist")}
						onRemoveCard={(id) =>
							setWatchlist((current) =>
								current.filter((card) => card.id !== id),
							)
						}
						onSelectCard={setSelectedCard}
					/>
				)}
				{page === "explore" && (
					<ExplorePage
						collectionCards={cards}
						watchlistCards={watchlist}
						onAddCards={addCards}
						onSelectCard={setSelectedCard}
					/>
				)}
			</main>
			{searchTarget && (
				<TCGdexSearchModal
					cards={searchTarget === "collection" ? cards : watchlist}
					target={searchTarget}
					onAddCard={(card) => {
						if (searchTarget === "collection") {
							setCards((current) => [card, ...current]);
						} else {
							setWatchlist((current) => [card, ...current]);
						}
					}}
					onClose={() => setSearchTarget(null)}
				/>
			)}
			{selectedCard && (
				<CardDetailsModal
					card={selectedCard}
					onClose={() => setSelectedCard(null)}
				/>
			)}
		</div>
	);
}
