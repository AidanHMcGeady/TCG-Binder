import React from "react";
import { tcgdexLanguages } from "../../data/tcgdexLanguages";
import styles from "./ExplorePage.module.css";

const games = [
	{ id: "tcg", name: "Pokémon TCG" },
	{ id: "pocket", name: "Pokémon TCG Pocket" },
];

export default function ExploreCatalogControls({
	game,
	language,
	sets,
	setsStatus,
	selectedSetId,
	selectedSet,
	destination,
	onGameChange,
	onLanguageChange,
	onSetChange,
	onDestinationChange,
}) {
	return (
		<>
			<div className={styles.exploreControls}>
				<div className={styles.gameField}>
					<span className={styles.fieldLabel}>TCG OPTION</span>
					<div className={styles.gameOptions} role="tablist" aria-label="TCG option">
						{games.map((option) => (
							<button
								key={option.id}
								role="tab"
								aria-selected={game === option.id}
								className={`${styles.gameOption} ${game === option.id ? styles.active : ""}`}
								onClick={() => onGameChange(option.id)}>
								{option.name}
							</button>
						))}
					</div>
				</div>
				<label className={styles.selectField}>
					<span className={styles.fieldLabel}>LANGUAGE</span>
					<select
						value={language}
						onChange={(event) => onLanguageChange(event.target.value)}>
						{tcgdexLanguages.map((option) => (
							<option key={option.id} value={option.id}>
								{option.name}
							</option>
						))}
					</select>
				</label>
				<label className={styles.selectField}>
					<span className={styles.fieldLabel}>SET</span>
					<select
						value={selectedSetId}
						onChange={(event) => onSetChange(event.target.value)}
						disabled={setsStatus !== "ready" || sets.length === 0}>
						{setsStatus === "loading" && <option value="">Loading sets…</option>}
						{setsStatus === "error" && <option value="">Sets unavailable</option>}
						{setsStatus === "ready" && sets.length === 0 && (
							<option value="">No sets available</option>
						)}
						{sets.map((set) => (
							<option key={set.id} value={set.id}>
								{set.name} · {set.cardCount?.official ?? set.cardCount?.total ?? 0}
							</option>
						))}
					</select>
				</label>
			</div>

			{selectedSet && (
				<div className={styles.setSummary}>
					{selectedSet.logo && (
						<img src={`${selectedSet.logo}.webp`} alt="" loading="lazy" />
					)}
					<div>
						<h2>{selectedSet.name}</h2>
						<p>
							{selectedSet.cardCount?.official ?? selectedSet.cardCount?.total ?? 0}{" "}
							cards in this set
						</p>
					</div>
					<div className={styles.destination}>
						<label htmlFor="explore-destination">ADD TO</label>
						<select
							id="explore-destination"
							value={destination}
							onChange={(event) =>
								onDestinationChange(event.target.value)
							}>
							<option value="collection">Collection</option>
							<option value="watchlist">Watchlist</option>
						</select>
					</div>
				</div>
			)}
		</>
	);
}
