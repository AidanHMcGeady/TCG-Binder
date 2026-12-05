import React from "react";

import styles from "./Sidebar.module.css";

export default function Sidebar({
	currentPage,
	cardCount,
	watchlistCount,
	onNavigate,
}) {
	const pages = [
		{ id: "collection", label: "Collection", icon: "▦", count: cardCount },
		{ id: "binder", label: "Binder", icon: "▤" },
		{
			id: "watchlist",
			label: "Watchlist",
			icon: "◷",
			count: watchlistCount,
		},
		{ id: "explore", label: "Explore", icon: "⌕" },
	];

	return (
		<aside className={styles.sidebar}>
			<a className={styles.brand} href="#" aria-label="Binder home">
				<span className={styles.brandMark}>
					<span />
				</span>
				<span>
					binder<span className={styles.brandPeriod}>.</span>
				</span>
			</a>
			<div className={styles.sidebarLabel}>LIBRARY</div>
			<nav className={styles.sideNav} aria-label="Main navigation">
				{pages.map((item) => (
					<a
						key={item.id}
						className={`${styles.sideLink} ${currentPage === item.id ? styles.selected : ""}`}
						href={`#${item.id}`}
						aria-current={currentPage === item.id ? "page" : undefined}
						onClick={(event) => {
							event.preventDefault();
							onNavigate(item.id);
						}}>
						<span className={styles.navIcon}>{item.icon}</span>
						{item.label}
						{item.count != null && (
							<span className={styles.navCount}>{item.count}</span>
						)}
					</a>
				))}
			</nav>
			<div className={`${styles.sidebarLabel} ${styles.setsLabel}`}>
				YOUR SETS
			</div>
			<div className={styles.setLink}>
				<span className={`${styles.setDot} ${styles.dotGreen}`} />
				Wilds of Eldergrove<span>2</span>
			</div>
			<div className={styles.setLink}>
				<span className={`${styles.setDot} ${styles.dotBlue}`} />
				Tides of Aether<span>2</span>
			</div>
			<div className={styles.setLink}>
				<span className={`${styles.setDot} ${styles.dotOrange}`} />
				Ashen Realms<span>2</span>
			</div>
			<div className={styles.setLink}>
				<span className={`${styles.setDot} ${styles.dotPurple}`} />
				Dawnfall<span>2</span>
			</div>
			<div className={styles.sidebarBottom}>
				<div className={styles.storageCard}>
					<div className={styles.storageHeading}>
						<span>Binder space</span>
						<span>08 / 36</span>
					</div>
					<div className={styles.storageTrack}>
						<span />
					</div>
					<p>Your collection is taking shape.</p>
				</div>
				<div className={styles.profile}>
					<div className={styles.avatar}>S</div>
					<div className={styles.profileInfo}>
						<strong>Sam Rivera</strong>
						<span>Collector</span>
					</div>
					<span className={styles.profileMenu}>···</span>
				</div>
			</div>
		</aside>
	);
}
