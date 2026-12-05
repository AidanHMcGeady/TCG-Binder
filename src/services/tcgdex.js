const TCGDEX_API = "https://api.tcgdex.net/v2/en";

export async function searchTCGdexCards(query, signal) {
	const params = new URLSearchParams({
		name: query,
		"pagination:page": "1",
		"pagination:itemsPerPage": "12",
	});
	const response = await fetch(`${TCGDEX_API}/cards?${params}`, { signal });
	if (!response.ok)
		throw new Error(`TCGdex search failed (${response.status}).`);

	const results = await response.json();
	if (!Array.isArray(results))
		throw new Error("TCGdex returned an unexpected response.");
	return results;
}

export async function getTCGdexCard(id) {
	const response = await fetch(
		`${TCGDEX_API}/cards/${encodeURIComponent(id)}`,
	);
	if (!response.ok)
		throw new Error(`Could not load card details (${response.status}).`);

	const details = await response.json();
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
		favorite: false,
	};
}
