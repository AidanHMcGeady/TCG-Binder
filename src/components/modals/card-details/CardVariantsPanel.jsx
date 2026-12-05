import React from "react";
import VariantArtwork from "../../cards/VariantArtwork";
import styles from "../CardDetailsModal.module.css";
import { formatPrice } from "./cardDetailsUtils";

export default function CardVariantsPanel({
	card,
	variantOptions,
	collectionCardIds,
	detailsStatus,
	detailsError,
	onViewExplore,
	onAddCard,
}) {
	return (
		<section className={styles.variantList}>
			<div className={styles.sectionHeading}>
				<div>
					<span>OTHER VERSIONS</span>
					<p>Each print is a separate collection card.</p>
				</div>
			</div>
			{detailsStatus === "loading" && (
				<p className={styles.unavailable}>Loading print variants…</p>
			)}
			{detailsError && (
				<p className={styles.unavailable} role="alert">
					{detailsError}
				</p>
			)}
			{!card.tcgdexId && (
				<div className={styles.noVariants}>
					<p>This card isn’t linked to a TCGdex print record.</p>
					<button onClick={onViewExplore}>Browse TCGdex Explore</button>
				</div>
			)}
			{card.tcgdexId &&
				detailsStatus === "ready" &&
				(variantOptions.length > 0 ? (
					variantOptions
						.filter(({ card: printCard }) => printCard.id !== card.id)
						.map(({ variant, card: printCard }) => {
							const isAdded = collectionCardIds.includes(printCard.id);
							return (
								<div className={styles.variantRow} key={printCard.id}>
									<VariantArtwork
										src={printCard.image}
										variant={printCard.variant}
										rarity={printCard.rarity}
										className={styles.variantThumbnail}
									/>
									<div>
										<strong>{variant.label}</strong>
										<span>
											{printCard.price == null
												? "Price unavailable"
												: formatPrice(
														printCard.price,
														printCard.priceCurrency || "USD",
													)}
										</span>
									</div>
									<button
										disabled={isAdded}
										onClick={() => onAddCard(printCard)}>
										{isAdded ? "In collection" : "＋ Add"}
									</button>
								</div>
							);
						})
				) : (
					<p className={styles.unavailable}>
						No additional print variants are listed.
					</p>
				))}
		</section>
	);
}
