import {
	createTCGdexCard,
	getTCGdexCardDetails,
	getTCGdexVariantOptions,
} from "./tcgdex";

function normalizeName(name) {
	return String(name || "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.trim()
		.toLocaleLowerCase();
}

export function matchesBinderTarget(card, target) {
	if (target.type === "pokemon") {
		const cardName = normalizeName(card.name);
		const pokemonName = normalizeName(target.name);
		return (
			cardName === pokemonName ||
			cardName.startsWith(`${pokemonName} `) ||
			cardName.startsWith(`${pokemonName}-`) ||
			cardName.startsWith(`${pokemonName} &`)
		);
	}

	if (target.type === "set-card") {
		if (target.variantKey) {
			const targetCardId = String(target.cardId);
			if (String(card.id) === `${targetCardId}::${target.variantKey}`) {
				return true;
			}
			return (
				String(card.id) === targetCardId &&
				!card.variant &&
				(target.variantType === "normal" || target.variantCount === 1)
			);
		}

		return (
			card.tcgdexId === target.cardId ||
			String(card.id) === target.cardId ||
			String(card.id).startsWith(`${target.cardId}::`)
		);
	}

	return false;
}

function getLowImageUrl(image) {
	if (!image) return "";
	return /\/(?:low|high)\.webp$/i.test(image)
		? image
		: `${image.replace(/\/$/, "")}/low.webp`;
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

export async function expandBinderTargetsWithVariants(
	targets,
	signal,
	onProgress = () => {},
) {
	const uniqueTargets = [
		...new Map(targets.map((target) => [String(target.cardId), target])).values(),
	];
	let completedCount = 0;

	const expandedTargets = await mapWithConcurrency(
		uniqueTargets,
		6,
		async (target) => {
			const details = await getTCGdexCardDetails(
				target.cardId,
				"en",
				signal,
			);
			const variants = getTCGdexVariantOptions(details);
			completedCount += 1;
			onProgress(completedCount, uniqueTargets.length);

			return variants.map((variant) => ({
				...target,
				id: `${target.id}:${variant.key}`,
				cardId: String(details.id || target.cardId),
				name: details.name || target.name,
				image: getLowImageUrl(details.image) || getLowImageUrl(target.image),
				setName: details.set?.name || target.setName,
				setReleaseOrder: target.setReleaseOrder,
				number: details.localId || target.number,
				rarity: details.rarity || target.rarity || "",
				variantKey: variant.key,
				variantId:
					variant.variantId && variant.variantId !== "generated"
						? variant.variantId
						: variant.key,
				variantType: variant.type || "normal",
				variantLabel: variant.label,
				variantCount: variants.length,
				candidateCard: createTCGdexCard(
					details,
					variant,
					"en",
					target.setReleaseOrder,
				),
			}));
		},
	);

	return expandedTargets.flat();
}

export function isCardInBinder(binder, card) {
	return (
		binder.cardIds.includes(card.id) ||
		(binder.mode === "automatic" &&
			binder.targets.some((target) => matchesBinderTarget(card, target)))
	);
}
