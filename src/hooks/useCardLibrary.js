import { useMemo, useState } from "react";
import { starterCards } from "../data/starterCards";

function prependNewCards(existingCards, cardsToAdd) {
	const seenIds = new Set(existingCards.map((card) => card.id));
	const newCards = cardsToAdd.filter((card) => {
		if (seenIds.has(card.id)) return false;
		seenIds.add(card.id);
		return true;
	});

	return [...newCards, ...existingCards];
}

export default function useCardLibrary() {
	// Library data stays in React state for this session; it is not persisted.
	const [cards, setCards] = useState(starterCards);
	const [watchlist, setWatchlist] = useState([]);
	const [binders, setBinders] = useState(() => [
		{
			id: "main",
			name: "Main Binder",
			cardIds: starterCards.map((card) => card.id),
		},
	]);
	const [activeBinderId, setActiveBinderId] = useState("main");

	const activeBinder = binders.find((binder) => binder.id === activeBinderId);
	const binderCards = useMemo(() => {
		const binderCardIds = new Set(activeBinder?.cardIds || []);
		return cards.filter((card) => binderCardIds.has(card.id));
	}, [activeBinder, cards]);

	const addCards = (target, cardsToAdd) => {
		if (target === "collection") {
			setCards((current) => prependNewCards(current, cardsToAdd));
			const cardIds = cardsToAdd.map((card) => card.id);
			setBinders((current) =>
				current.map((binder, index) =>
					index === 0
						? {
								...binder,
								cardIds: [...new Set([...binder.cardIds, ...cardIds])],
							}
						: binder,
				),
			);
			return;
		}

		setWatchlist((current) => prependNewCards(current, cardsToAdd));
	};

	const addToCollection = (card, binderIds) => {
		const targetBinderIds =
			binderIds?.length > 0 ? binderIds : [binders[0]?.id].filter(Boolean);

		setCards((current) =>
			current.some((existing) => existing.id === card.id)
				? current
				: [card, ...current],
		);
		setBinders((current) =>
			current.map((binder) =>
				targetBinderIds.includes(binder.id)
					? {
							...binder,
							cardIds: [...new Set([...binder.cardIds, card.id])],
						}
					: binder,
			),
		);
	};

	const addToWatchlist = (card) => {
		setWatchlist((current) => [card, ...current]);
	};

	const removeFromCollection = (cardId) => {
		setCards((current) => current.filter((card) => card.id !== cardId));
		setBinders((current) =>
			current.map((binder) => ({
				...binder,
				cardIds: binder.cardIds.filter((id) => id !== cardId),
			})),
		);
	};

	const removeFromWatchlist = (cardId) => {
		setWatchlist((current) => current.filter((card) => card.id !== cardId));
	};

	const assignCardToBinders = (cardId, binderIds) => {
		const selectedBinderIds = new Set(binderIds);
		setBinders((current) =>
			current.map((binder) => {
				const cardIds = new Set(binder.cardIds.filter((id) => id !== cardId));
				if (selectedBinderIds.has(binder.id)) cardIds.add(cardId);
				return { ...binder, cardIds: [...cardIds] };
			}),
		);
	};

	const createBinder = (name) => {
		const binder = {
			id: `binder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
			name,
			cardIds: [],
		};
		setBinders((current) => [...current, binder]);
		return binder;
	};

	return {
		activeBinderId,
		addCards,
		addToCollection,
		addToWatchlist,
		assignCardToBinders,
		binderCards,
		binders,
		cards,
		createBinder,
		removeFromCollection,
		removeFromWatchlist,
		setActiveBinderId,
		watchlist,
	};
}
