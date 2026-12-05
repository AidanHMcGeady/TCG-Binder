import React, { useEffect, useMemo, useState } from "react";
import Card from "../cards/Card";
import { binderSortOptions, sortBinderItems } from "../cards/cardGridUtils";
import CreateBinderModal from "./CreateBinderModal";
import { matchesBinderTarget } from "../../services/binderTargets";
import styles from "./BinderPage.module.css";
import ui from "../../styles/ui.module.css";

const cardsPerPage = 9;

function GoalPocket({ target, onSelectCard }) {
	const [imageFailed, setImageFailed] = useState(false);
	const description =
		target.type === "pokemon"
			? "Any Pokémon card"
			: [
					target.variantLabel,
					target.isCameo ? `Cameo of ${target.cameoPokemon}` : "",
					target.isPrizeEvent ? "Promo / event" : "",
					target.setName,
					target.number ? `#${target.number}` : "",
				]
					.filter(Boolean)
					.join(" · ");

	return (
		<button
			type="button"
			className={styles.goalPocket}
			onClick={() => onSelectCard(target.candidateCard)}
			disabled={!target.candidateCard}
			aria-label={`${target.name}${
				target.variantLabel ? `, ${target.variantLabel}` : ""
			}, not collected. Open card details`}>
			<div className={styles.goalArtwork} aria-hidden="true">
				{target.image && !imageFailed ? (
					<img
						src={target.image}
						alt=""
						loading="lazy"
						onError={() => setImageFailed(true)}
					/>
				) : (
					<span>✧</span>
				)}
				<small>WANTED</small>
			</div>
			<div className={styles.goalInfo}>
				<strong>{target.name}</strong>
				<span>{description}</span>
			</div>
			<span className={styles.goalStatus}>Not collected</span>
		</button>
	);
}

export default function BinderPage({
	cards,
	collectionCards,
	binders,
	activeBinder,
	activeBinderId,
	onBinderChange,
	onCreateBinder,
	onAddCard,
	onSelectCard,
}) {
	const [page, setPage] = useState(0);
	const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
	const [sortBy, setSortBy] = useState("number-rarity-set");
	const isAutomatic = activeBinder?.mode === "automatic";
	const goalItems = useMemo(
		() =>
			isAutomatic
				? activeBinder.targets.map((target) => ({
						key: target.id,
						type: "goal",
						target,
						card: collectionCards.find((candidate) =>
							matchesBinderTarget(candidate, target),
						),
					}))
				: [],
		[activeBinder, collectionCards, isAutomatic],
	);
	const goalCardIds = new Set(
		goalItems.filter((item) => item.card).map((item) => item.card.id),
	);
	const additionalCards = isAutomatic
		? cards.filter((card) => !goalCardIds.has(card.id))
		: cards;
	const binderItems = isAutomatic
		? [
				...goalItems,
				...additionalCards.map((card) => ({
					key: card.id,
					type: "card",
					card,
				})),
			]
		: cards.map((card) => ({ key: card.id, type: "card", card }));
	const collectedGoalCount = goalItems.filter((item) => item.card).length;
	const sortedBinderItems = sortBinderItems(binderItems, sortBy);
	const pageCount = Math.max(
		1,
		Math.ceil(sortedBinderItems.length / cardsPerPage),
	);
	const pageItems = sortedBinderItems.slice(
		page * cardsPerPage,
		(page + 1) * cardsPerPage,
	);

	useEffect(() => {
		if (page >= pageCount) setPage(pageCount - 1);
	}, [page, pageCount]);

	const createBinder = (name, configuration) => {
		onCreateBinder(name, configuration);
		setPage(0);
		setSortBy("number-rarity-set");
		setIsCreateModalOpen(false);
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
				<label>
					<span>SORT CARDS</span>
					<select
						aria-label="Sort binder cards"
						value={sortBy}
						onChange={(event) => {
							setSortBy(event.target.value);
							setPage(0);
						}}>
						{binderSortOptions.map((option) => (
							<option key={option.value} value={option.value}>
								{option.label}
							</option>
						))}
					</select>
				</label>
				<button
					type="button"
					className={styles.newBinderButton}
					onClick={() => setIsCreateModalOpen(true)}>
					＋ New binder
				</button>
			</div>

			<div className={styles.toolbar}>
				<div>
					<strong>
						{isAutomatic
							? `${collectedGoalCount} / ${goalItems.length} goals`
							: `${cards.length} ${cards.length === 1 ? "card" : "cards"}`}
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
					<span>{activeBinder?.name || "BINDER"}</span>
					<i>✳</i>
				</div>
				<div className={styles.pockets}>
					{Array.from({ length: cardsPerPage }, (_, index) => {
						const item = pageItems[index];
						if (!item) {
							return (
							<button
								className={styles.emptyPocket}
								key={`empty-${page}-${index}`}
								onClick={onAddCard}>
								<span>＋</span>
								<span>Empty pocket</span>
							</button>
						);
						}

						if (item.type === "goal" && !item.card) {
							return (
								<GoalPocket
									key={item.key}
									target={item.target}
									onSelectCard={onSelectCard}
								/>
							);
						}

						return (
							<div className={styles.pocket} key={item.key}>
								<Card card={item.card} onSelect={onSelectCard} />
							</div>
						);
					})}
				</div>
			</div>
			<p className={styles.note}>
				{isAutomatic
					? `${collectedGoalCount} of ${goalItems.length} goals collected. Greyed pockets match cards as they enter your collection.`
					: `Showing ${pageItems.length} of ${cards.length} ${
							cards.length === 1 ? "card" : "cards"
						} in your collection.`}
			</p>
			{isCreateModalOpen && (
				<CreateBinderModal
					onCreate={createBinder}
					onClose={() => setIsCreateModalOpen(false)}
				/>
			)}
		</section>
	);
}
