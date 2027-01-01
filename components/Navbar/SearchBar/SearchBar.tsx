"use client";

import { Search, X } from "lucide-react";
import type * as React from "react";
import {
	type Dispatch,
	type SetStateAction,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";

const { toHiragana } = require("@koozaki/romaji-conv");

export interface SearchSuggestion {
	sort?: number;
	label: string;
	value: string;
	filterMatchText?: string;
	imgSrc?: string;
	icon?: React.ReactElement;
	categoryId: string;
	categoryLabel: string;
	categorySort?: number;
	queryMinLengthForSuggestions?: number;
}

export interface InputValue extends SearchSuggestion {
	sort: number;
	createdAt: Date;
}

export type AdditionalSearchSuggestions = {
	sort?: number;
	categoryId: string;
	categoryLabel: string;
};

export type LimitInputValueCategoryCount = {
	limit: number;
	categoryId: string;
};

type SearchBarProps = {
	textFieldLabel?: string;
	textFieldPlaceholder?: string;
	availableCategoryIds?: string[];
	textSuggestionCategory?: AdditionalSearchSuggestions[];
	dateSuggestionCategory?: AdditionalSearchSuggestions[];
	inputValues: InputValue[];
	setInputValues: (values: InputValue[]) => void;
	showTagIcon?: boolean;
	showTagCount?: number;
	searchSuggestions?: SearchSuggestion[];
	fixedOptionValues?: string[];
	onChange?: () => void;
	setInProgressInput?: Dispatch<SetStateAction<boolean>>;
};

export default function SearchBar(props: SearchBarProps) {
	const [query, setQuery] = useState("");
	const [isFocused, setIsFocused] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);

	const sortedOptions = useMemo(() => {
		if (!props.searchSuggestions) return [];
		return [...props.searchSuggestions].sort((a, b) => {
			const bb = b.categorySort ?? 0;
			const aa = a.categorySort ?? 0;
			return bb - aa;
		});
	}, [props.searchSuggestions]);

	const selectedValues = useMemo(
		() => new Set(props.inputValues.map((v) => v.value)),
		[props.inputValues],
	);

	const filteredOptions = useMemo(() => {
		const inputValueLowerCase = query.toLowerCase();
		const hiragana = toHiragana(inputValueLowerCase).replace(/[a-zA-Z]/g, "");

		const filtered = sortedOptions.filter((option) => {
			if (selectedValues.has(option.value)) return false;

			if (option.queryMinLengthForSuggestions) {
				if (inputValueLowerCase.length < option.queryMinLengthForSuggestions) {
					return false;
				}
			}

			if (inputValueLowerCase === "") return true;

			if (option.filterMatchText?.toLowerCase().includes(inputValueLowerCase)) {
				return true;
			}
			if (String(option.label).toLowerCase().includes(inputValueLowerCase)) {
				return true;
			}
			if (
				hiragana &&
				option.filterMatchText?.toLowerCase().includes(hiragana)
			) {
				return true;
			}
			if (hiragana && String(option.label).toLowerCase().includes(hiragana)) {
				return true;
			}
			return false;
		});

		if (
			props.textSuggestionCategory &&
			props.textSuggestionCategory.length !== 0 &&
			query !== ""
		) {
			for (const i of props.textSuggestionCategory) {
				filtered.push({
					label: query,
					value: query,
					categoryId: i.categoryId,
					categoryLabel: i.categoryLabel,
				});
			}
		}

		return filtered;
	}, [sortedOptions, selectedValues, query, props.textSuggestionCategory]);

	const groupedOptions = useMemo(() => {
		const map = new Map<string, SearchSuggestion[]>();
		for (const opt of filteredOptions) {
			const group = opt.categoryLabel || "その他";
			const list = map.get(group);
			if (list) {
				list.push(opt);
			} else {
				map.set(group, [opt]);
			}
		}
		return Array.from(map.entries());
	}, [filteredOptions]);

	const commitValues = (next: InputValue[]) => {
		props.setInputValues([...next].sort((a, b) => b.sort - a.sort));
		props.onChange?.();
	};

	const addOption = (option: SearchSuggestion | string) => {
		const item: InputValue =
			typeof option === "string"
				? {
						sort: 0,
						createdAt: new Date(),
						label: option,
						value: option,
						categoryId: "",
						categoryLabel: "",
					}
				: {
						...option,
						sort: option.sort ?? -999999,
						createdAt: new Date(),
					};

		commitValues([...props.inputValues, item]);
		setQuery("");
		inputRef.current?.focus();
	};

	const removeOption = (index: number) => {
		const target = props.inputValues[index];
		if (!target) return;
		if (props.fixedOptionValues?.includes(target.value)) return;
		commitValues(props.inputValues.filter((_, i) => i !== index));
	};

	const visibleTags =
		!isFocused &&
		props.showTagCount !== undefined &&
		props.inputValues.length > props.showTagCount
			? props.inputValues.slice(0, props.showTagCount)
			: props.inputValues;
	const hiddenTagCount = props.inputValues.length - visibleTags.length;

	useEffect(() => {
		if (!isFocused) return;
		const handleClickOutside = (event: MouseEvent) => {
			if (
				containerRef.current &&
				!containerRef.current.contains(event.target as Node)
			) {
				setIsFocused(false);
				props.setInProgressInput?.(false);
			}
		};
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, [isFocused, props.setInProgressInput]);

	return (
		<div ref={containerRef} className="relative w-full">
			<div
				className={`glass-subtle flex min-h-11 w-full flex-wrap items-center gap-1.5 rounded-2xl px-3 py-1.5 transition-all ${
					isFocused
						? "ring-2 ring-primary/50 dark:ring-emerald-400/50"
						: "hover:border-primary/40"
				}`}
			>
				<Search className="size-4 shrink-0 text-neutral-500 dark:text-neutral-400" />

				{visibleTags.map((option, index) => {
					const isFixed =
						props.fixedOptionValues?.includes(option.value) ?? false;
					const isUnavailable =
						props.availableCategoryIds &&
						!props.availableCategoryIds.includes(option.categoryId);

					return (
						<span
							key={`${option.value}-${option.categoryId}-${index}`}
							className={`relative inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium backdrop-blur-sm ${
								isFixed
									? "border-primary/30 bg-primary/10 text-neutral-700 opacity-75 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-neutral-200"
									: "border-primary/45 bg-primary/15 text-neutral-900 dark:border-emerald-400/45 dark:bg-emerald-500/20 dark:text-white"
							}`}
						>
							{props.showTagIcon !== false &&
								(option.imgSrc ? (
									<img
										src={option.imgSrc}
										alt={option.label}
										className="size-5 shrink-0 rounded-full object-cover"
									/>
								) : option.icon ? (
									<span className="flex shrink-0 items-center">
										{option.icon}
									</span>
								) : (
									<span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[10px] font-bold">
										{option.label[0]}
									</span>
								))}

							<span className="min-w-0 leading-tight">
								<span className="block max-w-[16ch] truncate font-semibold">
									{option.label}
								</span>
								{option.categoryLabel && (
									<span className="block max-w-[16ch] truncate text-[10px] text-neutral-500 dark:text-neutral-300">
										{option.categoryLabel}
									</span>
								)}
							</span>

							{!isFixed && (
								<button
									type="button"
									aria-label={`${option.label}を削除`}
									onClick={(e) => {
										e.stopPropagation();
										removeOption(index);
									}}
									className="ml-0.5 flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-black/10 dark:hover:bg-white/20"
								>
									<X className="size-3" />
								</button>
							)}

							{isUnavailable && (
								<X
									className="pointer-events-none absolute top-1/2 left-1/2 size-7 -translate-x-1/2 -translate-y-1/2 text-warning"
									aria-label="このタブでは無効なフィルター"
								/>
							)}
						</span>
					);
				})}

				{hiddenTagCount > 0 && (
					<span className="rounded-full bg-black/8 px-2 py-0.5 text-xs font-semibold text-neutral-600 dark:bg-white/12 dark:text-neutral-300">
						+{hiddenTagCount}
					</span>
				)}

				<input
					ref={inputRef}
					type="text"
					value={query}
					aria-label={props.textFieldLabel ?? "検索ワードを入力"}
					placeholder={
						props.inputValues.length === 0
							? (props.textFieldPlaceholder ??
								"キーワードを選択か、入力後に「Enter」でタグが表示。")
							: "さらに絞り込む..."
					}
					onFocus={() => {
						setIsFocused(true);
						props.setInProgressInput?.(true);
					}}
					onChange={(e) => setQuery(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === "Enter" && query.trim() !== "") {
							e.preventDefault();
							addOption(query.trim());
						} else if (
							e.key === "Backspace" &&
							query === "" &&
							props.inputValues.length > 0
						) {
							removeOption(props.inputValues.length - 1);
						} else if (e.key === "Escape") {
							setIsFocused(false);
							props.setInProgressInput?.(false);
							inputRef.current?.blur();
						}
					}}
					className="min-w-[120px] flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
				/>

				{(query !== "" || props.inputValues.length > 0) && (
					<button
						type="button"
						aria-label="検索をクリア"
						onClick={(e) => {
							e.stopPropagation();
							setQuery("");
							const fixedOnly = props.inputValues.filter((v) =>
								props.fixedOptionValues?.includes(v.value),
							);
							commitValues(fixedOnly);
						}}
						className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-400 transition hover:bg-black/10 hover:text-neutral-700 dark:hover:bg-white/15 dark:hover:text-white"
					>
						<X className="size-3.5" />
					</button>
				)}
			</div>

			{isFocused && groupedOptions.length > 0 && (
				<div
					role="listbox"
					className="glass-popover absolute inset-x-0 top-full z-50 mt-2 max-h-[60vh] overflow-y-auto rounded-3xl p-2"
				>
					{groupedOptions.map(([group, items]) => (
						<div key={group} className="mb-2 last:mb-0">
							<div className="sticky -top-2 z-10 mb-1.5 rounded-xl bg-emerald-50/95 px-3 py-1 text-xs font-bold text-primary backdrop-blur-md dark:bg-emerald-950/95 dark:text-emerald-300">
								{group}
							</div>
							<div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:grid-cols-3">
								{items.slice(0, 60).map((option) => (
									<button
										key={`${option.categoryId}-${option.value}-${option.label}`}
										type="button"
										onMouseDown={(e) => {
											e.preventDefault();
											addOption(option);
										}}
										className="flex cursor-pointer items-center gap-2 rounded-full border border-black/10 bg-white/55 px-2.5 py-1.5 text-left text-xs font-medium transition hover:border-primary/50 hover:bg-primary/10 dark:border-white/12 dark:bg-white/8 dark:hover:border-emerald-400/50 dark:hover:bg-emerald-500/20"
									>
										{props.showTagIcon !== false &&
											(option.imgSrc ? (
												<img
													src={option.imgSrc}
													alt={option.label}
													className="size-6 shrink-0 rounded-full object-cover"
												/>
											) : option.icon ? (
												<span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-black/5 dark:bg-white/10">
													{option.icon}
												</span>
											) : (
												<span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary/25 text-[11px] font-bold">
													{option.label[0]}
												</span>
											))}
										<span className="truncate">{option.label}</span>
									</button>
								))}
							</div>
						</div>
					))}
				</div>
			)}
		</div>
	);
}
