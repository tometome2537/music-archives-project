"use client";

import dayjs from "dayjs";
import "dayjs/locale/ja";
import type { JSX } from "react";

type MyDatePickerProps = {
	id: string;
	label: string;
	error?: boolean | undefined;
	helperText?: string | undefined;
	defaultValue?: dayjs.Dayjs | undefined;
	value: dayjs.Dayjs | null;
	setValue: (value: dayjs.Dayjs | null) => void;
	disabled?: boolean;
};

export const DatePicker: React.FC<MyDatePickerProps> = ({
	id,
	label,
	error,
	helperText,
	value,
	setValue,
	defaultValue,
	disabled,
}): JSX.Element => {
	dayjs.locale("ja");

	const formattedValue = value
		? value.format("YYYY-MM-DD")
		: defaultValue
			? defaultValue.format("YYYY-MM-DD")
			: "";

	return (
		<div className="my-2 w-full">
			<label
				htmlFor={id}
				className="mb-1.5 block text-xs font-semibold text-neutral-600 dark:text-neutral-300"
			>
				{label}
			</label>
			<input
				id={id}
				type="date"
				value={formattedValue}
				disabled={disabled}
				onChange={(e) => {
					const raw = e.target.value;
					setValue(raw ? dayjs(raw) : null);
				}}
				className={`glass-subtle w-full rounded-2xl px-4 py-2.5 text-sm outline-none transition focus:ring-2 focus:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-50 ${
					error ? "border-error focus:ring-error/50" : ""
				}`}
			/>
			{helperText && (
				<p
					className={`mt-1 text-xs ${
						error ? "text-error" : "text-neutral-500 dark:text-neutral-400"
					}`}
				>
					{helperText}
				</p>
			)}
		</div>
	);
};
