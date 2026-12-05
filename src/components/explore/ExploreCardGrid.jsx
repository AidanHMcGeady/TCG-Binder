import React from "react";
import VariantArtwork from "../cards/VariantArtwork";
import styles from "./ExplorePage.module.css";

function VariantLoadingCard({ card, status, onRetry }) {
	return (
		<div className={styles.variantLoadingCard}>
			<strong>{card.name}</strong>
			<span>
				{status.status === "error"
					? status.message
					: "Loading print variants…"}
			</span>
			{status.status === "error" && (
				<button type="button" onClick={() => onRetry(card)}>
					Retry
				</button>
			)}
		</div>
	);
}

function VariantCardOption({
	card,
	details,
	variant,
	existingIds,
	selectedVariantIds,
	isAdding,
	onToggle,
}) {
	const entryId = `${card.id}::${variant.key}`;
	const alreadyAdded = existingIds.has(entryId);
	const selected = selectedVariantIds.includes(entryId);

	return (
		<label
			className={`${styles.cardOption} ${selected ? styles.cardSelected : ""} ${alreadyAdded ? styles.cardAdded : ""}`}
			key={entryId}>
			<input
				type="checkbox"
				checked={selected}
				disabled={alreadyAdded || isAdding}
				onChange={() => onToggle(entryId, selected)}
				aria-label={`Select ${card.name}, ${variant.label}`}
			/>
			<VariantArtwork
				src={card.image || details.image}
				variant={variant}
				className={styles.cardVisual}
				placeholder={
					<span className={styles.cardImagePlaceholder}>✧</span>
				}
			/>
			<span className={styles.cardInfo}>
				<strong>{card.name}</strong>
				<span>#{card.localId}</span>
				<span className={styles.cardVariantLabel}>{variant.label}</span>
				{alreadyAdded && <span className={styles.addedLabel}>Added</span>}
			</span>
		</label>
	);
}

export default function ExploreCardGrid({
	cards,
	variantData,
	existingIds,
	selectedVariantIds,
	isAdding,
	gridStyle,
	onRetry,
	onToggleVariant,
}) {
	return (
		<div className={styles.cardGrid} style={gridStyle}>
			{cards.flatMap((card) => {
				const cardVariants = variantData[card.id];
				if (cardVariants?.status !== "ready") {
					return [
						<VariantLoadingCard
							card={card}
							status={cardVariants || { status: "loading" }}
							onRetry={onRetry}
							key={card.id}
						/>,
					];
				}

				return cardVariants.variants.map((variant) => (
					<VariantCardOption
						card={card}
						details={cardVariants.details}
						variant={variant}
						existingIds={existingIds}
						selectedVariantIds={selectedVariantIds}
						isAdding={isAdding}
						onToggle={onToggleVariant}
						key={`${card.id}::${variant.key}`}
					/>
				));
			})}
		</div>
	);
}
