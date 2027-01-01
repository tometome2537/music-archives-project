interface CopyrightSectionProps {
	onClose: () => void;
	version: string;
}

export function CopyrightSection({ onClose, version }: CopyrightSectionProps) {
	return (
		<div className="px-2">
			<button
				type="button"
				onClick={onClose}
				className="w-full cursor-pointer rounded-2xl px-3 py-2.5 text-left text-xs leading-relaxed whitespace-pre-line text-neutral-500 transition hover:bg-black/5 dark:text-neutral-400 dark:hover:bg-white/10"
			>
				{`当サイトはファン制作の非公式サイトです。\n使用している画像の著作権および商標権、その他知的財産権は、\n当該コンテンツの提供元に帰属します。\n\n以下は当サイト独自の内容に関するものです。\nCopyright © 2027 ミュージックアーカイブスプロジェクト v${version}`}
			</button>
		</div>
	);
}
