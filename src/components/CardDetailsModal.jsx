import React from "react";
import artStyles from "./CardArt.module.css";
import modalStyles from "./Modal.module.css";
import styles from "./CardDetailsModal.module.css";
import ui from "../styles/ui.module.css";

export default function CardDetailsModal({ card, onClose, onFavorite }) {
	return (
		<div
			className={modalStyles.backdrop}
			onMouseDown={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}>
			<section
				className={`${modalStyles.modal} ${styles.detailModal}`}
				role="dialog"
				aria-modal="true"
				aria-labelledby="detail-title">
				<button
					className={modalStyles.close}
					onClick={onClose}
					aria-label="Close dialog">
					×
				</button>
				<div
					className={`${artStyles.detail} ${card.image ? artStyles.hasImage : artStyles[card.color] || ""}`}>
					{card.image ? (
						<img
							src={card.image.replace("/low.webp", "/high.webp")}
							alt=""
						/>
					) : (
						<>
							<span className={artStyles.frame} />
							<span className={artStyles.symbol}>{card.symbol}</span>
							<span className={artStyles.caption}>{card.kind}</span>
						</>
					)}
				</div>
				<div className={ui.eyebrow}>
					<span className={ui.eyebrowLine} />
					{card.rarity.toUpperCase()} · {card.number}
				</div>
				<h2 id="detail-title">
					{card.name}
					<span>.</span>
				</h2>
				<p className={ui.modalCopy}>{card.set}</p>
				<div className={styles.detailValue}>
					<span>Estimated value</span>
					<strong>
						{card.price == null
							? "Not available"
							: `$${Number(card.price).toFixed(2)}`}
					</strong>
				</div>
				<button
					className={`${ui.addButton} ${ui.modalSubmit}`}
					onClick={() => onFavorite(card.id)}>
					{card.favorite ? "♥ Remove from favorites" : "♡ Add to favorites"}
				</button>
			</section>
		</div>
	);
}
