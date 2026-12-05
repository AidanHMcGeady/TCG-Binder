export function getTCGplayerPrices(pricing) {
	return Object.entries(pricing?.tcgplayer || {})
		.filter(([, value]) => value && typeof value === "object")
		.map(([type, value]) => ({ type, ...value }));
}

export function formatPrice(value, currency) {
	if (value == null || !Number.isFinite(Number(value))) return "—";
	return new Intl.NumberFormat(undefined, {
		style: "currency",
		currency,
		maximumFractionDigits: 2,
	}).format(Number(value));
}

export function formatUpdated(value) {
	if (!value) return "";
	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? ""
		: `Updated ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date)}`;
}
