import React, { useMemo, useState } from "react";
import CardDetailsModal from "./components/CardDetailsModal";
import CollectionPage from "./components/CollectionPage";
import Sidebar from "./components/Sidebar";
import TCGdexSearchModal from "./components/TCGdexSearchModal";
import { starterCards } from "./data/starterCards";
import styles from "./App.module.css";

export default function App() {
	const [cards, setCards] = useState(starterCards);
	const [activeFilter, setActiveFilter] = useState("All cards");
	const [search, setSearch] = useState("");
	const [showSearch, setShowSearch] = useState(false);
	const [selectedCard, setSelectedCard] = useState(null);

	const filters = useMemo(
		() => [
			"All cards",
			...new Set(cards.map((card) => card.kind)),
			"Favorites",
		],
		[cards],
	);

	const visibleCards = useMemo(
		() =>
			cards.filter((card) => {
				const matchesFilter =
					activeFilter === "All cards" ||
					(activeFilter === "Favorites"
						? card.favorite
						: card.kind === activeFilter);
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

	const toggleFavorite = (id) => {
		setCards((current) =>
			current.map((card) =>
				card.id === id ? { ...card, favorite: !card.favorite } : card,
			),
		);
	};

	return (
		<div className={styles.appShell}>
			<Sidebar
				cardCount={cards.length}
				onShowFavorites={() => setActiveFilter("Favorites")}
			/>
			<main className={styles.mainContent} id="collection">
				<header className={styles.topbar}>
					<div className={styles.breadcrumb}>
						Library <span>/</span> <strong>Collection</strong>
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
				<CollectionPage
					cards={cards}
					filters={filters}
					activeFilter={activeFilter}
					onFilterChange={setActiveFilter}
					search={search}
					onSearchChange={setSearch}
					visibleCards={visibleCards}
					onAddCard={() => setShowSearch(true)}
					onFavorite={toggleFavorite}
					onSelectCard={setSelectedCard}
					onSort={() =>
						setCards((current) =>
							[...current].sort((a, b) => a.name.localeCompare(b.name)),
						)
					}
				/>
			</main>
			{showSearch && (
				<TCGdexSearchModal
					cards={cards}
					onAddCard={(card) => setCards((current) => [card, ...current])}
					onClose={() => setShowSearch(false)}
				/>
			)}
			{selectedCard && (
				<CardDetailsModal
					card={selectedCard}
					onClose={() => setSelectedCard(null)}
					onFavorite={toggleFavorite}
				/>
			)}
		</div>
	);
}
