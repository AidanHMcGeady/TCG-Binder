import React from "react";
import artStyles from "./CardArt.module.css";
import styles from "./Card.module.css";
import VariantArtwork from "./VariantArtwork";

export default function Card({ card, onSelect, showDetails = true }) {
	const rarityModifier =
		styles[`rarity-${card.rarity.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`];

	return (
		<article className={styles.cardItem}>
			<button
				className={`${artStyles.tile} ${card.image ? artStyles.hasImage : artStyles[card.color] || ""}`}
				onClick={() => onSelect(card)}
				aria-label={`View ${card.name}`}>
				{card.image ? (
					<VariantArtwork
						src={card.image}
						variant={card.variant}
						rarity={card.rarity}
						className={artStyles.imageArtwork}
					/>
				) : (
					<>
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
					{showDetails && (
						<p>
							{card.set}
							{card.variant?.label ? ` · ${card.variant.label}` : ""}
						</p>
					)}
				</div>
			</div>
			{showDetails && (
				<div className={styles.cardFooter}>
					<span className={`${styles.rarity} ${rarityModifier || ""}`}>
						<i />
						{card.rarity}
					</span>
					<span className={styles.cardPrice}>
						{card.price == null
							? "—"
							: new Intl.NumberFormat(undefined, {
									style: "currency",
									currency: card.priceCurrency || "USD",
									maximumFractionDigits: 2,
								}).format(Number(card.price))}
					</span>
				</div>
			)}
		</article>
	);
}
