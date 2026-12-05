import React, { useEffect, useState } from "react";
import Card from "../cards/Card";
import styles from "./BinderPage.module.css";
import ui from "../../styles/ui.module.css";

const cardsPerPage = 9;

export default function BinderPage({
	cards,
	onAddCard,
	onSelectCard,
}) {
	const [page, setPage] = useState(0);
	const pageCount = Math.max(1, Math.ceil(cards.length / cardsPerPage));
	const pageCards = cards.slice(page * cardsPerPage, (page + 1) * cardsPerPage);

	useEffect(() => {
		if (page >= pageCount) setPage(pageCount - 1);
	}, [page, pageCount]);

	return (
		<section className={styles.page}>
			<div className={styles.header}>
				<div>
					<div className={ui.eyebrow}>
						<span className={ui.eyebrowLine} />
						YOUR PHYSICAL ARCHIVE
					</div>
					<h1 className={styles.heading}>
						Your binder<span>.</span>
					</h1>
					<p className={styles.intro}>
						A pocket for every card you want to keep close.
					</p>
				</div>
				<button className={ui.addButton} onClick={onAddCard}>
					<span>＋</span> Add a card
				</button>
			</div>

			<div className={styles.toolbar}>
				<div>
					<strong>{cards.length} cards</strong>
					<span> · 9-pocket layout</span>
				</div>
				<div className={styles.pagination} aria-label="Binder pages">
					<button
						onClick={() => setPage((current) => Math.max(0, current - 1))}
						disabled={page === 0}
						aria-label="Previous binder page">
						←
					</button>
					<span>
						Page {page + 1} of {pageCount}
					</span>
					<button
						onClick={() =>
							setPage((current) => Math.min(pageCount - 1, current + 1))
						}
						disabled={page >= pageCount - 1}
						aria-label="Next binder page">
						→
					</button>
				</div>
			</div>

			<div className={styles.binder}>
				<div className={styles.spine} aria-hidden="true">
					<span>BINDER</span>
					<i>✳</i>
				</div>
				<div className={styles.pockets}>
					{Array.from({ length: cardsPerPage }, (_, index) => {
						const card = pageCards[index];
						return card ? (
							<div className={styles.pocket} key={card.id}>
								<Card
									card={card}
									onSelect={onSelectCard}
								/>
							</div>
						) : (
							<button
								className={styles.emptyPocket}
								key={`empty-${page}-${index}`}
								onClick={onAddCard}>
								<span>＋</span>
								<span>Empty pocket</span>
							</button>
						);
					})}
				</div>
			</div>
			<p className={styles.note}>
				Showing {pageCards.length} of {cards.length} cards in your collection.
			</p>
		</section>
	);
}
