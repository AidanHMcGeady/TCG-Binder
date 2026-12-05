import React, { useEffect, useMemo, useState } from "react";
import {
	createTCGdexCard,
	getTCGdexCardDetails,
	getTCGdexVariantOptions,
} from "../../services/tcgdex";
import artStyles from "../cards/CardArt.module.css";
import VariantArtwork from "../cards/VariantArtwork";
import modalStyles from "./Modal.module.css";
import styles from "./CardDetailsModal.module.css";
import ui from "../../styles/ui.module.css";

const tabs = [
	{ id: "price", label: "Price & history" },
	{ id: "details", label: "Card details" },
	{ id: "variants", label: "Variants" },
	{ id: "binders", label: "Binders" },
];

function getTCGplayerPrices(pricing) {
	return Object.entries(pricing?.tcgplayer || {})
		.filter(([, value]) => value && typeof value === "object")
		.map(([type, value]) => ({ type, ...value }));
}

function formatPrice(value, currency) {
	if (value == null || !Number.isFinite(Number(value))) return "—";
	return new Intl.NumberFormat(undefined, {
		style: "currency",
		currency,
		maximumFractionDigits: 2,
	}).format(Number(value));
}

function formatUpdated(value) {
	if (!value) return "";
	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? ""
		: `Updated ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date)}`;
}

function getFoilType(variant) {
	const type = (variant?.type || "").toLowerCase();
	return type.includes("holo") || type.includes("reverse");
}

