import type { Dispatch, SetStateAction } from "react";
import type { MultiSearchBarSearchSuggestion } from "@/components/Navbar/SearchBar/MultiSearchBar";
import type { InputValue } from "@/components/Navbar/SearchBar/SearchBar";

type SearchBarExternalChipProps = {
	ids: Array<string>;
	searchSuggestion: MultiSearchBarSearchSuggestion[];
	setInputValue: Dispatch<SetStateAction<InputValue[]>>;
	onClick: () => void;
};

export default function searchBarExternalChip({
	ids,
	searchSuggestion,
	setInputValue,
	onClick,
}: SearchBarExternalChipProps) {
	const handleChipClick = (id: string) => {
		const suggestion = searchSuggestion.find(
			(item) => item.value === id || item.label === id,
		);

		if (suggestion) {
			const value: InputValue = {
				...suggestion,
				createdAt: new Date(),
				sort: suggestion.sort || 99,
			};

			setInputValue([value]);
		}

		onClick();
	};

	return (
		<div className="mx-auto flex flex-wrap items-center justify-center gap-2 py-2">
			{ids.map((id) => {
				const r = searchSuggestion.find((item) => item.value === id);
				const label = r?.label ?? "?";
				const imgSrc = r?.imgSrc;
				return (
					<button
						key={id}
						type="button"
						onClick={() => handleChipClick(id)}
						className="glass-subtle inline-flex max-w-full cursor-pointer items-center gap-2 rounded-full border border-primary/40 px-3 py-1 text-xs font-semibold text-neutral-900 transition hover:scale-105 hover:border-primary hover:bg-primary/15 dark:border-emerald-400/40 dark:text-white dark:hover:bg-emerald-500/20"
					>
						{imgSrc ? (
							<img
								alt={label}
								src={imgSrc}
								className="size-5 shrink-0 rounded-full object-cover"
							/>
						) : (
							<span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[10px] font-bold">
								{label[0]}
							</span>
						)}
						<span className="truncate">{label}</span>
					</button>
				);
			})}
		</div>
	);
}
