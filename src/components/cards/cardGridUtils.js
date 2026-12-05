const collator = new Intl.Collator(undefined, {
	numeric: true,
	sensitivity: "base",
});

export const sortOptions = [
	{ value: "name-asc", label: "Name: A to Z" },
	{ value: "name-desc", label: "Name: Z to A" },
	{ value: "set-asc", label: "Set" },
	{ value: "number-asc", label: "Card number" },
	{ value: "rarity-asc", label: "Rarity" },
	{ value: "price-asc", label: "Price: low to high" },
	{ value: "price-desc", label: "Price: high to low" },
];

export const exploreSortOptions = sortOptions.filter(
	(option) =>
		!option.value.startsWith("price") && option.value !== "set-asc",
);

export const binderSortOptions = [
	{
		value: "set-number-rarity",
		label: "Expansion, then card number, then rarity",
	},
	{
		value: "number-rarity-set",
		label: "Card number, then rarity, then expansion",
	},
	{
		value: "rarity-number-set",
		label: "Rarity, then card number, then expansion",
	},
	{
		value: "name-number-rarity-set",
		label: "Name, then card number, rarity, and expansion",
	},
];

function compareByExpansionRelease(first, second) {
	const firstOrder = first.setReleaseOrder;
	const secondOrder = second.setReleaseOrder;
	const firstHasOrder = Number.isFinite(firstOrder);
	const secondHasOrder = Number.isFinite(secondOrder);

	if (firstHasOrder && secondHasOrder && firstOrder !== secondOrder) {
		return firstOrder - secondOrder;
	}
	if (firstHasOrder !== secondHasOrder) return firstHasOrder ? -1 : 1;
	return collator.compare(first.set || first.setName || "", second.set || second.setName || "");
}

export function sortBinderItems(items, sortBy) {
	const getCard = (item) => item.card || item.target;
	const compareByName = (first, second) =>
		collator.compare(getCard(first).name || "", getCard(second).name || "");
	const compareByCardNumber = (first, second) =>
		collator.compare(
			getCard(first).number ?? getCard(first).localId ?? "",
			getCard(second).number ?? getCard(second).localId ?? "",
		);
	const compareByRarity = (first, second) =>
		collator.compare(getCard(first).rarity || "", getCard(second).rarity || "");
	const compareBySet = (first, second) =>
		compareByExpansionRelease(getCard(first), getCard(second));

	const comparators = {
		"rarity-number-set": [
			compareByRarity,
			compareByCardNumber,
			compareBySet,
			compareByName,
		],
		"set-number-rarity": [
			compareBySet,
			compareByCardNumber,
			compareByRarity,
			compareByName,
		],
		"name-number-rarity-set": [
			compareByName,
			compareByCardNumber,
			compareByRarity,
			compareBySet,
		],
	};
	const sortComparators =
		comparators[sortBy] || [
			compareByCardNumber,
			compareByRarity,
			compareBySet,
			compareByName,
		];

	return [...items].sort((first, second) => {
		for (const compare of sortComparators) {
			const result = compare(first, second);
			if (result) return result;
		}
		return 0;
	});
}

export function sortCards(cards, sortBy) {
	const sortedCards = [...cards];
	const compareByName = (first, second) =>
		collator.compare(first.name || "", second.name || "");
	const compareByCardNumber = (first, second) =>
		collator.compare(
			first.number ?? first.localId ?? "",
			second.number ?? second.localId ?? "",
		);
	const compareByPrice = (first, second, descending = false) => {
		if (first.price == null) {
			return second.price == null ? compareByName(first, second) : 1;
		}
		if (second.price == null) return -1;

		const currencyOrder = collator.compare(
			first.priceCurrency || "USD",
			second.priceCurrency || "USD",
		);
		if (currencyOrder) return currencyOrder;

		const priceOrder = Number(first.price) - Number(second.price);
		return (
			(descending ? -priceOrder : priceOrder) || compareByName(first, second)
		);
	};

	sortedCards.sort((first, second) => {
		switch (sortBy) {
			case "name-desc":
				return compareByName(second, first);
			case "set-asc":
				return (
					compareByExpansionRelease(first, second) ||
					compareByCardNumber(first, second) ||
					compareByName(first, second)
				);
			case "number-asc":
				return compareByCardNumber(first, second) || compareByName(first, second);
			case "rarity-asc":
				return (
					collator.compare(first.rarity || "", second.rarity || "") ||
					compareByName(first, second)
				);
			case "price-asc":
			case "price-desc":
				return compareByPrice(first, second, sortBy === "price-desc");
			default:
				return compareByName(first, second);
		}
	});

	return sortedCards;
}
