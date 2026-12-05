import React, { useEffect, useState } from "react";
import { getTCGdexCard, searchTCGdexCards } from "../../services/tcgdex";
import modalStyles from "./Modal.module.css";
import styles from "./TCGdexSearchModal.module.css";
import ui from "../../styles/ui.module.css";

export default function TCGdexSearchModal({
	cards,
	target,
	onAddCard,
	onClose,
}) {
	const [query, setQuery] = useState("");
	const [results, setResults] = useState([]);
	const [status, setStatus] = useState("idle");
	const [error, setError] = useState("");
	const [addingCardId, setAddingCardId] = useState(null);
	const targetLabel = target === "watchlist" ? "watchlist" : "collection";

	useEffect(() => {
		const search = query.trim();
		if (search.length < 2) {
			setResults([]);
			setStatus("idle");
			setError("");
			return undefined;
		}

		const controller = new AbortController();
		setResults([]);
		setStatus("loading");
		const timeout = window.setTimeout(async () => {
			setError("");
			try {
				setResults(await searchTCGdexCards(search, controller.signal));
				setStatus("ready");
			} catch (searchError) {
				if (!controller.signal.aborted) {
					setError(
						searchError instanceof Error
							? searchError.message
							: "Could not load cards from TCGdex.",
					);
					setStatus("error");
				}
			}
		}, 300);

		return () => {
			window.clearTimeout(timeout);
			controller.abort();
		};
	}, [query]);

	const addCard = async (result) => {
		if (cards.some((card) => (card.tcgdexId || card.id) === result.id)) {
			setError(`This card is already in your ${targetLabel}.`);
			return;
		}

		setAddingCardId(result.id);
		setError("");
		try {
			const card = await getTCGdexCard(result.id);
			onAddCard(card);
			onClose();
		} catch (addError) {
			setError(
				addError instanceof Error
					? addError.message
					: "Could not add this card from TCGdex.",
			);
		} finally {
			setAddingCardId(null);
		}
	};

	return (
		<div
			className={modalStyles.backdrop}
			onMouseDown={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}>
			<section
				className={modalStyles.modal}
				role="dialog"
				aria-modal="true"
				aria-labelledby="add-title">
				<button
					className={modalStyles.close}
					onClick={onClose}
					aria-label="Close dialog">
					×
				</button>
				<div className={ui.eyebrow}>
					<span className={ui.eyebrowLine} />
					TCGDEX CARD DATABASE
				</div>
				<h2 id="add-title">
					Find a card<span>.</span>
				</h2>
				<p className={ui.modalCopy}>
					Search Pokémon TCG cards and add one to your {targetLabel}.
				</p>
				<label className={styles.search}>
					<span aria-hidden="true">⌕</span>
					<input
						value={query}
						onChange={(event) => setQuery(event.target.value)}
						placeholder="Search by card name..."
						autoFocus
					/>
				</label>
				<div className={styles.results} aria-live="polite">
					{query.trim().length < 2 && (
						<p className={styles.hint}>
							Enter at least 2 characters to search.
						</p>
					)}
					{status === "loading" && (
						<p className={styles.hint}>Searching TCGdex…</p>
					)}
					{status === "ready" && results.length === 0 && (
						<p className={styles.hint}>
							No matching cards found. Try another name.
						</p>
					)}
					{results.map((result) => {
						const inBinder = cards.some(
							(card) => (card.tcgdexId || card.id) === result.id,
						);
						return (
							<div className={styles.result} key={result.id}>
								{result.image ? (
									<img
										src={`${result.image}/low.webp`}
										alt=""
										loading="lazy"
									/>
								) : (
									<span className={styles.imagePlaceholder}>✧</span>
								)}
								<div className={styles.resultInfo}>
									<strong>{result.name}</strong>
									<span>
										{result.id} · #{result.localId}
									</span>
								</div>
								<button
									className={styles.add}
									onClick={() => addCard(result)}
									disabled={inBinder || addingCardId !== null}>
									{inBinder
										? `In ${targetLabel}`
										: addingCardId === result.id
											? "Adding…"
											: `＋ Add to ${targetLabel}`}
								</button>
							</div>
						);
					})}
					{error && (
						<p className={ui.formError} role="alert">
							{error}
						</p>
					)}
				</div>
				<a
					className={styles.credit}
					href="https://tcgdex.dev"
					target="_blank"
					rel="noreferrer">
					Card data and images provided by TCGdex ↗
				</a>
			</section>
		</div>
	);
}
