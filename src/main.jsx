import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const starterCards = [
	{
		id: 1,
		name: "Verdant Warden",
		kind: "Creature",
		set: "Wilds of Eldergrove",
		number: "014 / 180",
		rarity: "Mythic",
		price: 18.5,
		color: "forest",
		symbol: "✳",
		favorite: true,
	},
	{
		id: 2,
		name: "Sunstone Familiar",
		kind: "Creature",
		set: "Dawnfall",
		number: "032 / 140",
		rarity: "Rare",
		price: 7.25,
		color: "sun",
		symbol: "☼",
		favorite: false,
	},
	{
		id: 3,
		name: "Tidal Memory",
		kind: "Spell",
		set: "Tides of Aether",
		number: "088 / 160",
		rarity: "Uncommon",
		price: 3.8,
		color: "ocean",
		symbol: "≈",
		favorite: true,
	},
	{
		id: 4,
		name: "The Last Ember",
		kind: "Spell",
		set: "Ashen Realms",
		number: "006 / 120",
		rarity: "Mythic",
		price: 24,
		color: "ember",
		symbol: "✦",
		favorite: false,
	},
	{
		id: 5,
		name: "Mossback Guardian",
		kind: "Creature",
		set: "Wilds of Eldergrove",
		number: "057 / 180",
		rarity: "Rare",
		price: 5.4,
		color: "moss",
		symbol: "❋",
		favorite: false,
	},
	{
		id: 6,
		name: "Moonlit Passage",
		kind: "Land",
		set: "Dawnfall",
		number: "102 / 140",
		rarity: "Uncommon",
		price: 2.15,
		color: "moon",
		symbol: "☾",
		favorite: false,
	},
	{
		id: 7,
		name: "Cloudspire Drake",
		kind: "Creature",
		set: "Tides of Aether",
		number: "041 / 160",
		rarity: "Rare",
		price: 11.6,
		color: "sky",
		symbol: "⌁",
		favorite: true,
	},
	{
		id: 8,
		name: "Quiet the Storm",
		kind: "Spell",
		set: "Ashen Realms",
		number: "076 / 120",
		rarity: "Common",
		price: 0.75,
		color: "lilac",
		symbol: "✧",
		favorite: false,
	},
];

const TCGDEX_API = "https://api.tcgdex.net/v2/en";

function cardFromTCGdex(details) {
	const setName = details.set?.name || "Unknown set";
	const cardCount = details.set?.cardCount?.official;
	return {
		id: details.id,
		name: details.name,
		kind:
			details.category === "Pokemon" ? "Pokémon" : details.category || "Card",
		set: setName,
		number: `${details.localId || "?"}${cardCount ? ` / ${cardCount}` : ""}`,
		rarity: details.rarity || "Unknown",
		price: null,
		image: details.image ? `${details.image}/low.webp` : "",
		color: "lilac",
		symbol: "✧",
		favorite: false,
	};
}

