const TCGDEX_API = "https://api.tcgdex.net/v2";

async function requestTCGdex(path, language, signal) {
	const response = await fetch(`${TCGDEX_API}/${language}/${path}`, { signal });
	if (!response.ok)
		throw new Error(`TCGdex request failed (${response.status}).`);
	return response.json();
}

export async function fetchTCGdexSets(game, language, signal) {
	if (game === "pocket") {
		const series = await requestTCGdex("series/tcgp", language, signal);
		if (!Array.isArray(series.sets))
			throw new Error("TCGdex returned an unexpected set list.");
		return series.sets;
	}

	const [sets, pocketSeries] = await Promise.all([
		requestTCGdex("sets", language, signal),
		requestTCGdex("series/tcgp", language, signal),
	]);
	if (!Array.isArray(sets) || !Array.isArray(pocketSeries.sets))
		throw new Error("TCGdex returned an unexpected set list.");

	const pocketSetIds = new Set(pocketSeries.sets.map((set) => set.id));
	return sets.filter((set) => !pocketSetIds.has(set.id));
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

export async function getTCGdexCard(id, language = "en") {
	const details = await requestTCGdex(
		`cards/${encodeURIComponent(id)}`,
		language,
	);
	if (!details.id || !details.name)
		throw new Error("TCGdex returned incomplete card details.");
	return cardFromTCGdex(details);
}

function cardFromTCGdex(details) {
	const setName = details.set?.name || "Unknown set";
	const cardCount = details.set?.cardCount?.official;
	return {
		id: details.id,
		name: details.name,
		kind:
			details.category === "Pokemon" ? "Pokémon" : details.category || "Card",
		set: setName,
		number: `${details.localId || "?"}${cardCount ? ` / ${cardCount}` : ""}`,
		rarity: details.rarity || "Unknown",
		price: null,
		image: details.image ? `${details.image}/low.webp` : "",
		color: "lilac",
		symbol: "✧",
	};
}
