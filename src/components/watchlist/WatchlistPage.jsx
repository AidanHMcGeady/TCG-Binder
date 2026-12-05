import React, { useMemo, useState } from "react";
import Card from "../cards/Card";
import CardGridControls from "../cards/CardGridControls";
import { getUniqueCardValues, sortCards } from "../cards/cardGridUtils";
import styles from "./WatchlistPage.module.css";
import ui from "../../styles/ui.module.css";

export default function WatchlistPage({
	cards,
	columns,
	onColumnsChange,
	onAddCard,
	onRemoveCard,
	onSelectCard,
}) {
	const [search, setSearch] = useState("");
	const [kindFilter, setKindFilter] = useState("all");
	const [rarityFilter, setRarityFilter] = useState("all");
	const [setFilter, setSetFilter] = useState("all");
	const [variantFilter, setVariantFilter] = useState("all");
	const [sortBy, setSortBy] = useState("name-asc");
	const filters = [
		{
			id: "kind",
			label: "Type",
			value: kindFilter,
			onChange: setKindFilter,
			options: [
				{ value: "all", label: "All types" },
				...getUniqueCardValues(cards, (card) => card.kind).map((value) => ({
					value,
					label: value,
				})),
			],
		},
		{
			id: "rarity",
			label: "Rarity",
			value: rarityFilter,
			onChange: setRarityFilter,
			options: [
				{ value: "all", label: "All rarities" },
				...getUniqueCardValues(cards, (card) => card.rarity).map((value) => ({
					value,
					label: value,
				})),
			],
		},
		{
			id: "set",
			label: "Set",
			value: setFilter,
			onChange: setSetFilter,
			options: [
				{ value: "all", label: "All sets" },
				...getUniqueCardValues(cards, (card) => card.set).map((value) => ({
					value,
					label: value,
				})),
			],
		},
		{
			id: "variant",
			label: "Print",
			value: variantFilter,
			onChange: setVariantFilter,
			options: [
				{ value: "all", label: "All prints" },
				...getUniqueCardValues(
					cards,
					(card) => card.variant?.label || "Standard",
				).map((value) => ({ value, label: value })),
			],
		},
	];
	const visibleCards = useMemo(() => {
		const query = search.trim().toLowerCase();
		const filtered = cards.filter((card) => {
			return (
				(kindFilter === "all" || card.kind === kindFilter) &&
				(rarityFilter === "all" || card.rarity === rarityFilter) &&
				(setFilter === "all" || card.set === setFilter) &&
				(variantFilter === "all" ||
					(card.variant?.label || "Standard") === variantFilter) &&
				(!query ||
					`${card.name} ${card.set} ${card.kind} ${card.variant?.label || ""}`
						.toLowerCase()
						.includes(query))
			);
		});
		return sortCards(filtered, sortBy);
	}, [cards, kindFilter, rarityFilter, setFilter, variantFilter, search, sortBy]);
	const gridStyle =
		columns === "auto"
			? undefined
			: { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };
	const resetFilters = () => {
		setSearch("");
		setKindFilter("all");
		setRarityFilter("all");
		setSetFilter("all");
		setVariantFilter("all");
	};

	return (
		<section className={styles.page}>
			<div className={styles.header}>
				<div>
					<div className={ui.eyebrow}>
						<span className={ui.eyebrowLine} />
						CARDS TO KEEP AN EYE ON
					</div>
					<h1 className={styles.heading}>
						On your radar<span>.</span>
					</h1>
					<p className={styles.intro}>
						Save cards you are thinking about adding to your collection.
					</p>
				</div>
				<button className={ui.addButton} onClick={onAddCard}>
					<span>＋</span> Find a card
				</button>
			</div>

			<div className={styles.summary}>
				<span>WATCHLIST</span>
				<strong>{String(cards.length).padStart(2, "0")}</strong>
				<span>
					{cards.length === 1 ? "card saved for later" : "cards saved for later"}
				</span>
			</div>

			{cards.length > 0 ? (
				<>
					<div className={styles.gridToolbar}>
						<label className={styles.search}>
							<span aria-hidden="true">⌕</span>
							<input
								value={search}
								onChange={(event) => setSearch(event.target.value)}
								placeholder="Search your watchlist..."
								aria-label="Search watchlist"
							/>
							{search && (
								<button onClick={() => setSearch("")} aria-label="Clear search">
									×
								</button>
							)}
						</label>
						<span>
							Showing {visibleCards.length} of {cards.length}
						</span>
					</div>
					<CardGridControls
						columns={columns}
						onColumnsChange={onColumnsChange}
						sortBy={sortBy}
						onSortChange={setSortBy}
						filters={filters}
					/>
					{visibleCards.length > 0 ? (
						<div className={styles.grid} style={gridStyle}>
							{visibleCards.map((card) => (
								<div className={styles.item} key={card.id}>
									<Card
										card={card}
										onSelect={onSelectCard}
										showDetails={false}
									/>
									<button
										className={styles.removeButton}
										onClick={() => onRemoveCard(card.id)}>
										Remove from watchlist
									</button>
								</div>
							))}
						</div>
					) : (
						<div className={styles.emptyState}>
							<span>⌕</span>
							<h2>No cards match these filters.</h2>
							<p>Adjust your search or clear the selected filters.</p>
							<button className={ui.addButton} onClick={resetFilters}>
								Clear filters
							</button>
						</div>
					)}
				</>
			) : (
				<div className={styles.emptyState}>
					<span>◷</span>
					<h2>Your watchlist is clear.</h2>
					<p>Search TCGdex and save cards you might want to collect.</p>
					<button className={ui.addButton} onClick={onAddCard}>
						<span>＋</span> Find cards
					</button>
				</div>
			)}
		</section>
	);
}
