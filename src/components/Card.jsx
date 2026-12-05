import React from "react";

export default function Card({ card, onFavorite, onSelect }) {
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
