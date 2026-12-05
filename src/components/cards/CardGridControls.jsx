import React from "react";
import styles from "./CardGridControls.module.css";
import { sortOptions } from "./cardGridUtils";

const columnOptions = ["auto", "1", "2", "3", "4", "5", "6"];

export default function CardGridControls({
	columns,
	onColumnsChange,
	sortBy,
	onSortChange,
	sortChoices = sortOptions,
	filters = [],
}) {
	return (
		<div className={styles.controls} aria-label="Card grid controls">
			<label className={styles.field}>
				<span>Columns</span>
				<select
					aria-label="Grid columns"
					value={columns}
					onChange={(event) => onColumnsChange(event.target.value)}>
					{columnOptions.map((option) => (
						<option key={option} value={option}>
							{option === "auto" ? "Responsive" : `${option} columns`}
						</option>
					))}
				</select>
			</label>

			<label className={`${styles.field} ${styles.sortField}`}>
				<span>Sort by</span>
				<select
					aria-label="Sort cards"
					value={sortBy}
					onChange={(event) => onSortChange(event.target.value)}>
					{sortChoices.map((option) => (
						<option key={option.value} value={option.value}>
							{option.label}
						</option>
					))}
				</select>
			</label>

			{filters.map((filter) => (
				<label className={styles.field} key={filter.id}>
					<span>{filter.label}</span>
					<select
						aria-label={`Filter by ${filter.label.toLowerCase()}`}
						value={filter.value}
						onChange={(event) => filter.onChange(event.target.value)}>
						{filter.options.map((option) => (
							<option key={option.value} value={option.value}>
								{option.label}
							</option>
						))}
					</select>
				</label>
			))}
		</div>
	);
}
