import React from "react";
import styles from "../CardDetailsModal.module.css";
import { isCardInBinder } from "../../../services/binderTargets";

export default function BinderAssignmentsPanel({
	binders,
	collectionCards,
	isInCollection,
	selectedBinderIds,
	onToggleBinder,
	binderName,
	onBinderNameChange,
	onCreateBinder,
	onSaveAssignments,
}) {
	return (
		<div className={styles.printsPanel}>
			<section className={styles.binderAssignments}>
				<div className={styles.sectionHeading}>
					<div>
						<span>YOUR BINDERS</span>
						<p>
							{isInCollection
								? "Choose every binder holding this card."
								: "Choose where this card should be filed."}
						</p>
					</div>
				</div>
				<div className={styles.binderChoices}>
					{binders.map((binder) => {
						const cardCount = collectionCards.filter((card) =>
							isCardInBinder(binder, card),
						).length;

						return (
							<label key={binder.id}>
								<input
									type="checkbox"
									checked={selectedBinderIds.includes(binder.id)}
									onChange={() => onToggleBinder(binder.id)}
								/>
								<span>{binder.name}</span>
								<small>
									{cardCount} {cardCount === 1 ? "card" : "cards"}
								</small>
							</label>
						);
					})}
				</div>
				<form className={styles.createBinder} onSubmit={onCreateBinder}>
					<input
						value={binderName}
						onChange={(event) => onBinderNameChange(event.target.value)}
						placeholder="Create a binder…"
						maxLength={32}
						aria-label="New binder name"
					/>
					<button type="submit" disabled={!binderName.trim()}>
						Create
					</button>
				</form>
				{isInCollection ? (
					<button
						className={styles.saveAssignments}
						onClick={onSaveAssignments}>
						Save binder assignments
					</button>
				) : (
					<p className={styles.historyNote}>
						Add this card to apply the selected binders.
					</p>
				)}
			</section>
		</div>
	);
}
