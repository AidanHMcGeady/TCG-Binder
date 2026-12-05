import React, { useMemo, useState } from "react";
import Components from "./components";
import { starterCards } from "./data/starterCards";
import { sortCards } from "./components/cards/cardGridUtils";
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

export default function App() {
	const [cards, setCards] = useState(starterCards);
	const [watchlist, setWatchlist] = useState([]);
	const [binders, setBinders] = useState(() => [
		{
			id: "main",
			name: "Main Binder",
			cardIds: starterCards.map((card) => card.id),
		},
	]);
	const [activeBinderId, setActiveBinderId] = useState("main");
	const [page, setPage] = useState("collection");
	const [activeFilter, setActiveFilter] = useState("All cards");
	const [collectionRarity, setCollectionRarity] = useState("all");
	const [collectionSet, setCollectionSet] = useState("all");
	const [collectionVariant, setCollectionVariant] = useState("all");
	const [collectionSort, setCollectionSort] = useState("name-asc");
	const [gridColumns, setGridColumns] = useState("auto");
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
		() => {
			const filtered = cards.filter((card) => {
				const matchesFilter =
					activeFilter === "All cards" || card.kind === activeFilter;
				const query = search.trim().toLowerCase();
				const matchesRarity =
					collectionRarity === "all" || card.rarity === collectionRarity;
				const matchesSet = collectionSet === "all" || card.set === collectionSet;
				const matchesVariant =
					collectionVariant === "all" ||
					(card.variant?.label || "Standard") === collectionVariant;
				return (
					matchesFilter &&
					matchesRarity &&
					matchesSet &&
					matchesVariant &&
					(!query ||
						`${card.name} ${card.set} ${card.kind}`
							.toLowerCase()
							.includes(query))
				);
			});
			return sortCards(filtered, collectionSort);
		},
		[
			cards,
			activeFilter,
			collectionRarity,
			collectionSet,
			collectionVariant,
			collectionSort,
			search,
		],
	);
	const activeBinder = binders.find((binder) => binder.id === activeBinderId);
	const binderCards = useMemo(() => {
		const binderCardIds = new Set(activeBinder?.cardIds || []);
		return cards.filter((card) => binderCardIds.has(card.id));
	}, [cards, activeBinder]);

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
			const cardIds = newCards.map((card) => card.id);
			setBinders((current) =>
				current.map((binder, index) =>
					index === 0
						? { ...binder, cardIds: [...new Set([...binder.cardIds, ...cardIds])] }
						: binder,
				),
			);
		} else {
			setWatchlist(addUnique);
		}
	};

	const addToCollection = (card, binderIds) => {
		const targetBinderIds =
			binderIds?.length > 0 ? binderIds : [binders[0]?.id].filter(Boolean);
		setCards((current) =>
			current.some((existing) => existing.id === card.id)
				? current
				: [card, ...current],
		);
		setBinders((current) =>
			current.map((binder) =>
				targetBinderIds.includes(binder.id)
					? {
							...binder,
							cardIds: [...new Set([...binder.cardIds, card.id])],
						}
					: binder,
			),
		);
	};

	const createBinder = (name) => {
		const binder = {
			id: `binder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
			name,
			cardIds: [],
		};
		setBinders((current) => [...current, binder]);
		return binder;
	};

	const assignCardToBinders = (cardId, binderIds) => {
		const selectedBinderIds = new Set(binderIds);
		setBinders((current) =>
			current.map((binder) => {
				const cardIds = new Set(binder.cardIds.filter((id) => id !== cardId));
				if (selectedBinderIds.has(binder.id)) cardIds.add(cardId);
				return { ...binder, cardIds: [...cardIds] };
			}),
		);
	};

	const removeFromCollection = (cardId) => {
		setCards((current) => current.filter((card) => card.id !== cardId));
		setBinders((current) =>
			current.map((binder) => ({
				...binder,
				cardIds: binder.cardIds.filter((id) => id !== cardId),
			})),
		);
	};

	const assignedBinderIds = selectedCard
		? binders
				.filter((binder) => binder.cardIds.includes(selectedCard.id))
				.map((binder) => binder.id)
		: [];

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
						columns={gridColumns}
						onColumnsChange={setGridColumns}
						filters={filters}
						activeFilter={activeFilter}
						onFilterChange={setActiveFilter}
						search={search}
						onSearchChange={setSearch}
						visibleCards={visibleCards}
						sortBy={collectionSort}
						onSortChange={setCollectionSort}
						rarityFilter={collectionRarity}
						onRarityFilterChange={setCollectionRarity}
						setFilter={collectionSet}
						onSetFilterChange={setCollectionSet}
						variantFilter={collectionVariant}
						onVariantFilterChange={setCollectionVariant}
						onResetFilters={() => {
							setActiveFilter("All cards");
							setCollectionRarity("all");
							setCollectionSet("all");
							setCollectionVariant("all");
							setSearch("");
						}}
						onAddCard={() => setSearchTarget("collection")}
						onSelectCard={setSelectedCard}
					/>
				)}
				{page === "binder" && (
					<BinderPage
						cards={binderCards}
						binders={binders}
						activeBinderId={activeBinderId}
						onBinderChange={setActiveBinderId}
						onCreateBinder={(name) => {
							const binder = createBinder(name);
							setActiveBinderId(binder.id);
							return binder;
						}}
						onAddCard={() => setSearchTarget("collection")}
						onSelectCard={setSelectedCard}
					/>
				)}
				{page === "watchlist" && (
					<WatchlistPage
						cards={watchlist}
						columns={gridColumns}
						onColumnsChange={setGridColumns}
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
					onAddCard={(card) => {
						if (searchTarget === "collection") {
							addToCollection(
								card,
								page === "binder" ? [activeBinderId] : undefined,
							);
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
					binders={binders}
					assignedBinderIds={assignedBinderIds}
					defaultBinderId={binders[0]?.id}
					isInCollection={cards.some((card) => card.id === selectedCard.id)}
					isInWatchlist={watchlist.some((card) => card.id === selectedCard.id)}
					collectionCardIds={cards.map((card) => card.id)}
					onAddToCollection={addToCollection}
					onAssignToBinders={assignCardToBinders}
					onCreateBinder={createBinder}
					onRemoveFromCollection={removeFromCollection}
					onRemoveFromWatchlist={(cardId) =>
						setWatchlist((current) =>
							current.filter((card) => card.id !== cardId),
						)
					}
					onViewCollection={() => {
						setPage("collection");
						setSelectedCard(null);
					}}
					onViewExplore={() => {
						setPage("explore");
						setSelectedCard(null);
					}}
					onClose={() => setSelectedCard(null)}
				/>
			)}
		</div>
	);
}
