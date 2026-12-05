const TCGDEX_API = "https://api.tcgdex.net/v2";
const releaseOrdersByLanguage = new Map();

async function requestTCGdex(path, language, signal) {
	const response = await fetch(`${TCGDEX_API}/${language}/${path}`, { signal });
	if (!response.ok)
		throw new Error(`TCGdex request failed (${response.status}).`);
	return response.json();
}

export async function fetchTCGdexSets(language, signal) {
	const [sets, pocketSeries] = await Promise.all([
		requestTCGdex("sets", language, signal),
		requestTCGdex("series/tcgp", language, signal),
	]);
	if (!Array.isArray(sets) || !Array.isArray(pocketSeries.sets))
		throw new Error("TCGdex returned an unexpected set list.");

	// The general set endpoint also includes Pocket, so keep the two catalogs distinct.
	const pocketSetIds = new Set(pocketSeries.sets.map((set) => set.id));
	// TCGdex returns the remaining sets from oldest to newest.
	const orderedSets = sets
		.filter((set) => !pocketSetIds.has(set.id))
		.map((set, releaseOrder) => ({ ...set, releaseOrder }));
	releaseOrdersByLanguage.set(
		language,
		new Map(orderedSets.map((set) => [set.id, set.releaseOrder])),
	);
	return orderedSets;
}

export async function fetchTCGdexSetCards(setId, language, signal) {
	const set = await requestTCGdex(
		`sets/${encodeURIComponent(setId)}`,
		language,
		signal,
	);
	if (!Array.isArray(set.cards))
		throw new Error("TCGdex returned an unexpected card list.");
	return set;
}

export async function searchTCGdexCards(query, signal, language = "en") {
	const params = new URLSearchParams({
		name: query,
		"pagination:page": "1",
		"pagination:itemsPerPage": "12",
	});
	const results = await requestTCGdex(`cards?${params}`, language, signal);
	if (!Array.isArray(results))
		throw new Error("TCGdex returned an unexpected response.");
	return results;
}

export async function searchTCGdexCatalogCards(query, language, signal) {
	const itemsPerPage = 100;
	const results = [];
	let page = 1;

	while (true) {
		const params = new URLSearchParams({
			name: query,
			"pagination:page": String(page),
			"pagination:itemsPerPage": String(itemsPerPage),
		});
		const pageResults = await requestTCGdex(
			`cards?${params}`,
			language,
			signal,
		);
		if (!Array.isArray(pageResults))
			throw new Error("TCGdex returned an unexpected response.");

		results.push(...pageResults);
		if (pageResults.length < itemsPerPage) return results;
		page += 1;
	}
}

export async function getTCGdexCard(id, language = "en") {
	const details = await getTCGdexCardDetails(id, language);
	let releaseOrders = releaseOrdersByLanguage.get(language);
	if (!releaseOrders) {
		await fetchTCGdexSets(language);
		releaseOrders = releaseOrdersByLanguage.get(language);
	}
	return createTCGdexCard(
		details,
		undefined,
		language,
		releaseOrders?.get(details.set?.id),
	);
}

export async function getTCGdexCardDetails(id, language = "en", signal) {
	const details = await requestTCGdex(
		`cards/${encodeURIComponent(id)}`,
		language,
		signal,
	);
	if (!details.id || !details.name)
		throw new Error("TCGdex returned incomplete card details.");
	return details;
}

export function getTCGdexVariantOptions(details) {
	const detailedVariants = Array.isArray(details.variants_detailed)
		? details.variants_detailed
		: [];
	if (detailedVariants.length > 0) {
		const variantKeys = new Set();
		return detailedVariants.map((variant, index) => {
			const stamp = Array.isArray(variant.stamp)
				? variant.stamp
				: variant.stamp
					? [variant.stamp]
					: [];
			const typeLabels = {
				normal: "Normal",
				holo: "Holo",
				reverse: "Rev holo",
				"reverse-holo": "Rev holo",
				"reverse holo": "Rev holo",
			};
			const labelParts = [
				typeLabels[variant.type] || formatVariantLabel(variant.type),
				variant.subtype && formatVariantLabel(variant.subtype),
				...stamp.map(formatVariantLabel),
				variant.size && variant.size !== "standard"
					? formatVariantLabel(variant.size)
					: "",
			].filter(Boolean);
			const baseKey =
				variant.variantId && variant.variantId !== "generated"
					? variant.variantId
					: `${variant.type || "variant"}-${variant.subtype || "standard"}-${stamp.join("-") || "none"}-${variant.size || "standard"}-${index}`;
			let key = baseKey;
			let suffix = 1;
			while (variantKeys.has(key)) {
				key = `${baseKey}-${suffix}`;
				suffix += 1;
			}
			variantKeys.add(key);

			return {
				...variant,
				key,
				label: labelParts.join(" · ") || "Standard",
			};
		});
	}

	const availableVariants = Object.entries(details.variants || {})
		.filter(([, available]) => available)
		.map(([type]) => ({
			type,
			key: type,
			label:
				({
					normal: "Normal",
					holo: "Holo",
					reverse: "Rev holo",
					"reverse-holo": "Rev holo",
					"reverse holo": "Rev holo",
				})[type] || formatVariantLabel(type),
		}));

	return availableVariants.length > 0
		? availableVariants
		: [{ key: "standard", type: "normal", label: "Standard" }];
}

function formatVariantLabel(value = "") {
	return value
		.replace(/[-_]/g, " ")
		.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getPrimaryPrice(pricing) {
	const tcgplayerPrices = Object.values(pricing?.tcgplayer || {}).filter(
		(value) => value && typeof value === "object",
	);
	for (const product of tcgplayerPrices) {
		const rawPrice = product.marketPrice ?? product.midPrice;
		const marketPrice = Number(rawPrice);
		if (rawPrice != null && Number.isFinite(marketPrice))
			return { value: marketPrice, currency: "USD" };
	}

	const rawCardmarketPrice =
		pricing?.cardmarket?.trend ?? pricing?.cardmarket?.avg;
	const cardmarketPrice = Number(rawCardmarketPrice);
	return rawCardmarketPrice != null && Number.isFinite(cardmarketPrice)
		? { value: cardmarketPrice, currency: pricing.cardmarket.unit || "EUR" }
		: null;
}

export function createTCGdexCard(
	details,
	variant,
	language = "en",
	setReleaseOrder,
) {
	const setName = details.set?.name || "Unknown set";
	const cardCount = details.set?.cardCount?.official;
	const pricing = variant ? variant.pricing || null : details.pricing || null;
	const primaryPrice = getPrimaryPrice(pricing);
	return {
		// A print variant is a separately collectible item, not just card metadata.
		id: variant ? `${details.id}::${variant.key}` : details.id,
		tcgdexId: details.id,
		language,
		name: details.name,
		kind:
			details.category === "Pokemon" ? "Pokémon" : details.category || "Card",
		set: setName,
		setId: details.set?.id || "",
		setReleaseOrder: setReleaseOrder ?? details.set?.releaseOrder,
		number: `${details.localId || "?"}${cardCount ? ` / ${cardCount}` : ""}`,
		rarity: details.rarity || "Unknown",
		price: primaryPrice?.value ?? null,
		priceCurrency: primaryPrice?.currency || null,
		pricing,
		image: details.image ? `${details.image}/low.webp` : "",
		color: "lilac",
		symbol: "✧",
		variant: variant
			? {
					id: variant.variantId || variant.key,
					label: variant.label,
					type: variant.type,
					subtype: variant.subtype,
					stamp: variant.stamp,
					size: variant.size,
				}
			: null,
	};
}
