import React from "react";
import Card from "../cards/Card";
import styles from "./CollectionPage.module.css";
import ui from "../../styles/ui.module.css";

export default function CollectionPage({
	cards,
	filters,
	activeFilter,
	onFilterChange,
	search,
	onSearchChange,
	visibleCards,
	onAddCard,
	onSelectCard,
	onSort,
}) {
	const collectionValues = cards.reduce((totals, card) => {
		if (card.price == null) return totals;
		const currency = card.priceCurrency || "USD";
		totals[currency] = (totals[currency] || 0) + Number(card.price);
		return totals;
	}, {});
	const collectionValue = Object.entries(collectionValues)
		.map(([currency, value]) =>
			new Intl.NumberFormat(undefined, {
				style: "currency",
				currency,
				maximumFractionDigits: 2,
			}).format(value),
		)
		.join(" · ");

	return (
		<section className={styles.collectionView}>
			<div className={styles.pageHeading}>
				<div>
					<div className={ui.eyebrow}>
						<span className={ui.eyebrowLine} />
						YOUR PERSONAL ARCHIVE
					</div>
					<h1 className={styles.heading}>
						A collection
						<br className={styles.mobileBreak} /> in progress<span>.</span>
					</h1>
					<p className={styles.intro}>
						Every card has a story. Keep yours together.
					</p>
				</div>
				<button className={ui.addButton} onClick={onAddCard}>
					<span>＋</span> Add a card
				</button>
			</div>

			<div className={styles.statsRow}>
				<div className={styles.stat}>
					<span className={styles.statLabel}>TOTAL CARDS</span>
					<strong>{String(cards.length).padStart(2, "0")}</strong>
					<span className={styles.statNote}>across your binder</span>
				</div>
				<div className={styles.stat}>
					<span className={styles.statLabel}>COLLECTION VALUE</span>
					<strong className={styles.collectionValue}>
						{collectionValue || "—"}
					</strong>
					<span className={styles.statNote}>estimated value by currency</span>
				</div>
				<div className={`${styles.stat} ${styles.statDecoration}`}>
					<span className={styles.decorationMark}>✳</span>
					<span>
						Collected with
						<br />a little intention.
					</span>
				</div>
			</div>

			<div className={styles.collectionToolbar}>
				<div className={styles.toolbarTitle}>
					<h2>Your cards</h2>
					<span>{visibleCards.length} cards</span>
				</div>
				<label className={styles.searchBox}>
					<span aria-hidden="true">⌕</span>
					<input
						value={search}
						onChange={(event) => onSearchChange(event.target.value)}
						placeholder="Search your collection..."
						aria-label="Search your collection"
					/>
					{search && (
						<button onClick={() => onSearchChange("")} aria-label="Clear search">
							×
						</button>
					)}
					<kbd>⌘ K</kbd>
				</label>
			</div>
			<div className={styles.filterRow} role="tablist" aria-label="Filter cards">
				{filters.map((filter) => (
					<button
						key={filter}
						role="tab"
						aria-selected={activeFilter === filter}
						className={`${styles.filterChip} ${activeFilter === filter ? styles.active : ""}`}
						onClick={() => onFilterChange(filter)}>
						{filter}
					</button>
				))}
				<button className={styles.sortButton} onClick={onSort}>
					↕ <span>Sort by name</span>
				</button>
			</div>

			{visibleCards.length > 0 ? (
				<div className={styles.cardGrid}>
					{visibleCards.map((card) => (
						<Card
							key={card.id}
							card={card}
							onSelect={onSelectCard}
						/>
					))}
				</div>
			) : (
				<div className={styles.emptyState}>
					<span>⌕</span>
					<h3>No cards found</h3>
					<p>Try another search or choose a different filter.</p>
					<button
						onClick={() => {
							onSearchChange("");
							onFilterChange("All cards");
						}}>
						Show all cards
					</button>
				</div>
			)}
			<footer className={styles.pageFooter}>
				<span>Made for the love of collecting</span>
				<span>
					Showing {visibleCards.length} of {cards.length} cards <i>✳</i>
				</span>
			</footer>
		</section>
	);
}
