import { fetchTCGdexSetCards, fetchTCGdexSets } from "./tcgdex";

const spreadsheetId = "18nIkOgqQrHZTz0TrH_gL1e1nL1RcHiCmPF5finAjToY";
const cameoSheetUrl =
	`https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq`;
const cameoSourceUrl =
	`https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit?gid=1923267969#gid=1923267969`;
const generationRanges = [
	[1, 1, 151],
	[2, 152, 251],
	[3, 252, 386],
	[4, 387, 493],
	[5, 494, 649],
	[6, 650, 721],
	[7, 722, 809],
	[8, 810, 905],
	[9, 906, 1025],
];
const generationCache = new Map();
const setNameAliases = {
	"wizards promos": "basep",
	"xy promos": "xyp",
	"xy-p promos": "xyp",
	"sm promos": "smp",
	"sv promos": "svp",
	"s-p promos": "swshp",
	"swsh promos": "swshp",
};

function parseCsv(text) {
	const rows = [];
	let row = [];
	let value = "";
	let quoted = false;

	for (let index = 0; index < text.length; index += 1) {
		const character = text[index];
		if (character === '"') {
			if (quoted && text[index + 1] === '"') {
				value += '"';
				index += 1;
			} else {
				quoted = !quoted;
			}
		} else if (character === "," && !quoted) {
			row.push(value);
			value = "";
		} else if ((character === "\n" || character === "\r") && !quoted) {
			if (character === "\r" && text[index + 1] === "\n") index += 1;
			row.push(value);
			rows.push(row);
			row = [];
			value = "";
		} else {
			value += character;
		}
	}

	if (value || row.length) {
		row.push(value);
		rows.push(row);
	}
	return rows;
}

function parseCameoRows(csv, requestedDexIds) {
	const rows = parseCsv(csv);
	const headerIndex = rows.findIndex(
		(row) => row[0]?.trim().toLowerCase() === "ndex",
	);
	if (headerIndex < 0) {
		throw new Error("The cameo database has an unexpected format.");
	}

	const headers = rows[headerIndex].map((header) => header.trim().toLowerCase());
	const column = (name) => headers.indexOf(name);
	const dexIndex = column("ndex");
	const pokemonIndex = column("cameo pokemon");
	const cardIndex = column("card name");
	const setIndex = column("set");
	const numberIndex = column("#");
	const notesIndex = column("notes");
	const results = [];
	const requestedIds = new Set(requestedDexIds);
	let currentDexId = null;
	let currentPokemon = "";
	let currentCardName = "";
	let currentSetName = "";

	for (const values of rows.slice(headerIndex + 1)) {
		const nextDexId = Number(values[dexIndex]);
		if (Number.isInteger(nextDexId) && nextDexId > 0) {
			currentDexId = nextDexId;
			currentPokemon = "";
			currentCardName = "";
			currentSetName = "";
		}
		if (values[pokemonIndex]?.trim()) {
			currentPokemon = values[pokemonIndex].trim();
		}
		if (values[cardIndex]?.trim()) {
			currentCardName = values[cardIndex].trim();
		}
		if (values[setIndex]?.trim()) {
			currentSetName = values[setIndex].trim();
		}
		if (
			!currentDexId ||
			!requestedIds.has(currentDexId) ||
			!currentCardName ||
			!currentSetName
		) {
			continue;
		}

		results.push({
			dexId: currentDexId,
			pokemonName: currentPokemon,
			cardName: currentCardName,
			setName: currentSetName,
			number: values[numberIndex]?.trim() || "",
			notes: values[notesIndex]?.trim() || "",
		});
	}

	return results;
}

function generationForDexId(dexId) {
	return generationRanges.find(
		([, firstId, lastId]) => dexId >= firstId && dexId <= lastId,
	)?.[0];
}

function normalizeText(value = "") {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]/g, "");
}

