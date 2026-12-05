import React from "react";

export default function Sidebar({ cardCount, onShowFavorites }) {
	return (
		<aside className="sidebar">
			<a className="brand" href="#" aria-label="Binder home">
				<span className="brand-mark">
					<span />
				</span>
				<span>
					binder<span className="brand-period">.</span>
				</span>
			</a>
			<div className="sidebar-label">LIBRARY</div>
			<nav className="side-nav" aria-label="Main navigation">
				<a className="side-link selected" href="#collection">
					<span className="nav-icon">▦</span>Collection
					<span className="nav-count">{cardCount}</span>
				</a>
				<a
					className="side-link"
					href="#collection"
					onClick={onShowFavorites}>
					<span className="nav-icon">♡</span>Favorites
				</a>
			</nav>
			<div className="sidebar-label sets-label">YOUR SETS</div>
			<div className="set-link">
				<span className="set-dot dot-green" />
				Wilds of Eldergrove<span>2</span>
			</div>
			<div className="set-link">
				<span className="set-dot dot-blue" />
				Tides of Aether<span>2</span>
			</div>
			<div className="set-link">
				<span className="set-dot dot-orange" />
				Ashen Realms<span>2</span>
			</div>
			<div className="set-link">
				<span className="set-dot dot-purple" />
				Dawnfall<span>2</span>
			</div>
			<div className="sidebar-bottom">
				<div className="storage-card">
					<div className="storage-heading">
						<span>Binder space</span>
						<span>08 / 36</span>
					</div>
					<div className="storage-track">
						<span />
					</div>
					<p>Your collection is taking shape.</p>
				</div>
				<div className="profile">
					<div className="avatar">S</div>
					<div>
						<strong>Sam Rivera</strong>
						<span>Collector</span>
					</div>
					<span className="profile-menu">···</span>
				</div>
			</div>
		</aside>
	);
}
