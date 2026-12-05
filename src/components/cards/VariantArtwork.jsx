import React from "react";
import styles from "./VariantArtwork.module.css";

function getAppearance(variant) {
	const type = (variant?.type || "").toLowerCase();
	const subtype = (variant?.subtype || "").toLowerCase();
	const size = (variant?.size || "").toLowerCase();
	const variantLabel = (variant?.label || "").toLowerCase();
	const rarity = (variant?.rarity || "").toLowerCase();
	const printDescription = `${type} ${subtype} ${variantLabel} ${rarity}`;
	const stamps = Array.isArray(variant?.stamp)
		? variant.stamp
		: variant?.stamp
			? [variant.stamp]
			: [];
	const isReverseHolo = type.includes("reverse");
	const isHolo = type === "holo" || type.includes("holo");
	const isSpecialIllustrationRare =
		/\bsir\b/.test(printDescription) ||
		/special[\s_-]*illustration[\s_-]*rare/.test(printDescription);
	const isFullArt = /full[\s_-]*art/.test(printDescription);
	const isShadowless = subtype.includes("shadowless");
	const isFirstEdition = stamps.some(
		(stamp) =>
			stamp.toLowerCase().includes("1st") ||
			stamp.toLowerCase().includes("first-edition"),
	);
	let foilClass = "";
	if (isReverseHolo) foilClass = styles.reverseFoil;
	else if (isSpecialIllustrationRare) foilClass = styles.sirFoil;
	else if (isFullArt) foilClass = styles.fullArtFoil;
	else if (isHolo) foilClass = styles.holoFoil;

	let decal = "";
	if (isFirstEdition) decal = "1ST ED.";
	else if (isShadowless) decal = "SHADOWLESS";
	else if (isReverseHolo) decal = "REV HOLO";
	else if (isSpecialIllustrationRare) decal = "SIR";
	else if (isFullArt) decal = "FULL ART";
	else if (isHolo) decal = "HOLO";
	else if (
		type !== "normal" ||
		(size && size !== "standard") ||
		(subtype && subtype !== "unlimited")
	) {
		decal = variant ? "ALT PRINT" : "";
	}

	return {
		foilClass,
		shadowlessClass: isShadowless ? styles.shadowlessVisual : "",
		decal,
		firstEditionClass: isFirstEdition ? styles.firstEditionDecal : "",
	};
}

export default function VariantArtwork({
	src,
	variant,
	rarity,
	className = "",
	placeholder,
	resolution = "low",
}) {
	const appearance = getAppearance(
		variant ? { ...variant, rarity: rarity || variant.rarity } : { rarity },
	);
	const imageSrc = src
		? resolution === "high"
			? src.replace(/\/low\.webp$/, "/high.webp")
			: src.endsWith(".webp")
				? src
				: `${src}/low.webp`
		: "";

	return (
		<span
			className={`${styles.artwork} ${className} ${appearance.shadowlessClass}`}
			aria-hidden="true">
			{imageSrc ? <img src={imageSrc} alt="" loading="lazy" /> : placeholder}
			{appearance.foilClass && (
				<span className={`${styles.foilOverlay} ${appearance.foilClass}`} />
			)}
			{appearance.decal && (
				<span
					className={`${styles.variantDecal} ${appearance.firstEditionClass}`}>
					{appearance.decal}
				</span>
			)}
		</span>
	);
}
