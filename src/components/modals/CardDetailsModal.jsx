import React, { useEffect, useMemo, useState } from "react";
import {
	createTCGdexCard,
	getTCGdexCardDetails,
	getTCGdexVariantOptions,
} from "../../services/tcgdex";
import artStyles from "../cards/CardArt.module.css";
import VariantArtwork from "../cards/VariantArtwork";
import BinderAssignmentsPanel from "./card-details/BinderAssignmentsPanel";
import CardFactsPanel from "./card-details/CardFactsPanel";
import CardPricePanel from "./card-details/CardPricePanel";
import CardVariantsPanel from "./card-details/CardVariantsPanel";
import modalStyles from "./Modal.module.css";
import styles from "./CardDetailsModal.module.css";
import ui from "../../styles/ui.module.css";

const tabs = [
	{ id: "price", label: "Price & history" },
	{ id: "details", label: "Card details" },
	{ id: "variants", label: "Variants" },
	{ id: "binders", label: "Binders" },
];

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
	collectionCards,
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
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";

		return () => {
			document.body.style.overflow = previousOverflow;
		};
	}, []);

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

	const pricing =
		card.pricing || (card.variant ? null : cardDetails?.pricing || null);
	const variantOptions = useMemo(
		() =>
			cardDetails
				? getTCGdexVariantOptions(cardDetails).map((variant) => ({
						variant,
						card: createTCGdexCard(
							cardDetails,
							variant,
							card.language || "en",
							card.setReleaseOrder,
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
										rarity={card.rarity}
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
								<CardPricePanel card={card} pricing={pricing} />
							)}

							{activeTab === "details" && (
								<CardFactsPanel
									card={card}
									cardDetails={cardDetails}
									detailsStatus={detailsStatus}
									detailsError={detailsError}
								/>
							)}

							{activeTab === "variants" && (
								<CardVariantsPanel
									card={card}
									variantOptions={variantOptions}
									collectionCardIds={collectionCardIds}
									detailsStatus={detailsStatus}
									detailsError={detailsError}
									onViewExplore={onViewExplore}
									onAddCard={addCard}
								/>
							)}

							{activeTab === "binders" && (
								<BinderAssignmentsPanel
									binders={binders}
									collectionCards={collectionCards}
									isInCollection={isInCollection}
									selectedBinderIds={selectedBinderIds}
									onToggleBinder={toggleBinder}
									binderName={binderName}
									onBinderNameChange={setBinderName}
									onCreateBinder={createAndSelectBinder}
									onSaveAssignments={saveBinderAssignments}
								/>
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
