import React, { useEffect, useRef, useState } from "react";
import {
	fetchTCGdexSetCards,
	fetchTCGdexSets,
} from "../../services/tcgdex";
import { cameoSourceUrl } from "../../services/cameoDatabase";
import { buildPokemonBinderTargets } from "../../services/pokemonBinderTargets";
import { expandBinderTargetsWithVariants } from "../../services/binderTargets";
import modalStyles from "../modals/Modal.module.css";
import ui from "../../styles/ui.module.css";
import styles from "./CreateBinderModal.module.css";

const modeOptions = [
	{
		id: "manual",
		title: "Build it myself",
		description: "Start with empty pockets and add cards as you go.",
	},
	{
		id: "automatic",
		title: "Plan a collection",
		description: "Set goals and let matching cards fill their pockets.",
	},
];

export default function CreateBinderModal({ onCreate, onClose }) {
	const [name, setName] = useState("");
	const [mode, setMode] = useState("manual");
	const [targetType, setTargetType] = useState("pokemon");
	const [pokemonName, setPokemonName] = useState("");
	const [pokemonTargets, setPokemonTargets] = useState([]);
	const [sets, setSets] = useState([]);
	const [setsStatus, setSetsStatus] = useState("idle");
	const [selectedSetId, setSelectedSetId] = useState("");
	const [setTargets, setSetTargets] = useState([]);
	const [addingSetId, setAddingSetId] = useState("");
	const [error, setError] = useState("");
	const [includeCameos, setIncludeCameos] = useState(false);
	const [includePrizeEventCards, setIncludePrizeEventCards] = useState(false);
	const [includeEvolutionLine, setIncludeEvolutionLine] = useState(false);
	const [isCreating, setIsCreating] = useState(false);
	const [createStatus, setCreateStatus] = useState("");
	const creationRequest = useRef(null);

	useEffect(
		() => () => creationRequest.current?.abort(),
		[],
	);

	useEffect(() => {
		if (mode !== "automatic" || targetType !== "set") return undefined;

		const controller = new AbortController();
		setSetsStatus("loading");
		setError("");
		fetchTCGdexSets("en", controller.signal)
			.then((results) => {
				if (controller.signal.aborted) return;
				setSets(results);
				setSetsStatus("ready");
			})
			.catch((requestError) => {
				if (!controller.signal.aborted) {
					setError(
						requestError instanceof Error
							? requestError.message
							: "Could not load Pokémon expansions.",
					);
					setSetsStatus("error");
				}
			});

		return () => controller.abort();
	}, [mode, targetType]);

	const desiredCount =
		targetType === "pokemon"
			? pokemonTargets.length
			: setTargets.reduce((total, set) => total + set.targets.length, 0);
	const canCreate =
		name.trim().length > 0 && (mode === "manual" || desiredCount > 0);

	const addPokemonTarget = () => {
		const value = pokemonName.trim();
		if (!value) return;
		if (
			pokemonTargets.some(
				(target) => target.toLocaleLowerCase() === value.toLocaleLowerCase(),
			)
		) {
			setError(`${value} is already on your Pokémon list.`);
			return;
		}

		setPokemonTargets((current) => [...current, value]);
		setPokemonName("");
		setError("");
	};

	const addSetTarget = async () => {
		const selectedSet = sets.find((set) => set.id === selectedSetId);
		if (
			!selectedSet ||
			setTargets.some((target) => target.id === selectedSet.id)
		) {
			return;
		}

		setAddingSetId(selectedSet.id);
		setError("");
		try {
			const setDetails = await fetchTCGdexSetCards(selectedSet.id, "en");
			const targets = setDetails.cards.map((card) => ({
				id: `set-card:${selectedSet.id}:${card.id}`,
				type: "set-card",
				cardId: String(card.id),
				name: card.name || `Card ${card.localId || ""}`.trim(),
				setId: selectedSet.id,
				setName: selectedSet.name,
				setReleaseOrder: selectedSet.releaseOrder,
				number: card.localId || "",
			}));
			if (targets.length === 0) {
				setError(`${selectedSet.name} does not have any cards to add.`);
				return;
			}

			setSetTargets((current) => [
				...current,
				{
					id: selectedSet.id,
					name: selectedSet.name,
					targets,
				},
			]);
			setSelectedSetId("");
		} catch (requestError) {
			setError(
				requestError instanceof Error
					? requestError.message
					: `Could not load cards from ${selectedSet.name}.`,
			);
		} finally {
			setAddingSetId("");
		}
	};

	const createBinder = (event) => {
		event.preventDefault();
		if (!canCreate || isCreating) return;

		const controller = new AbortController();
		creationRequest.current = controller;
		setIsCreating(true);
		setError("");
		setCreateStatus(
			mode === "automatic" && targetType === "pokemon"
				? "Searching TCGdex and building your wanted cards…"
				: "Creating your binder…",
		);

		const finishCreation = async () => {
			try {
				let targets =
					mode !== "automatic"
						? []
						: targetType === "pokemon"
							? await buildPokemonBinderTargets(
									pokemonTargets,
									{
										includeCameos,
										includePrizeEventCards,
										includeEvolutionLine,
									},
									controller.signal,
								)
							: setTargets.flatMap((set) => set.targets);
				if (controller.signal.aborted) return;

				if (mode === "automatic" && targets.length > 0) {
					targets = await expandBinderTargetsWithVariants(
						targets,
						controller.signal,
						(completed, total) => {
							if (completed === total || completed % 10 === 0) {
								setCreateStatus(
									`Loading card artwork and variants (${completed}/${total})…`,
								);
							}
						},
					);
				}
				if (controller.signal.aborted) return;

				onCreate(name.trim(), {
					mode,
					targetType: mode === "automatic" ? targetType : null,
					targets,
				});
			} catch (requestError) {
				if (!controller.signal.aborted) {
					setError(
						requestError instanceof Error
							? requestError.message
							: "Could not create the binder.",
					);
				}
			} finally {
				if (creationRequest.current === controller) {
					creationRequest.current = null;
					if (!controller.signal.aborted) {
						setIsCreating(false);
						setCreateStatus("");
					}
				}
			}
		};

		finishCreation();
	};

	return (
		<div
			className={modalStyles.backdrop}
			onMouseDown={(event) => {
				if (!isCreating && event.target === event.currentTarget) onClose();
			}}>
			<section
				className={`${modalStyles.modal} ${styles.createModal}`}
				role="dialog"
				aria-modal="true"
				aria-busy={isCreating}
				aria-labelledby="create-binder-title">
				<button
					className={modalStyles.close}
					type="button"
					onClick={onClose}
					disabled={isCreating}
					aria-label="Close dialog">
					×
				</button>
				<div className={ui.eyebrow}>
					<span className={ui.eyebrowLine} />
					A NEW PLACE FOR YOUR CARDS
				</div>
				<h2 id="create-binder-title">
					Create a binder<span>.</span>
				</h2>
				<p className={ui.modalCopy}>
					Choose how you want to build your collection.
				</p>

				<div className={styles.modeOptions} role="group" aria-label="Binder mode">
					{modeOptions.map((option) => (
						<button
							key={option.id}
							className={`${styles.modeOption} ${
								mode === option.id ? styles.modeOptionActive : ""
							}`}
							type="button"
							disabled={isCreating}
							aria-pressed={mode === option.id}
							onClick={() => {
								setMode(option.id);
								setError("");
							}}>
							<strong>{option.title}</strong>
							<span>{option.description}</span>
						</button>
					))}
				</div>

				<form className={styles.form} onSubmit={createBinder}>
					<label className={styles.field}>
						<span>BINDER NAME</span>
						<input
							value={name}
							onChange={(event) => setName(event.target.value)}
							disabled={isCreating}
							maxLength={32}
							placeholder="e.g. Kanto favourites"
							autoFocus
						/>
					</label>

					{mode === "automatic" && (
						<section className={styles.plan}>
							<div className={styles.planHeading}>
								<strong>What would you like to collect?</strong>
								<span>Wanted cards stay greyed out until you own them.</span>
							</div>
							<div className={styles.targetTypes} role="group" aria-label="Goal type">
								<button
									type="button"
									disabled={isCreating}
									aria-pressed={targetType === "pokemon"}
									className={
										targetType === "pokemon" ? styles.targetTypeActive : ""
									}
									onClick={() => {
										setTargetType("pokemon");
										setError("");
									}}>
									Pokémon
								</button>
								<button
									type="button"
									disabled={isCreating}
									aria-pressed={targetType === "set"}
									className={
										targetType === "set" ? styles.targetTypeActive : ""
									}
									onClick={() => {
										setTargetType("set");
										setError("");
									}}>
									Expansions
								</button>
							</div>

							{targetType === "pokemon" ? (
								<div className={styles.targetEditor}>
									<div className={styles.pokemonEntry}>
										<input
											value={pokemonName}
											onChange={(event) => setPokemonName(event.target.value)}
											onKeyDown={(event) => {
												if (event.key === "Enter") {
													event.preventDefault();
													addPokemonTarget();
												}
											}}
											disabled={isCreating}
											placeholder="Add a Pokémon, e.g. Pikachu"
											aria-label="Pokémon to collect"
										/>
										<button
											type="button"
											onClick={addPokemonTarget}
											disabled={!pokemonName.trim() || isCreating}>
											Add Pokémon
										</button>
									</div>
									{pokemonTargets.length > 0 ? (
										<div className={styles.targetList}>
											{pokemonTargets.map((target) => (
												<span className={styles.targetChip} key={target}>
													{target}
													<button
														type="button"
														disabled={isCreating}
														aria-label={`Remove ${target}`}
														onClick={() =>
															setPokemonTargets((current) =>
																current.filter((name) => name !== target),
															)
														}>
														×
													</button>
												</span>
											))}
										</div>
									) : (
										<p className={styles.emptyHint}>
											Add Pokémon names to search for matching cards.
										</p>
									)}
								</div>
							) : (
								<div className={styles.targetEditor}>
									<div className={styles.setEntry}>
										<select
											value={selectedSetId}
											onChange={(event) =>
												setSelectedSetId(event.target.value)
											}
											disabled={setsStatus !== "ready" || isCreating}
											aria-label="Choose an expansion">
											<option value="">
												{setsStatus === "loading"
													? "Loading expansions…"
													: setsStatus === "error"
														? "Could not load expansions"
														: "Choose an expansion"}
											</option>
											{sets.map((set) => (
												<option
													key={set.id}
													value={set.id}
													disabled={setTargets.some(
														(target) => target.id === set.id,
													)}>
													{set.name}
												</option>
											))}
										</select>
										<button
											type="button"
											onClick={addSetTarget}
											disabled={
												!selectedSetId || Boolean(addingSetId) || isCreating
											}>
											{addingSetId ? "Loading…" : "Add expansion"}
										</button>
									</div>
									{setTargets.length > 0 && (
										<div className={styles.setList}>
											{setTargets.map((set) => (
												<div className={styles.setChip} key={set.id}>
													<div>
														<strong>{set.name}</strong>
														<span>
															{set.targets.length} wanted cards
														</span>
													</div>
													<button
														type="button"
														disabled={isCreating}
														aria-label={`Remove ${set.name}`}
														onClick={() =>
															setSetTargets((current) =>
																current.filter(
																	(target) => target.id !== set.id,
																),
															)
														}>
														×
													</button>
												</div>
											))}
										</div>
									)}
								</div>
							)}
							{targetType === "pokemon" && (
								<div className={styles.targetOptions}>
									<label className={styles.optionToggle}>
										<input
											type="checkbox"
											checked={includeCameos}
											disabled={isCreating}
											onChange={(event) =>
												setIncludeCameos(event.target.checked)
											}
										/>
										<span>
											<strong>Include cameo cards</strong>
											<small>
												Add TCGdex prints where the Pokémon appears in the
												artwork.
											</small>
										</span>
									</label>
									{includeCameos && (
										<a
											className={styles.optionSource}
											href={cameoSourceUrl}
											target="_blank"
											rel="noreferrer">
											Cameo data source ↗
										</a>
									)}
									<label className={styles.optionToggle}>
										<input
											type="checkbox"
											checked={includePrizeEventCards}
											disabled={isCreating}
											onChange={(event) =>
												setIncludePrizeEventCards(event.target.checked)
											}
										/>
										<span>
											<strong>Include promo, prize & event cards</strong>
											<small>
												Includes special sets listed by TCGdex; unlisted event
												prints may not appear.
											</small>
										</span>
									</label>
									<label className={styles.optionToggle}>
										<input
											type="checkbox"
											checked={includeEvolutionLine}
											disabled={isCreating}
											onChange={(event) =>
												setIncludeEvolutionLine(event.target.checked)
											}
										/>
										<span>
											<strong>Include its evolution line</strong>
											<small>
												Search every Pokémon in the same evolution family.
											</small>
										</span>
									</label>
								</div>
							)}
							<div className={styles.targetCount}>
								{targetType === "pokemon"
									? `${pokemonTargets.length} Pokémon ${
											pokemonTargets.length === 1 ? "goal" : "goals"
										}`
									: `${desiredCount} wanted ${
											desiredCount === 1 ? "pocket" : "pockets"
										}`}
							</div>
						</section>
					)}

					{createStatus && (
						<p className={styles.createStatus} role="status">
							{createStatus}
						</p>
					)}
					{error && (
						<p className={ui.formError} role="alert">
							{error}
						</p>
					)}
					<div className={styles.actions}>
						<button
							type="button"
							className={styles.cancel}
							onClick={onClose}
							disabled={isCreating}>
							Cancel
						</button>
						<button
							type="submit"
							className={styles.create}
							disabled={!canCreate || isCreating}>
							{isCreating ? "Searching…" : "Create binder"}
						</button>
					</div>
				</form>
			</section>
		</div>
	);
}
