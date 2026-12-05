import React from "react";
import styles from "../CardDetailsModal.module.css";
import {
	formatPrice,
	formatUpdated,
	getTCGplayerPrices,
} from "./cardDetailsUtils";

export default function CardPricePanel({ card, pricing }) {
	const tcgplayerPrices = getTCGplayerPrices(pricing);
	const cardmarket = pricing?.cardmarket;
	const cardmarketCurrency = cardmarket?.unit || "EUR";
	const cardmarketHistory = [
		{ label: "1 day average", value: cardmarket?.avg1 },
		{ label: "7 day average", value: cardmarket?.avg7 },
		{ label: "30 day average", value: cardmarket?.avg30 },
	].filter((point) => point.value != null && Number.isFinite(Number(point.value)));
	const maxHistoryPrice = Math.max(
		1,
		...cardmarketHistory.map((point) => Number(point.value)),
	);
	const cardmarketPrice = cardmarket?.trend ?? cardmarket?.avg;

	return (
		<div className={styles.pricePanel}>
			<div className={styles.priceProviders}>
				<section className={styles.providerCard}>
					<div className={styles.providerHeading}>
						<span>TCGPLAYER</span>
						<span>USD</span>
					</div>
					{tcgplayerPrices.length > 0 ? (
						tcgplayerPrices.map((price) => (
							<div className={styles.providerPrice} key={price.type}>
								<strong>
									{formatPrice(price.marketPrice ?? price.midPrice, "USD")}
								</strong>
								<span>{price.type.replace(/([A-Z])/g, " $1")} market</span>
								<div>
									<span>Low {formatPrice(price.lowPrice, "USD")}</span>
									<span>High {formatPrice(price.highPrice, "USD")}</span>
								</div>
							</div>
						))
					) : (
						<p className={styles.unavailable}>
							No TCGplayer price for this print.
						</p>
					)}
					{formatUpdated(pricing?.tcgplayer?.updated) && (
						<small>{formatUpdated(pricing.tcgplayer.updated)}</small>
					)}
				</section>

				<section className={styles.providerCard}>
					<div className={styles.providerHeading}>
						<span>CARDMARKET</span>
						<span>{cardmarketCurrency}</span>
					</div>
					{cardmarket ? (
						<>
							<div className={styles.providerPrice}>
								<strong>
									{formatPrice(cardmarketPrice, cardmarketCurrency)}
								</strong>
								<span>Trend price</span>
								<div>
									<span>
										Average {formatPrice(cardmarket.avg, cardmarketCurrency)}
									</span>
									<span>
										Low {formatPrice(cardmarket.low, cardmarketCurrency)}
									</span>
								</div>
							</div>
							{formatUpdated(cardmarket.updated) && (
								<small>{formatUpdated(cardmarket.updated)}</small>
							)}
						</>
					) : (
						<p className={styles.unavailable}>
							No Cardmarket price for this print.
						</p>
					)}
				</section>
				{!tcgplayerPrices.length && !cardmarket && card.price != null && (
					<section className={styles.providerCard}>
						<div className={styles.providerHeading}>
							<span>COLLECTION ESTIMATE</span>
							<span>{card.priceCurrency || "USD"}</span>
						</div>
						<div className={styles.providerPrice}>
							<strong>
								{formatPrice(card.price, card.priceCurrency || "USD")}
							</strong>
							<span>Saved estimate</span>
						</div>
					</section>
				)}
			</div>

			<section className={styles.history}>
				<div className={styles.sectionHeading}>
					<div>
						<span>PRICE HISTORY</span>
						<p>Cardmarket rolling averages</p>
					</div>
					<span>{cardmarketCurrency}</span>
				</div>
				{cardmarketHistory.length > 0 ? (
					<div className={styles.historyChart}>
						{cardmarketHistory.map((point) => (
							<div className={styles.historyRow} key={point.label}>
								<span>{point.label}</span>
								<div className={styles.historyTrack}>
									<span
										style={{
											width: `${Math.max(4, (Number(point.value) / maxHistoryPrice) * 100)}%`,
										}}
									/>
								</div>
								<strong>
									{formatPrice(point.value, cardmarketCurrency)}
								</strong>
							</div>
						))}
					</div>
				) : (
					<p className={styles.unavailable}>
						TCGdex doesn’t provide historical averages for this print.
					</p>
				)}
				<p className={styles.historyNote}>
					TCGdex provides rolling averages, not a daily price series.
				</p>
			</section>
			{!tcgplayerPrices.length && !cardmarket && card.price == null && (
				<p className={styles.unavailable}>
					No market pricing is available for this card.
				</p>
			)}
		</div>
	);
}
