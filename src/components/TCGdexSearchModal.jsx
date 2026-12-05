import React, { useEffect, useState } from "react";
import { getTCGdexCard, searchTCGdexCards } from "../services/tcgdex";

export default function TCGdexSearchModal({ cards, onAddCard, onClose }) {
	const [query, setQuery] = useState("");
	const [results, setResults] = useState([]);
	const [status, setStatus] = useState("idle");
	const [error, setError] = useState("");
	const [addingCardId, setAddingCardId] = useState(null);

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
		if (cards.some((card) => card.id === result.id)) {
			setError("This card is already in your binder.");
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
			className="modal-backdrop"
			onMouseDown={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}>
			<section
				className="modal"
				role="dialog"
				aria-modal="true"
				aria-labelledby="add-title">
				<button
					className="modal-close"
					onClick={onClose}
					aria-label="Close dialog">
					×
				</button>
				<div className="eyebrow">
					<span className="eyebrow-line" />
					TCGDEX CARD DATABASE
				</div>
				<h2 id="add-title">
					Find a card<span>.</span>
				</h2>
				<p className="modal-copy">
					Search Pokémon TCG cards and add one to your binder.
				</p>
				<label className="tcgdex-search">
					<span aria-hidden="true">⌕</span>
					<input
						value={query}
						onChange={(event) => setQuery(event.target.value)}
						placeholder="Search by card name..."
						autoFocus
					/>
				</label>
				<div className="tcgdex-results" aria-live="polite">
					{query.trim().length < 2 && (
						<p className="tcgdex-hint">Enter at least 2 characters to search.</p>
					)}
					{status === "loading" && (
						<p className="tcgdex-hint">Searching TCGdex…</p>
					)}
					{status === "ready" && results.length === 0 && (
						<p className="tcgdex-hint">
							No matching cards found. Try another name.
						</p>
					)}
					{results.map((result) => {
						const inBinder = cards.some((card) => card.id === result.id);
						return (
							<div className="tcgdex-result" key={result.id}>
								{result.image ? (
									<img
										src={`${result.image}/low.webp`}
										alt=""
										loading="lazy"
									/>
								) : (
									<span className="tcgdex-image-placeholder">✧</span>
								)}
								<div className="tcgdex-result-info">
									<strong>{result.name}</strong>
									<span>
										{result.id} · #{result.localId}
									</span>
								</div>
								<button
									className="tcgdex-add"
									onClick={() => addCard(result)}
									disabled={inBinder || addingCardId !== null}>
									{inBinder
										? "In binder"
										: addingCardId === result.id
											? "Adding…"
											: "＋ Add"}
								</button>
							</div>
						);
					})}
					{error && (
						<p className="form-error" role="alert">
							{error}
						</p>
					)}
				</div>
				<a
					className="tcgdex-credit"
					href="https://tcgdex.dev"
					target="_blank"
					rel="noreferrer">
					Card data and images provided by TCGdex ↗
				</a>
			</section>
		</div>
	);
}
