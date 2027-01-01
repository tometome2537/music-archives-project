"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { type Dispatch, type SetStateAction, useState } from "react";
import SearchBar, {
	type AdditionalSearchSuggestions,
	type InputValue,
	type SearchSuggestion,
} from "@/components/Navbar/SearchBar/SearchBar";

export interface LimitedSearchProps {
	searchSuggestions?: MultiSearchBarSearchSuggestion[];
	fixedOptionValues?: string[];
	availableCategoryIds?: string[];
	textSuggestionCategory?: AdditionalSearchSuggestions[];
	dateSuggestionCategory?: AdditionalSearchSuggestions[];
	showTagIcon?: boolean;
	showTagCount?: number;
	inputValue: InputValue[];
	setInputValue: Dispatch<SetStateAction<InputValue[]>>;
	textFieldLabel?: string;
	categoryId: string;
	onChange?: () => void;
	setInProgressInput?: Dispatch<SetStateAction<boolean>>;
}

const LimitedSearch: React.FC<LimitedSearchProps> = ({
	searchSuggestions,
	fixedOptionValues,
	availableCategoryIds,
	textSuggestionCategory,
	dateSuggestionCategory,
	showTagIcon,
	showTagCount,
	inputValue,
	setInputValue,
	textFieldLabel,
	categoryId,
	onChange,
	setInProgressInput,
}) => {
	const filteredInputValues = inputValue.filter(
		(x) => x.categoryId === categoryId,
	);
	const handleSetInputValues = (values: InputValue[]) => {
		setInputValue([
			...inputValue.filter((x) => x.categoryId !== categoryId),
			...values,
		]);
	};
	const deepCutSuggestions: MultiSearchBarSearchSuggestion[] = JSON.parse(
		JSON.stringify(searchSuggestions ?? []),
	);
	const limitSearchSuggestion = deepCutSuggestions.filter(
		(item: MultiSearchBarSearchSuggestion) => {
			if (item.categoryId === categoryId) {
				if (item.categoryLabelSecond) {
					item.categoryLabel = item.categoryLabelSecond;
				}
				return true;
			}
			return false;
		},
	);

	return (
		<SearchBar
			textFieldLabel={textFieldLabel}
			textFieldPlaceholder={
				"キーワードを入力し、候補の中から該当する選択肢をタップ"
			}
			showTagIcon={showTagIcon}
			showTagCount={showTagCount}
			availableCategoryIds={availableCategoryIds}
			textSuggestionCategory={textSuggestionCategory}
			dateSuggestionCategory={dateSuggestionCategory}
			inputValues={filteredInputValues}
			setInputValues={handleSetInputValues}
			searchSuggestions={limitSearchSuggestion}
			fixedOptionValues={fixedOptionValues}
			onChange={onChange}
			setInProgressInput={setInProgressInput}
		/>
	);
};

export interface MultiSearchBarSearchSuggestion extends SearchSuggestion {
	categoryLabelSecond?: string;
}

type MultiSearchBarSearchBarProps = {
	inputValue: InputValue[];
	setInputValue: Dispatch<SetStateAction<InputValue[]>>;
	searchSuggestion?: MultiSearchBarSearchSuggestion[];
	fixedOptionValues?: string[];
	availableCategoryIds?: string[];
	textSuggestionCategory?: AdditionalSearchSuggestions[];
	dateSuggestionCategory?: AdditionalSearchSuggestions[];
	limitSearchCategory?: AdditionalSearchSuggestions[];
	searchOnChange?: () => void;
	setInProgressInput?: Dispatch<SetStateAction<boolean>>;
	showTagIcon?: boolean;
	showTagCount?: number;
	style?: React.CSSProperties;
};

export default function MultiSearchBar(props: MultiSearchBarSearchBarProps) {
	const [isOpen, setIsOpen] = useState<boolean>(false);

	return (
		<div style={props.style}>
			<SearchBar
				inputValues={props.inputValue}
				availableCategoryIds={props.availableCategoryIds}
				textSuggestionCategory={props.textSuggestionCategory}
				dateSuggestionCategory={props.dateSuggestionCategory}
				showTagIcon={props.showTagIcon}
				showTagCount={props.showTagCount}
				setInputValues={props.setInputValue}
				searchSuggestions={props.searchSuggestion}
				fixedOptionValues={props.fixedOptionValues}
				onChange={props.searchOnChange}
				setInProgressInput={props.setInProgressInput}
			/>

			{props.limitSearchCategory && props.limitSearchCategory.length !== 0 && (
				<div className="mt-1 flex items-center">
					<button
						type="button"
						className="inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1 text-xs font-medium text-neutral-600 transition hover:bg-black/5 dark:text-neutral-300 dark:hover:bg-white/10"
						onClick={() => setIsOpen(!isOpen)}
					>
						<span>{isOpen ? "閉じる" : "開く"}</span>
						{isOpen ? (
							<ChevronUp className="size-3.5" />
						) : (
							<ChevronDown className="size-3.5" />
						)}
					</button>
				</div>
			)}

			{isOpen &&
				props.limitSearchCategory &&
				props.limitSearchCategory.length !== 0 && (
					<div className="mt-2 space-y-2">
						{props.limitSearchCategory.map((v) => (
							<LimitedSearch
								key={v.categoryId}
								textFieldLabel={v.categoryLabel}
								searchSuggestions={props.searchSuggestion}
								fixedOptionValues={props.fixedOptionValues}
								showTagIcon={props.showTagIcon}
								showTagCount={props.showTagCount}
								inputValue={props.inputValue}
								setInputValue={props.setInputValue}
								categoryId={v.categoryId}
								onChange={() =>
									props.setInputValue((prev) =>
										[...prev].sort((a, b) => b.sort - a.sort),
									)
								}
							/>
						))}
					</div>
				)}
		</div>
	);
}
