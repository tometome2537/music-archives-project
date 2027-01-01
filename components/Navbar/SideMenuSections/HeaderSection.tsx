import Image from "next/image";

interface HeaderSectionProps {
	onClose: () => void;
}

export function HeaderSection({ onClose }: HeaderSectionProps) {
	return (
		<div className="px-2">
			<button
				type="button"
				onClick={onClose}
				className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<Image
					src="/icon_border_radius.png"
					alt="ぷらそにかアーカイブスロゴ"
					width={40}
					height={40}
					className="shrink-0 rounded-xl"
				/>
				<div className="min-w-0">
					<div className="font-bold">ぷらそにかアーカイブス</div>
					<div className="text-xs text-neutral-500 dark:text-neutral-400">
						当サイトはぷらそにかファンが制作しました。
					</div>
				</div>
			</button>
		</div>
	);
}
