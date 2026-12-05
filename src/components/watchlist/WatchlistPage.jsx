import React from "react";
import Card from "../cards/Card";
import styles from "./WatchlistPage.module.css";
import ui from "../../styles/ui.module.css";

export default function WatchlistPage({
	cards,
	onAddCard,
	onRemoveCard,
	onSelectCard,
}) {
	return (
		<section className={styles.page}>
			<div className={styles.header}>
				<div>
					<div className={ui.eyebrow}>
						<span className={ui.eyebrowLine} />
						CARDS TO KEEP AN EYE ON
					</div>
					<h1 className={styles.heading}>
						On your radar<span>.</span>
					</h1>
					<p className={styles.intro}>
						Save cards you are thinking about adding to your collection.
					</p>
				</div>
				<button className={ui.addButton} onClick={onAddCard}>
					<span>＋</span> Find a card
				</button>
			</div>

			<div className={styles.summary}>
				<span>WATCHLIST</span>
				<strong>{String(cards.length).padStart(2, "0")}</strong>
				<span>{cards.length === 1 ? "card saved for later" : "cards saved for later"}</span>
			</div>

			{cards.length > 0 ? (
				<div className={styles.grid}>
					{cards.map((card) => (
						<div className={styles.item} key={card.id}>
							<Card
								card={card}
								onSelect={onSelectCard}
							/>
							<button
								className={styles.removeButton}
								onClick={() => onRemoveCard(card.id)}>
								Remove from watchlist
							</button>
						</div>
					))}
				</div>
			) : (
				<div className={styles.emptyState}>
					<span>◷</span>
					<h2>Your watchlist is clear.</h2>
					<p>Search TCGdex and save cards you might want to collect.</p>
					<button className={ui.addButton} onClick={onAddCard}>
						<span>＋</span> Find cards
					</button>
				</div>
			)}
		</section>
	);
}