function normalizeCardNumber(value = "") {
	const normalized = value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
	return normalized.replace(/^([A-Z]*?)0+(?=\d)/, "$1");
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

async function fetchGenerationSheet(generation, signal) {
	if (generationCache.has(generation)) return generationCache.get(generation);

	const params = new URLSearchParams({
		tqx: "out:csv",
		sheet: `Gen ${generation}`,
	});
	const response = await fetch(`${cameoSheetUrl}?${params}`, { signal });
	if (!response.ok) {
		throw new Error(`Cameo database request failed (${response.status}).`);
	}

	const csv = await response.text();
	if (
		!parseCsv(csv).some((row) => row[0]?.trim().toLowerCase() === "ndex")
	) {
		throw new Error("The cameo database returned an unexpected sheet.");
	}
	generationCache.set(generation, csv);
	return csv;
}

export async function fetchCameosForDexIds(dexIds, signal) {
	const requestedIds = [...new Set(dexIds.filter(Number.isInteger))];
	const generations = [
		...new Set(requestedIds.map(generationForDexId).filter(Boolean)),
	];
	const sheets = await Promise.all(
		generations.map((generation) => fetchGenerationSheet(generation, signal)),
	);
	return sheets.flatMap((csv) => parseCameoRows(csv, requestedIds));
}

export async function searchCameoCards({
	dexIds,
	game,
	language,
	availableSets,
	pokemonName,
	signal,
}) {
	if (game === "pocket" || dexIds.length === 0) return [];

	const [rows, englishSets] = await Promise.all([
		fetchCameosForDexIds(dexIds, signal),
		language === "en"
			? Promise.resolve(availableSets)
			: fetchTCGdexSets(game, "en", signal),
	]);
	const englishSetsByName = new Map(
		englishSets.map((set) => [normalizeText(set.name), set]),
	);
	const englishSetsById = new Map(englishSets.map((set) => [set.id, set]));
	const availableSetIds = new Set(availableSets.map((set) => set.id));
	const rowsBySetId = new Map();

	rows.forEach((row) => {
		const aliasId = setNameAliases[row.setName.toLowerCase()];
		const englishSet =
			(aliasId && englishSetsById.get(aliasId)) ||
			englishSetsByName.get(normalizeText(row.setName));
		if (!englishSet || !availableSetIds.has(englishSet.id)) return;
		const setRows = rowsBySetId.get(englishSet.id) || [];
		setRows.push(row);
		rowsBySetId.set(englishSet.id, setRows);
	});

	const matchedSetCards = await mapWithConcurrency(
		[...rowsBySetId.entries()],
		6,
		async ([setId, setRows]) => {
			const localizedSet = await fetchTCGdexSetCards(
				setId,
				language,
				signal,
			);
			const needsEnglishNames =
				language !== "en" && setRows.some((row) => !row.number || row.number === "-");
			const englishSet = needsEnglishNames
				? await fetchTCGdexSetCards(setId, "en", signal)
				: localizedSet;
			const cardsById = new Map();

			setRows.forEach((row) => {
				const normalizedNumber = normalizeCardNumber(row.number);
				const exactNumberMatches = normalizedNumber
					? localizedSet.cards.filter(
							(card) =>
								normalizeCardNumber(card.localId) === normalizedNumber,
						)
					: [];
				const englishNameMatches =
					!exactNumberMatches.length && row.cardName
						? englishSet.cards.filter(
								(card) =>
									normalizeText(card.name) ===
									normalizeText(row.cardName),
							)
						: [];
				const matchedIds = new Set(
					exactNumberMatches.length
						? exactNumberMatches.map((card) => card.id)
						: englishNameMatches.map((card) => card.id),
				);
				const languageCards = localizedSet.cards.filter((card) =>
					matchedIds.has(card.id),
				);

				languageCards.forEach((card) => {
					const previous = cardsById.get(card.id);
					const notes = [...new Set([previous?.cameoNotes, row.notes].filter(Boolean))];
					cardsById.set(card.id, {
						...card,
						setId,
						isCameo: true,
						cameoPokemon: pokemonName,
						cameoNotes: notes.join("; "),
					});
				});
			});

			return [...cardsById.values()];
		},
	);

	return matchedSetCards.flat();
}

export { cameoSourceUrl };
