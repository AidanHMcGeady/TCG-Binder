import React from "react";
import { tcgdexLanguages } from "../../data/tcgdexLanguages";
import styles from "./ExplorePage.module.css";

export default function ExploreCatalogControls({
	language,
	selectedSet,
	destination,
	onLanguageChange,
	onDestinationChange,
	onBackToSets,
}) {
	return (
		<>
			<div className={styles.exploreControls}>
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
			</div>

			{selectedSet && (
				<div className={styles.setSummary}>
					<button
						className={styles.backToSets}
						type="button"
						onClick={onBackToSets}>
						← All expansions
					</button>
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
