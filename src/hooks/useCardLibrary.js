import { useEffect, useMemo, useRef, useState } from "react";
import { starterCards } from "../data/starterCards";
import { isCardInBinder } from "../services/binderTargets";

const libraryStorageKey = "tcg-binder-library-v1";

function createDefaultLibrary() {
	return {
		cards: starterCards,
		watchlist: [],
		binders: [
			{
				id: "main",
				name: "Main Binder",
				mode: "manual",
				targetType: null,
				targets: [],
				cardIds: starterCards.map((card) => card.id),
			},
		],
	};
}

function isCardList(value) {
	return (
		Array.isArray(value) &&
		value.every(
			(card) =>
				card &&
				typeof card === "object" &&
				(typeof card.id === "string" ||
					(typeof card.id === "number" && Number.isFinite(card.id))) &&
				String(card.id).length > 0 &&
				typeof card.name === "string",
		)
	);
}

function isBinderList(value) {
	return (
		Array.isArray(value) &&
		value.length > 0 &&
		value.every(
			(binder) =>
				binder &&
				typeof binder === "object" &&
				typeof binder.id === "string" &&
				typeof binder.name === "string" &&
				Array.isArray(binder.targets) &&
				binder.targets.every(
					(target) => target && typeof target === "object",
				) &&
				Array.isArray(binder.cardIds) &&
				binder.cardIds.every(
					(id) =>
						typeof id === "string" ||
						(typeof id === "number" && Number.isFinite(id)),
				),
		)
	);
}

function loadLibrary() {
	const defaults = createDefaultLibrary();
	if (typeof window === "undefined") {
		return { ...defaults, storageError: "" };
	}

	try {
		const savedLibrary = window.localStorage.getItem(libraryStorageKey);
		if (!savedLibrary) return { ...defaults, storageError: "" };

		const parsedLibrary = JSON.parse(savedLibrary);
		if (
			!isCardList(parsedLibrary.cards) ||
			!isCardList(parsedLibrary.watchlist) ||
			!isBinderList(parsedLibrary.binders)
		) {
			throw new Error("Saved library data has an unexpected format.");
		}

		return { ...parsedLibrary, storageError: "" };
	} catch (error) {
		const detail = error instanceof Error ? ` ${error.message}` : "";
		return {
			...defaults,
			storageError: `Could not load your saved library.${detail}`,
		};
	}
}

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
	const [initialLibrary] = useState(loadLibrary);
	const [cards, setCards] = useState(initialLibrary.cards);
	const [watchlist, setWatchlist] = useState(initialLibrary.watchlist);
	const [binders, setBinders] = useState(initialLibrary.binders);
	const [storageError, setStorageError] = useState(initialLibrary.storageError);
	const unreadLibrary = useRef(
		initialLibrary.storageError
			? {
					cards: initialLibrary.cards,
					watchlist: initialLibrary.watchlist,
					binders: initialLibrary.binders,
				}
			: null,
	);
	const [activeBinderId, setActiveBinderId] = useState(
		initialLibrary.binders[0]?.id || "main",
	);

	useEffect(() => {
		if (
			unreadLibrary.current &&
			cards === unreadLibrary.current.cards &&
			watchlist === unreadLibrary.current.watchlist &&
			binders === unreadLibrary.current.binders
		) {
			return;
		}
		unreadLibrary.current = null;

		try {
			window.localStorage.setItem(
				libraryStorageKey,
				JSON.stringify({ cards, watchlist, binders }),
			);
			setStorageError("");
		} catch (error) {
			const detail = error instanceof Error ? ` ${error.message}` : "";
			setStorageError(`Could not save your library on this device.${detail}`);
		}
	}, [binders, cards, watchlist]);

	const activeBinder = binders.find((binder) => binder.id === activeBinderId);
	const binderCards = useMemo(() => {
		if (!activeBinder) return [];
		return cards.filter((card) => isCardInBinder(activeBinder, card));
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

	const createBinder = (name, configuration = {}) => {
		const mode =
			configuration.mode === "automatic" ? "automatic" : "manual";
		const binder = {
			id: `binder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
			name,
			mode,
			targetType: mode === "automatic" ? configuration.targetType : null,
			targets:
				mode === "automatic" && Array.isArray(configuration.targets)
					? configuration.targets
					: [],
			cardIds: [],
		};
		setBinders((current) => [...current, binder]);
		return binder;
	};

	return {
		activeBinder,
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
		storageError,
		watchlist,
	};
}
