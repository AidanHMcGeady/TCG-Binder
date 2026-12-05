import React from "react";

import styles from "./Sidebar.module.css";

export default function Sidebar({ cardCount, onShowFavorites }) {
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
				<a
					className={`${styles.sideLink} ${styles.selected}`}
					href="#collection">
					<span className={styles.navIcon}>▦</span>Collection
					<span className={styles.navCount}>{cardCount}</span>
				</a>
				<a
					className={styles.sideLink}
					href="#collection"
					onClick={onShowFavorites}>
					<span className={styles.navIcon}>♡</span>Favorites
				</a>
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
