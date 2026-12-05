import React from "react";
import styles from "./ExplorePage.module.css";

function getSetMark(name) {
	return name
		.split(/\s+/)
		.slice(0, 3)
		.map((word) => word[0])
		.join("")
		.toUpperCase();
}

function SetLogo({ set }) {
	if (!set.logo) {
		return (
			<span className={styles.setLogoFallback} aria-hidden="true">
				{getSetMark(set.name)}
			</span>
		);
	}

	return (
		<>
			<img
				className={styles.setLogo}
				src={`${set.logo}.webp`}
				alt=""
				loading="lazy"
				onError={(event) => {
					event.currentTarget.hidden = true;
					event.currentTarget.nextElementSibling.hidden = false;
				}}
			/>
			<span className={styles.setLogoFallback} aria-hidden="true" hidden>
				{getSetMark(set.name)}
			</span>
		</>
	);
}

export default function ExploreSetGrid({ sets, onSelectSet }) {
	return (
		<div className={styles.setGrid}>
			{sets.map((set) => (
				<button
					className={styles.setTile}
					type="button"
					key={set.id}
					onClick={() => onSelectSet(set.id)}
					aria-label={`Browse ${set.name}`}>
					<span className={styles.setLogoArea}>
						<SetLogo set={set} />
					</span>
					<strong>{set.name}</strong>
					<span>
						{set.cardCount?.official ?? set.cardCount?.total ?? 0} cards
					</span>
				</button>
			))}
		</div>
	);
}
