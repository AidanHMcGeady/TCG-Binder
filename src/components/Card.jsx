import React from "react";
import artStyles from "./CardArt.module.css";
import styles from "./Card.module.css";

export default function Card({ card, onFavorite, onSelect }) {
	const rarityModifier =
		styles[`rarity-${card.rarity.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`];

	return (
		<article className={styles.cardItem}>
			<button
				className={`${artStyles.tile} ${card.image ? artStyles.hasImage : artStyles[card.color] || ""}`}
				onClick={() => onSelect(card)}
				aria-label={`View ${card.name}`}>
				{card.image ? (
					<img src={card.image} alt="" loading="lazy" />
				) : (
					<>
						<span className={artStyles.frame} />
						<span className={artStyles.symbol} aria-hidden="true">
							{card.symbol}
						</span>
						<span className={artStyles.caption}>{card.kind}</span>
						<span className={artStyles.number}>{card.number}</span>
					</>
				)}
			</button>
			<div className={styles.cardMeta}>
				<div>
					<button className={styles.cardName} onClick={() => onSelect(card)}>
						{card.name}
					</button>
					<p>{card.set}</p>
				</div>
				<button
					className={`${styles.favoriteButton} ${card.favorite ? styles.isFavorite : ""}`}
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
			<div className={styles.cardFooter}>
				<span className={`${styles.rarity} ${rarityModifier || ""}`}>
					<i />
					{card.rarity}
				</span>
				<span className={styles.cardPrice}>
					{card.price == null ? "—" : `$${Number(card.price).toFixed(2)}`}
				</span>
			</div>
		</article>
	);
}
