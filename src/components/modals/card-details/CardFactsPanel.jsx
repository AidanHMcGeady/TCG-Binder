import React from "react";
import styles from "../CardDetailsModal.module.css";

function Fact({ label, children }) {
	return (
		<div>
			<dt>{label}</dt>
			<dd>{children}</dd>
		</div>
	);
}

export default function CardFactsPanel({
	card,
	cardDetails,
	detailsStatus,
	detailsError,
}) {
	return (
		<div className={styles.detailsPanel}>
			{detailsStatus === "loading" && (
				<p className={styles.unavailable}>Loading TCGdex details…</p>
			)}
			{detailsError && (
				<p className={styles.unavailable} role="alert">
					{detailsError}
				</p>
			)}
			<dl className={styles.detailFacts}>
				<Fact label="Set">{card.set}</Fact>
				<Fact label="Card number">{card.number}</Fact>
				<Fact label="Rarity">{card.rarity}</Fact>
				{cardDetails?.hp && <Fact label="HP">{cardDetails.hp}</Fact>}
				{cardDetails?.types?.length > 0 && (
					<Fact label="Type">{cardDetails.types.join(", ")}</Fact>
				)}
				{cardDetails?.stage && (
					<Fact label="Stage">{cardDetails.stage}</Fact>
				)}
				{cardDetails?.illustrator && (
					<Fact label="Illustrator">{cardDetails.illustrator}</Fact>
				)}
				{cardDetails?.retreat != null && (
					<Fact label="Retreat cost">{cardDetails.retreat}</Fact>
				)}
				{cardDetails?.weaknesses?.length > 0 && (
					<Fact label="Weaknesses">
						{cardDetails.weaknesses
							.map(({ type, value }) => `${type} ${value || ""}`.trim())
							.join(", ")}
					</Fact>
				)}
				{cardDetails?.resistances?.length > 0 && (
					<Fact label="Resistances">
						{cardDetails.resistances
							.map(({ type, value }) => `${type} ${value || ""}`.trim())
							.join(", ")}
					</Fact>
				)}
			</dl>
			{cardDetails?.description && (
				<p className={styles.description}>{cardDetails.description}</p>
			)}
			{cardDetails?.attacks?.length > 0 && (
				<section className={styles.attackList}>
					<h3>Attacks</h3>
					{cardDetails.attacks.map((attack, index) => (
						<div key={`${attack.name}-${index}`}>
							<strong>{attack.name}</strong>
							<span>{attack.damage || "—"}</span>
							{attack.effect && <p>{attack.effect}</p>}
						</div>
					))}
				</section>
			)}
			{cardDetails?.abilities?.length > 0 && (
				<section className={styles.attackList}>
					<h3>Abilities</h3>
					{cardDetails.abilities.map((ability, index) => (
						<div key={`${ability.name}-${index}`}>
							<strong>{ability.name}</strong>
							<span>{ability.type}</span>
							{ability.effect && <p>{ability.effect}</p>}
						</div>
					))}
				</section>
			)}
		</div>
	);
}
