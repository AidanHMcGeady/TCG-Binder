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
					collator.compare(first.set || "", second.set || "") ||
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