function Card({ card, onFavorite, onSelect }) {
	return (
		<article className="card-item">
			<button
				className={`card-art ${card.image ? "has-image" : `art-${card.color}`}`}
				onClick={() => onSelect(card)}
				aria-label={`View ${card.name}`}>
				{card.image ? (
					<img src={card.image} alt="" loading="lazy" />
				) : (
					<>
						<span className="art-frame" />
						<span className="art-symbol" aria-hidden="true">
							{card.symbol}
						</span>
						<span className="art-caption">{card.kind}</span>
						<span className="card-number">{card.number}</span>
					</>
				)}
			</button>
			<div className="card-meta">
				<div>
					<button className="card-name" onClick={() => onSelect(card)}>
						{card.name}
					</button>
					<p>{card.set}</p>
				</div>
				<button
					className={`favorite-button ${card.favorite ? "is-favorite" : ""}`}
					onClick={() => onFavorite(card.id)}
					aria-label={
						card.favorite
							? `Remove ${card.name} from favorites`
							: `Add ${card.name} to favorites`
					}
					aria-pressed={card.favorite}>
					{card.favorite ? "♥" : "♡"}
				</button>
			</div>
			<div className="card-footer">
				<span
					className={`rarity rarity-${card.rarity.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
					<i />
					{card.rarity}
				</span>
				<span className="card-price">
					{card.price == null ? "—" : `$${Number(card.price).toFixed(2)}`}
				</span>
			</div>
		</article>
	);
}

function App() {
	const [cards, setCards] = useState(starterCards);
	const [activeFilter, setActiveFilter] = useState("All cards");
	const [search, setSearch] = useState("");
	const [showForm, setShowForm] = useState(false);
	const [selectedCard, setSelectedCard] = useState(null);
	const [tcgdexQuery, setTcgdexQuery] = useState("");
	const [tcgdexResults, setTcgdexResults] = useState([]);
	const [tcgdexStatus, setTcgdexStatus] = useState("idle");
	const [tcgdexError, setTcgdexError] = useState("");
	const [addingCardId, setAddingCardId] = useState(null);

	const filters = useMemo(
		() => [
			"All cards",
			...new Set(cards.map((card) => card.kind)),
			"Favorites",
		],
		[cards],
	);

	useEffect(() => {
		const query = tcgdexQuery.trim();
		if (!showForm || query.length < 2) {
			setTcgdexResults([]);
			setTcgdexStatus("idle");
			setTcgdexError("");
			return undefined;
		}

		const controller = new AbortController();
		setTcgdexResults([]);
		setTcgdexStatus("loading");
		const timeout = window.setTimeout(async () => {
			setTcgdexError("");
			try {
				const params = new URLSearchParams({
					name: query,
					"pagination:page": "1",
					"pagination:itemsPerPage": "12",
				});
				const response = await fetch(`${TCGDEX_API}/cards?${params}`, {
					signal: controller.signal,
				});
				if (!response.ok)
					throw new Error(`TCGdex search failed (${response.status}).`);
				const results = await response.json();
				if (!Array.isArray(results))
					throw new Error("TCGdex returned an unexpected response.");
				setTcgdexResults(results);
				setTcgdexStatus("ready");
			} catch (error) {
				if (!controller.signal.aborted) {
					setTcgdexError(
						error instanceof Error
							? error.message
							: "Could not load cards from TCGdex.",
					);
					setTcgdexStatus("error");
				}
			}
		}, 300);

		return () => {
			window.clearTimeout(timeout);
			controller.abort();
		};
	}, [showForm, tcgdexQuery]);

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

	const addTCGdexCard = async (result) => {
		if (cards.some((card) => card.id === result.id)) {
			setTcgdexError("This card is already in your binder.");
			return;
		}

		setAddingCardId(result.id);
		setTcgdexError("");
		try {
			const response = await fetch(
				`${TCGDEX_API}/cards/${encodeURIComponent(result.id)}`,
			);
			if (!response.ok)
				throw new Error(`Could not load card details (${response.status}).`);
			const details = await response.json();
			if (!details.id || !details.name)
				throw new Error("TCGdex returned incomplete card details.");
			const card = cardFromTCGdex(details);
			setCards((current) =>
				current.some((existing) => existing.id === card.id)
					? current
					: [card, ...current],
			);
			setShowForm(false);
			setTcgdexQuery("");
		} catch (error) {
			setTcgdexError(
				error instanceof Error
					? error.message
					: "Could not add this card from TCGdex.",
			);
		} finally {
			setAddingCardId(null);
		}
	};

	return (
		<div className="app-shell">
			<aside className="sidebar">
				<a className="brand" href="#" aria-label="Binder home">
					<span className="brand-mark">
						<span />
					</span>
					<span>
						binder<span className="brand-period">.</span>
					</span>
				</a>
				<div className="sidebar-label">LIBRARY</div>
				<nav className="side-nav" aria-label="Main navigation">
					<a className="side-link selected" href="#collection">
						<span className="nav-icon">▦</span>Collection
						<span className="nav-count">{cards.length}</span>
					</a>
					<a
						className="side-link"
						href="#collection"
						onClick={() => setActiveFilter("Favorites")}>
						<span className="nav-icon">♡</span>Favorites
					</a>
				</nav>
				<div className="sidebar-label sets-label">YOUR SETS</div>
				<div className="set-link">
					<span className="set-dot dot-green" />
					Wilds of Eldergrove<span>2</span>
				</div>
				<div className="set-link">
					<span className="set-dot dot-blue" />
					Tides of Aether<span>2</span>
				</div>
				<div className="set-link">
					<span className="set-dot dot-orange" />
					Ashen Realms<span>2</span>
				</div>
				<div className="set-link">
					<span className="set-dot dot-purple" />
					Dawnfall<span>2</span>
				</div>
				<div className="sidebar-bottom">
					<div className="storage-card">
						<div className="storage-heading">
							<span>Binder space</span>
							<span>08 / 36</span>
						</div>
						<div className="storage-track">
							<span />
						</div>
						<p>Your collection is taking shape.</p>
					</div>
					<div className="profile">
						<div className="avatar">S</div>
						<div>
							<strong>Sam Rivera</strong>
							<span>Collector</span>
						</div>
						<span className="profile-menu">···</span>
					</div>
				</div>
			</aside>

			<main className="main-content" id="collection">
				<header className="topbar">
					<div className="breadcrumb">
						Library <span>/</span> <strong>Collection</strong>
					</div>
					<div className="topbar-right">
						<span className="sync-status">
							<i /> All changes saved
						</span>
						<button className="help-button" aria-label="Help">
							?
						</button>
					</div>
				</header>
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
							<p className="intro">
								Every card has a story. Keep yours together.
							</p>
						</div>
						<button
							className="add-button"
							onClick={() => {
								setTcgdexQuery("");
								setTcgdexError("");
								setShowForm(true);
							}}>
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
								onChange={(event) => setSearch(event.target.value)}
								placeholder="Search your collection..."
								aria-label="Search your collection"
							/>
							{search && (
								<button onClick={() => setSearch("")} aria-label="Clear search">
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
								onClick={() => setActiveFilter(filter)}>
								{filter === "Favorites" && <span>♡</span>}
								{filter}
							</button>
						))}
						<button
							className="sort-button"
							onClick={() =>
								setCards((current) =>
									[...current].sort((a, b) => a.name.localeCompare(b.name)),
								)
							}>
							↕ <span>Sort by name</span>
						</button>
					</div>

					{visibleCards.length > 0 ? (
						<div className="card-grid">
							{visibleCards.map((card) => (
								<Card
									key={card.id}
									card={card}
									onFavorite={toggleFavorite}
									onSelect={setSelectedCard}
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
									setSearch("");
									setActiveFilter("All cards");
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
			</main>

			{showForm && (
				<div
					className="modal-backdrop"
					onMouseDown={(event) => {
						if (event.target === event.currentTarget) setShowForm(false);
					}}>
					<section
						className="modal"
						role="dialog"
						aria-modal="true"
						aria-labelledby="add-title">
						<button
							className="modal-close"
							onClick={() => setShowForm(false)}
							aria-label="Close dialog">
							×
						</button>
						<div className="eyebrow">
							<span className="eyebrow-line" />
							TCGDEX CARD DATABASE
						</div>
						<h2 id="add-title">
							Find a card<span>.</span>
						</h2>
						<p className="modal-copy">
							Search Pokémon TCG cards and add one to your binder.
						</p>
						<label className="tcgdex-search">
							<span aria-hidden="true">⌕</span>
							<input
								value={tcgdexQuery}
								onChange={(event) => setTcgdexQuery(event.target.value)}
								placeholder="Search by card name..."
								autoFocus
							/>
						</label>
						<div className="tcgdex-results" aria-live="polite">
							{tcgdexQuery.trim().length < 2 && (
								<p className="tcgdex-hint">
									Enter at least 2 characters to search.
								</p>
							)}
							{tcgdexStatus === "loading" && (
								<p className="tcgdex-hint">Searching TCGdex…</p>
							)}
							{tcgdexStatus === "ready" && tcgdexResults.length === 0 && (
								<p className="tcgdex-hint">
									No matching cards found. Try another name.
								</p>
							)}
							{tcgdexResults.map((result) => {
								const inBinder = cards.some((card) => card.id === result.id);
								return (
									<div className="tcgdex-result" key={result.id}>
										{result.image ? (
											<img
												src={`${result.image}/low.webp`}
												alt=""
												loading="lazy"
											/>
										) : (
											<span className="tcgdex-image-placeholder">✧</span>
										)}
										<div className="tcgdex-result-info">
											<strong>{result.name}</strong>
											<span>
												{result.id} · #{result.localId}
											</span>
										</div>
										<button
											className="tcgdex-add"
											onClick={() => addTCGdexCard(result)}
											disabled={inBinder || addingCardId !== null}>
											{inBinder
												? "In binder"
												: addingCardId === result.id
													? "Adding…"
													: "＋ Add"}
										</button>
									</div>
								);
							})}
							{tcgdexStatus === "error" && (
								<p className="form-error" role="alert">
									{tcgdexError}
								</p>
							)}
							{tcgdexStatus !== "error" && tcgdexError && (
								<p className="form-error" role="alert">
									{tcgdexError}
								</p>
							)}
						</div>
						<a
							className="tcgdex-credit"
							href="https://tcgdex.dev"
							target="_blank"
							rel="noreferrer">
							Card data and images provided by TCGdex ↗
						</a>
					</section>
				</div>
			)}

			{selectedCard && (
				<div
					className="modal-backdrop"
					onMouseDown={(event) => {
						if (event.target === event.currentTarget) setSelectedCard(null);
					}}>
					<section
						className="modal detail-modal"
						role="dialog"
						aria-modal="true"
						aria-labelledby="detail-title">
						<button
							className="modal-close"
							onClick={() => setSelectedCard(null)}
							aria-label="Close dialog">
							×
						</button>
						<div
							className={`detail-art ${selectedCard.image ? "has-image" : `art-${selectedCard.color}`}`}>
							{selectedCard.image ? (
								<img
									src={selectedCard.image.replace("/low.webp", "/high.webp")}
									alt=""
								/>
							) : (
								<>
									<span className="art-frame" />
									<span className="art-symbol">{selectedCard.symbol}</span>
									<span className="art-caption">{selectedCard.kind}</span>
								</>
							)}
						</div>
						<div className="eyebrow">
							<span className="eyebrow-line" />
							{selectedCard.rarity.toUpperCase()} · {selectedCard.number}
						</div>
						<h2 id="detail-title">
							{selectedCard.name}
							<span>.</span>
						</h2>
						<p className="modal-copy">{selectedCard.set}</p>
						<div className="detail-value">
							<span>Estimated value</span>
							<strong>
								{selectedCard.price == null
									? "Not available"
									: `$${Number(selectedCard.price).toFixed(2)}`}
							</strong>
						</div>
						<button
							className="add-button modal-submit"
							onClick={() => toggleFavorite(selectedCard.id)}>
							{selectedCard.favorite
								? "♥ Remove from favorites"
								: "♡ Add to favorites"}
						</button>
					</section>
				</div>
			)}
		</div>
	);
}

createRoot(document.getElementById("root")).render(<App />);
