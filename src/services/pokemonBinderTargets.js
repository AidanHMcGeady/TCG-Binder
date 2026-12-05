import { searchCameoCards } from "./cameoDatabase";
import {
	fetchTCGdexSets,
	getTCGdexCardDetails,
	searchTCGdexCatalogCards,
} from "./tcgdex";

const pokeApiBaseUrl = "https://pokeapi.co/api/v2";
const prizeEventPattern =
	/(promo|prize|trophy|medal|champion|championship|competition|event|futsal|league|play!|staff|tournament|world|award|best of game)/i;

function normalizeName(value = "") {
	return String(value || "")
		.replace(/♀/g, " female")
		.replace(/♂/g, " male")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

function matchesPokemonName(cardName, pokemonName) {
	const normalizedCard = normalizeName(cardName);
	const normalizedPokemon = normalizeName(pokemonName);
	return (
		normalizedCard === normalizedPokemon ||
		normalizedCard.startsWith(`${normalizedPokemon} `) ||
		normalizedCard.endsWith(` ${normalizedPokemon}`) ||
		normalizedCard.includes(` ${normalizedPokemon} `)
	);
}

function findSetForCard(card, sets) {
	return sets.find((set) => card.id.startsWith(`${set.id}-`));
}

function isPrizeEventCard(card, set) {
	return prizeEventPattern.test(
		`${card.rarity || ""} ${set.name} ${set.id}`,
	);
}

async function requestPokeApi(url, signal) {
	const response = await fetch(url, { signal });
	if (!response.ok) {
		throw new Error(`PokéAPI request failed (${response.status}).`);
	}
	return response.json();
}

function getNationalDexId(species) {
	return (
		species.pokedex_numbers?.find(
			(entry) => entry.pokedex?.name === "national",
		)?.entry_number || species.id
	);
}

function getEnglishSpeciesName(species) {
	return (
		species.names?.find((entry) => entry.language?.name === "en")?.name ||
		species.name
	);
}

async function mapWithConcurrency(items, concurrency, callback) {
	const results = new Array(items.length);
	let nextIndex = 0;
	const workers = Array.from(
		{ length: Math.min(concurrency, items.length) },
		async () => {
			while (nextIndex < items.length) {
				const index = nextIndex;
				nextIndex += 1;
				results[index] = await callback(items[index]);
			}
		},
	);
	await Promise.all(workers);
	return results;
}

async function fetchEvolutionLine(dexId, signal) {
	const rootSpecies = await requestPokeApi(
		`${pokeApiBaseUrl}/pokemon-species/${dexId}`,
		signal,
	);
	const chainUrl = rootSpecies.evolution_chain?.url;
	if (!chainUrl) {
		throw new Error(
			`Could not find an evolution chain for ${getEnglishSpeciesName(rootSpecies)}.`,
		);
	}

	const evolutionChain = await requestPokeApi(chainUrl, signal);
	if (!evolutionChain.chain?.species) {
		throw new Error("PokéAPI returned an unexpected evolution chain.");
	}
	const speciesReferences = [];
	const collectSpecies = (node) => {
		if (node?.species?.url) speciesReferences.push(node.species);
		(node?.evolves_to || []).forEach(collectSpecies);
	};
	collectSpecies(evolutionChain.chain);

	const speciesDetails = await mapWithConcurrency(
		speciesReferences,
		5,
		(reference) =>
			reference.url === `${pokeApiBaseUrl}/pokemon-species/${rootSpecies.id}/`
				? Promise.resolve(rootSpecies)
				: requestPokeApi(reference.url, signal),
	);

	return speciesDetails.map((species) => ({
		name: getEnglishSpeciesName(species),
		dexId: getNationalDexId(species),
	}));
}

function addTarget(targetsByCardId, card, set, options = {}) {
	const cardId = String(card.id);
	const existing = targetsByCardId.get(cardId);
	const isCameo = Boolean(options.isCameo || existing?.isCameo);
	targetsByCardId.set(cardId, {
		id: `pokemon-card:${cardId}`,
		type: "set-card",
		cardId,
		name: card.name || `Card ${card.localId || ""}`.trim(),
		setId: set.id,
		setName: set.name,
		setReleaseOrder: set.releaseOrder,
		number: card.localId || "",
		rarity: card.rarity || existing?.rarity || "",
		isPrizeEvent: isPrizeEventCard(card, set),
		isCameo,
		cameoPokemon: options.pokemonName || existing?.cameoPokemon || "",
	});
}

export async function buildPokemonBinderTargets(
	pokemonNames,
	{
		includeCameos = false,
		includePrizeEventCards = false,
		includeEvolutionLine = false,
	} = {},
	signal,
) {
	const sets = await fetchTCGdexSets("en", signal);
	const orderedSets = [...sets].sort(
		(first, second) => second.id.length - first.id.length,
	);
	const targetsByCardId = new Map();
	const catalogCache = new Map();

	const getMatchingCards = async (pokemonName) => {
		const key = normalizeName(pokemonName);
		if (!catalogCache.has(key)) {
			catalogCache.set(
				key,
				searchTCGdexCatalogCards(pokemonName, "en", signal).then((cards) =>
					cards.filter(
						(card) =>
							findSetForCard(card, orderedSets) &&
							matchesPokemonName(card.name, pokemonName),
					),
				),
			);
		}
		return catalogCache.get(key);
	};

	for (const requestedName of pokemonNames) {
		const requestedCards = await getMatchingCards(requestedName);
		if (requestedCards.length === 0) {
			throw new Error(
				`No TCGdex card names matched “${requestedName}”. Check the spelling and try again.`,
			);
		}

		const firstCard = requestedCards[0];
		const details = await getTCGdexCardDetails(firstCard.id, "en", signal);
		const dexId = Array.isArray(details.dexId)
			? details.dexId.map(Number).find(Number.isInteger)
			: undefined;
		if ((includeCameos || includeEvolutionLine) && !dexId) {
			throw new Error(
				`TCGdex did not provide a Pokédex number for ${requestedName}, so its extra cards could not be found.`,
			);
		}

		const speciesLine = includeEvolutionLine
			? await fetchEvolutionLine(dexId, signal)
			: [{ name: details.name || requestedName, dexId }];

		for (const species of speciesLine) {
			const matchingCards =
				normalizeName(species.name) === normalizeName(details.name)
					? requestedCards
					: await getMatchingCards(species.name);

			matchingCards.forEach((card) => {
				const set = findSetForCard(card, orderedSets);
				if (!set) return;
				if (
					!includePrizeEventCards &&
					isPrizeEventCard(card, set)
				) {
					return;
				}
				addTarget(targetsByCardId, card, set);
			});

			if (includeCameos) {
				const cameos = await searchCameoCards({
					dexIds: [species.dexId],
					language: "en",
					availableSets: orderedSets,
					pokemonName: species.name,
					signal,
				});
				cameos.forEach((card) => {
					const set = orderedSets.find((entry) => entry.id === card.setId);
					if (set) {
						addTarget(targetsByCardId, card, set, {
							isCameo: true,
							pokemonName: species.name,
						});
					}
				});
			}
		}
	}

	if (targetsByCardId.size === 0) {
		throw new Error(
			"No eligible cards were found. Try enabling promo, prize, and event cards.",
		);
	}

	return [...targetsByCardId.values()];
}
