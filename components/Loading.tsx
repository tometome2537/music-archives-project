export default function Loading() {
	return (
		<div className="flex h-full w-full items-center justify-center p-4">
			<div
				role="status"
				aria-label="読み込み中"
				className="size-10 animate-spin rounded-full border-4 border-primary/25 border-t-primary dark:border-emerald-400/25 dark:border-t-emerald-400"
			/>
		</div>
	);
}