export default function CardDetailsModal({
	card,
	binders,
	assignedBinderIds,
	defaultBinderId,
	isInCollection,
	isInWatchlist,
	collectionCardIds,
	onAddToCollection,
	onAssignToBinders,
	onCreateBinder,
	onRemoveFromCollection,
	onRemoveFromWatchlist,
	onViewCollection,
	onViewExplore,
	onClose,
}) {
	const [activeTab, setActiveTab] = useState("price");
	const [cardDetails, setCardDetails] = useState(null);
	const [detailsStatus, setDetailsStatus] = useState("idle");
	const [detailsError, setDetailsError] = useState("");
	const [selectedBinderIds, setSelectedBinderIds] = useState([]);
	const [binderName, setBinderName] = useState("");
	const [actionMessage, setActionMessage] = useState("");
	const [tilt, setTilt] = useState({ x: 0, y: 0, shineX: 50, shineY: 50 });

	useEffect(() => {
		setActiveTab("price");
		setCardDetails(null);
		setDetailsError("");
		setActionMessage("");
		setTilt({ x: 0, y: 0, shineX: 50, shineY: 50 });

		if (!card.tcgdexId) {
			setDetailsStatus("idle");
			return undefined;
		}

		const controller = new AbortController();
		setDetailsStatus("loading");
		getTCGdexCardDetails(card.tcgdexId, card.language || "en", controller.signal)
			.then((details) => {
				if (controller.signal.aborted) return;
				setCardDetails(details);
				setDetailsStatus("ready");
			})
			.catch((requestError) => {
				if (controller.signal.aborted) return;
				setDetailsError(
					requestError instanceof Error
						? requestError.message
						: "Could not load card details from TCGdex.",
				);
				setDetailsStatus("error");
			});

		return () => controller.abort();
	}, [card.id, card.tcgdexId, card.language]);

	useEffect(() => {
		setSelectedBinderIds(
			assignedBinderIds.length > 0
				? assignedBinderIds
				: defaultBinderId
					? [defaultBinderId]
					: [],
		);
		setBinderName("");
	}, [card.id, assignedBinderIds.join(","), defaultBinderId]);

	const pricing = card.variant
		? card.pricing || null
		: card.pricing || cardDetails?.pricing || null;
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
	const variantOptions = useMemo(
		() =>
			cardDetails
				? getTCGdexVariantOptions(cardDetails).map((variant) => ({
						variant,
						card: createTCGdexCard(
							cardDetails,
							variant,
							card.language || "en",
						),
					}))
				: [],
		[cardDetails, card.language],
	);
	const isHolographic = getFoilType(card.variant);

	const updateTilt = (event) => {
		const bounds = event.currentTarget.getBoundingClientRect();
		const shineX = ((event.clientX - bounds.left) / bounds.width) * 100;
		const shineY = ((event.clientY - bounds.top) / bounds.height) * 100;
		setTilt({
			x: (0.5 - shineY / 100) * 12,
			y: (shineX / 100 - 0.5) * 14,
			shineX,
			shineY,
		});
	};

	const resetTilt = () => setTilt({ x: 0, y: 0, shineX: 50, shineY: 50 });

	const toggleBinder = (binderId) => {
		setSelectedBinderIds((current) =>
			current.includes(binderId)
				? current.filter((id) => id !== binderId)
				: [...current, binderId],
		);
		setActionMessage("");
	};

	const createAndSelectBinder = (event) => {
		event.preventDefault();
		const name = binderName.trim();
		if (!name) return;
		const binder = onCreateBinder(name);
		setSelectedBinderIds((current) => [...new Set([...current, binder.id])]);
		setBinderName("");
		setActionMessage(`Created ${binder.name}.`);
	};

	const saveBinderAssignments = () => {
		onAssignToBinders(card.id, selectedBinderIds);
		setActionMessage("Binder assignments saved.");
	};

	const addCard = (cardToAdd) => {
		onAddToCollection(cardToAdd, selectedBinderIds);
		setActionMessage(`${cardToAdd.name} added to your collection.`);
	};

	const cardmarketPrice = cardmarket?.trend ?? cardmarket?.avg;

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
				<div className={styles.detailLayout}>
					<div className={styles.previewColumn}>
						<div
							className={styles.cardStage}
							role="img"
							aria-label={`${card.name} card preview`}
							onPointerMove={updateTilt}
							onPointerLeave={resetTilt}
							style={{
								"--shine-x": `${tilt.shineX}%`,
								"--shine-y": `${tilt.shineY}%`,
							}}>
							<div
								className={styles.cardFace}
								style={{
									transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
								}}>
								{card.image ? (
									<VariantArtwork
										src={card.image}
										variant={card.variant}
										resolution="high"
										className={artStyles.imageArtwork}
									/>
								) : (
									<div
										className={`${artStyles.detail} ${artStyles[card.color] || ""}`}>
										<span className={artStyles.frame} />
										<span className={artStyles.symbol}>{card.symbol}</span>
										<span className={artStyles.caption}>{card.kind}</span>
									</div>
								)}
								{isHolographic && <span className={styles.movingFoil} />}
							</div>
						</div>
						<div className={styles.previewCaption}>
							<span>{card.set}</span>
							{card.variant?.label && <span>{card.variant.label}</span>}
						</div>
						<div className={styles.quickActions}>
							{isInCollection ? (
								<button
									className={styles.removeAction}
									onClick={() => {
										onRemoveFromCollection(card.id);
										setActionMessage("Removed from your collection.");
									}}>
									Remove from collection
								</button>
							) : (
								<button
									className={styles.primaryAction}
									onClick={() => addCard(card)}>
									＋ Add to Collection
								</button>
							)}
							<button
								className={styles.secondaryAction}
								onClick={onViewCollection}>
								View in Collection →
							</button>
							{isInWatchlist && (
								<button
									className={styles.removeAction}
									onClick={() => {
										onRemoveFromWatchlist(card.id);
										setActionMessage("Removed from your watchlist.");
									}}>
									Remove from watchlist
								</button>
							)}
							<span className={styles.priceSourceNote}>
								{isHolographic
									? "Move the card to reveal its holo sheen"
									: "Move the card to tilt the artwork"}
							</span>
						</div>
					</div>

					<div className={styles.infoColumn}>
						<div className={ui.eyebrow}>
							<span className={ui.eyebrowLine} />
							{card.rarity.toUpperCase()} · {card.number}
						</div>
						<h2 id="detail-title">
							{card.name}
							<span>.</span>
						</h2>
						<p className={ui.modalCopy}>
							{card.set}
							{card.variant?.label ? ` · ${card.variant.label}` : ""}
						</p>

						<div className={styles.tabs} role="tablist" aria-label="Card information">
							{tabs.map((tab) => (
								<button
									key={tab.id}
									role="tab"
									aria-selected={activeTab === tab.id}
									aria-controls={`card-panel-${tab.id}`}
									id={`card-tab-${tab.id}`}
									onClick={() => setActiveTab(tab.id)}>
									{tab.label}
								</button>
							))}
						</div>

						<div
							className={styles.tabPanel}
							role="tabpanel"
							id={`card-panel-${activeTab}`}
							aria-labelledby={`card-tab-${activeTab}`}>
							{activeTab === "price" && (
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
															{formatPrice(
																price.marketPrice ?? price.midPrice,
																"USD",
															)}
														</strong>
														<span>
															{price.type.replace(/([A-Z])/g, " $1")} market
														</span>
														<div>
															<span>
																Low {formatPrice(price.lowPrice, "USD")}
															</span>
															<span>
																High {formatPrice(price.highPrice, "USD")}
															</span>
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
										{!tcgplayerPrices.length &&
											!cardmarket &&
											card.price != null && (
												<section className={styles.providerCard}>
													<div className={styles.providerHeading}>
														<span>COLLECTION ESTIMATE</span>
														<span>{card.priceCurrency || "USD"}</span>
													</div>
													<div className={styles.providerPrice}>
														<strong>
															{formatPrice(
																card.price,
																card.priceCurrency || "USD",
															)}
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
									{!tcgplayerPrices.length &&
										!cardmarket &&
										card.price == null && (
										<p className={styles.unavailable}>
											No market pricing is available for this card.
										</p>
										)}
								</div>
							)}

							{activeTab === "details" && (
								<div className={styles.detailsPanel}>
									{detailsStatus === "loading" && (
										<p className={styles.unavailable}>Loading TCGdex details…</p>
									)}
									{detailsError && (
										<p className={styles.unavailable} role="alert">
											{detailsError}
										</p>
									)}
									<dl className={styles.detailFacts}>
										<div><dt>Set</dt><dd>{card.set}</dd></div>
										<div><dt>Card number</dt><dd>{card.number}</dd></div>
										<div><dt>Rarity</dt><dd>{card.rarity}</dd></div>
										{cardDetails?.hp && (
											<div><dt>HP</dt><dd>{cardDetails.hp}</dd></div>
										)}
										{cardDetails?.types?.length > 0 && (
											<div><dt>Type</dt><dd>{cardDetails.types.join(", ")}</dd></div>
										)}
										{cardDetails?.stage && (
											<div><dt>Stage</dt><dd>{cardDetails.stage}</dd></div>
										)}
										{cardDetails?.illustrator && (
											<div><dt>Illustrator</dt><dd>{cardDetails.illustrator}</dd></div>
										)}
										{cardDetails?.retreat != null && (
											<div>
												<dt>Retreat cost</dt>
												<dd>{cardDetails.retreat}</dd>
											</div>
										)}
										{cardDetails?.weaknesses?.length > 0 && (
											<div>
												<dt>Weaknesses</dt>
												<dd>
													{cardDetails.weaknesses
														.map(({ type, value }) => `${type} ${value || ""}`.trim())
														.join(", ")}
												</dd>
											</div>
										)}
										{cardDetails?.resistances?.length > 0 && (
											<div>
												<dt>Resistances</dt>
												<dd>
													{cardDetails.resistances
														.map(({ type, value }) => `${type} ${value || ""}`.trim())
														.join(", ")}
												</dd>
											</div>
										)}
									</dl>
									{cardDetails?.description && (
										<p className={styles.description}>{cardDetails.description}</p>
									)}
									{cardDetails?.attacks?.length > 0 && (
										<section className={styles.attackList}>
											<h3>Attacks</h3>
											{cardDetails.attacks.map((attack, index) => (
												<div key={`${attack.name}-${index}`}>
													<strong>{attack.name}</strong>
													<span>{attack.damage || "—"}</span>
													{attack.effect && <p>{attack.effect}</p>}
												</div>
											))}
										</section>
									)}
									{cardDetails?.abilities?.length > 0 && (
										<section className={styles.attackList}>
											<h3>Abilities</h3>
											{cardDetails.abilities.map((ability, index) => (
												<div key={`${ability.name}-${index}`}>
													<strong>{ability.name}</strong>
													<span>{ability.type}</span>
													{ability.effect && <p>{ability.effect}</p>}
												</div>
											))}
										</section>
									)}
								</div>
							)}

							{activeTab === "variants" && (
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
																onClick={() => addCard(printCard)}>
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
							)}

							{activeTab === "binders" && (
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
											{binders.map((binder) => (
												<label key={binder.id}>
													<input
														type="checkbox"
														checked={selectedBinderIds.includes(binder.id)}
														onChange={() => toggleBinder(binder.id)}
													/>
													<span>{binder.name}</span>
													<small>
														{binder.cardIds.length}{" "}
														{binder.cardIds.length === 1 ? "card" : "cards"}
													</small>
												</label>
											))}
										</div>
										<form
											className={styles.createBinder}
											onSubmit={createAndSelectBinder}>
											<input
												value={binderName}
												onChange={(event) => setBinderName(event.target.value)}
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
												onClick={saveBinderAssignments}>
												Save binder assignments
											</button>
										) : (
											<p className={styles.historyNote}>
												Add this card to apply the selected binders.
											</p>
										)}
									</section>
								</div>
							)}
						</div>

						{actionMessage && (
							<p className={styles.actionMessage} role="status">
								{actionMessage}
							</p>
						)}
					</div>
				</div>
			</section>
		</div>
	);
}
