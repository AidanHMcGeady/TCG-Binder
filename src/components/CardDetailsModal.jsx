import React from "react";

export default function CardDetailsModal({ card, onClose, onFavorite }) {
	return (
		<div
			className="modal-backdrop"
			onMouseDown={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}>
			<section
				className="modal detail-modal"
				role="dialog"
				aria-modal="true"
				aria-labelledby="detail-title">
				<button
					className="modal-close"
					onClick={onClose}
					aria-label="Close dialog">
					×
				</button>
				<div
					className={`detail-art ${card.image ? "has-image" : `art-${card.color}`}`}>
					{card.image ? (
						<img
							src={card.image.replace("/low.webp", "/high.webp")}
							alt=""
						/>
					) : (
						<>
							<span className="art-frame" />
							<span className="art-symbol">{card.symbol}</span>
							<span className="art-caption">{card.kind}</span>
						</>
					)}
				</div>
				<div className="eyebrow">
					<span className="eyebrow-line" />
					{card.rarity.toUpperCase()} · {card.number}
				</div>
				<h2 id="detail-title">
					{card.name}
					<span>.</span>
				</h2>
				<p className="modal-copy">{card.set}</p>
				<div className="detail-value">
					<span>Estimated value</span>
					<strong>
						{card.price == null
							? "Not available"
							: `$${Number(card.price).toFixed(2)}`}
					</strong>
				</div>
				<button
					className="add-button modal-submit"
					onClick={() => onFavorite(card.id)}>
					{card.favorite ? "♥ Remove from favorites" : "♡ Add to favorites"}
				</button>
			</section>
		</div>
	);
}
