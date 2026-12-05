import React from "react";
import VariantArtwork from "../cards/VariantArtwork";
import styles from "./ExplorePage.module.css";

function getSpecialStampLabel(variant) {
	const stamps = Array.isArray(variant.stamp)
		? variant.stamp
		: variant.stamp
			? [variant.stamp]
			: [];
	const specialStamps = stamps.filter(
		(stamp) => !["set-logo", "first-edition"].includes(stamp.toLowerCase()),
	);
	if (specialStamps.length === 0) return "";

	return specialStamps.some((stamp) =>
		/(award|champ|cup|event|league|medal|play|prerelease|prize|reward|silver|gold|bronze|staff|tournament|world)/i.test(
			stamp,
		),
	)
		? "Prize / event stamp"
		: "Special stamp";
}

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
	const isPromo =
		details.rarity?.toLowerCase() === "promo" ||
		/promo/i.test(details.set?.name || "");
	const specialStampLabel = getSpecialStampLabel(variant);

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
				rarity={details.rarity || card.rarity}
				className={styles.cardVisual}
				placeholder={
					<span className={styles.cardImagePlaceholder}>✧</span>
				}
			/>
			<span className={styles.cardInfo}>
				<strong>{card.name}</strong>
				<span>#{card.localId}</span>
				<span className={styles.cardVariantLabel}>{variant.label}</span>
				{isPromo && (
					<span className={styles.specialIssueLabel}>Promo</span>
				)}
				{specialStampLabel && (
					<span
						className={styles.specialIssueLabel}
						title={variant.label}>
						{specialStampLabel}
					</span>
				)}
				{card.isCameo && (
					<span
						className={styles.cameoLabel}
						title={card.cameoNotes || `Cameo appearance of ${card.cameoPokemon}`}>
						Cameo · {card.cameoPokemon}
						{card.cameoNotes ? ` · ${card.cameoNotes}` : ""}
					</span>
				)}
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
