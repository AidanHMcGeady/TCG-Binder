import React, { useEffect, useState } from "react";
import Card from "../cards/Card";
import styles from "./BinderPage.module.css";
import ui from "../../styles/ui.module.css";

const cardsPerPage = 9;

export default function BinderPage({
	cards,
	binders,
	activeBinderId,
	onBinderChange,
	onCreateBinder,
	onAddCard,
	onSelectCard,
}) {
	const [page, setPage] = useState(0);
	const [isCreatingBinder, setIsCreatingBinder] = useState(false);
	const [binderName, setBinderName] = useState("");
	const pageCount = Math.max(1, Math.ceil(cards.length / cardsPerPage));
	const pageCards = cards.slice(page * cardsPerPage, (page + 1) * cardsPerPage);

	useEffect(() => {
		if (page >= pageCount) setPage(pageCount - 1);
	}, [page, pageCount]);

	const createBinder = (event) => {
		event.preventDefault();
		const name = binderName.trim();
		if (!name) return;
		onCreateBinder(name);
		setBinderName("");
		setIsCreatingBinder(false);
	};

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

			<div className={styles.binderTools}>
				<label>
					<span>OPEN BINDER</span>
					<select
						value={activeBinderId}
						onChange={(event) => {
							onBinderChange(event.target.value);
							setPage(0);
						}}>
						{binders.map((binder) => (
							<option key={binder.id} value={binder.id}>
								{binder.name}
							</option>
						))}
					</select>
				</label>
				<button
					type="button"
					className={styles.newBinderButton}
					onClick={() => setIsCreatingBinder((current) => !current)}>
					＋ New binder
				</button>
			</div>
			{isCreatingBinder && (
				<form className={styles.newBinderForm} onSubmit={createBinder}>
					<label htmlFor="new-binder-name">BINDER NAME</label>
					<input
						id="new-binder-name"
						value={binderName}
						onChange={(event) => setBinderName(event.target.value)}
						maxLength={32}
						placeholder="e.g. Holo collection"
						autoFocus
					/>
					<button type="submit" disabled={!binderName.trim()}>
						Create binder
					</button>
				</form>
			)}

			<div className={styles.toolbar}>
				<div>
					<strong>
						{cards.length} {cards.length === 1 ? "card" : "cards"}
					</strong>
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
					<span>{binders.find((binder) => binder.id === activeBinderId)?.name || "BINDER"}</span>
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
				Showing {pageCards.length} of {cards.length}{" "}
				{cards.length === 1 ? "card" : "cards"} in your collection.
			</p>
		</section>
	);
}
