import React from "react";
import Card from "./Card";

export default function CollectionPage({
	cards,
	filters,
	activeFilter,
	onFilterChange,
	search,
	onSearchChange,
	visibleCards,
	onAddCard,
	onFavorite,
	onSelectCard,
	onSort,
}) {
	return (
		<section className="collection-view">
			<div className="page-heading">
				<div>
					<div className="eyebrow">
						<span className="eyebrow-line" />
						YOUR PERSONAL ARCHIVE
					</div>
					<h1>
						A collection
						<br className="mobile-break" /> in progress<span>.</span>
					</h1>
					<p className="intro">Every card has a story. Keep yours together.</p>
				</div>
				<button className="add-button" onClick={onAddCard}>
					<span>＋</span> Add a card
				</button>
			</div>

			<div className="stats-row">
				<div className="stat">
					<span className="stat-label">TOTAL CARDS</span>
					<strong>{String(cards.length).padStart(2, "0")}</strong>
					<span className="stat-note">across your binder</span>
				</div>
				<div className="stat">
					<span className="stat-label">COLLECTION VALUE</span>
					<strong>
						$
						{cards
							.reduce((total, card) => total + Number(card.price), 0)
							.toFixed(2)}
					</strong>
					<span className="stat-note">estimated market value</span>
				</div>
				<div className="stat">
					<span className="stat-label">FAVORITES</span>
					<strong>
						{String(cards.filter((card) => card.favorite).length).padStart(
							2,
							"0",
						)}
					</strong>
					<span className="stat-note">the ones you treasure</span>
				</div>
				<div className="stat stat-decoration">
					<span className="decoration-mark">✳</span>
					<span>
						Collected with
						<br />a little intention.
					</span>
				</div>
			</div>

			<div className="collection-toolbar">
				<div className="toolbar-title">
					<h2>Your cards</h2>
					<span>{visibleCards.length} cards</span>
				</div>
				<label className="search-box">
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
			<div className="filter-row" role="tablist" aria-label="Filter cards">
				{filters.map((filter) => (
					<button
						key={filter}
						role="tab"
						aria-selected={activeFilter === filter}
						className={`filter-chip ${activeFilter === filter ? "active" : ""}`}
						onClick={() => onFilterChange(filter)}>
						{filter === "Favorites" && <span>♡</span>}
						{filter}
					</button>
				))}
				<button className="sort-button" onClick={onSort}>
					↕ <span>Sort by name</span>
				</button>
			</div>

			{visibleCards.length > 0 ? (
				<div className="card-grid">
					{visibleCards.map((card) => (
						<Card
							key={card.id}
							card={card}
							onFavorite={onFavorite}
							onSelect={onSelectCard}
						/>
					))}
				</div>
			) : (
				<div className="empty-state">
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
			<footer className="page-footer">
				<span>Made for the love of collecting</span>
				<span>
					Showing {visibleCards.length} of {cards.length} cards <i>✳</i>
				</span>
			</footer>
		</section>
	);
}
