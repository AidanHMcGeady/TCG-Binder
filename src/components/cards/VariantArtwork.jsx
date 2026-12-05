import React from "react";
import styles from "./VariantArtwork.module.css";

function getAppearance(variant) {
	const type = (variant?.type || "").toLowerCase();
	const subtype = (variant?.subtype || "").toLowerCase();
	const size = (variant?.size || "").toLowerCase();
	const stamps = Array.isArray(variant?.stamp)
		? variant.stamp
		: variant?.stamp
			? [variant.stamp]
			: [];
	const isReverseHolo = type.includes("reverse");
	const isHolo = type === "holo" || type.includes("holo");
	const isShadowless = subtype.includes("shadowless");
	const isFirstEdition = stamps.some(
		(stamp) =>
			stamp.toLowerCase().includes("1st") ||
			stamp.toLowerCase().includes("first-edition"),
	);

	return {
		foilClass: isReverseHolo
			? styles.reverseFoil
			: isHolo
				? styles.holoFoil
				: "",
		shadowlessClass: isShadowless ? styles.shadowlessVisual : "",
		decal: isFirstEdition
			? "1ST ED."
			: isShadowless
				? "SHADOWLESS"
				: isReverseHolo
					? "REV HOLO"
					: isHolo
						? "HOLO"
						: type === "normal" &&
							  (!size || size === "standard") &&
							  (!subtype || subtype === "unlimited")
							? ""
							: variant
								? "ALT PRINT"
								: "",
		firstEditionClass: isFirstEdition ? styles.firstEditionDecal : "",
	};
}

export default function VariantArtwork({
	src,
	variant,
	className = "",
	placeholder,
	resolution = "low",
}) {
	const appearance = getAppearance(variant);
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
