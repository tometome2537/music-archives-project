import { FileText, Laptop, ShieldCheck } from "lucide-react";

export function LegalSection() {
	return (
		<div className="space-y-0.5 px-2">
			<a
				href="/license"
				target="_blank"
				rel="noreferrer"
				className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<Laptop className="size-5 shrink-0 text-[#a552f2]" />
				<span>ライセンス情報</span>
			</a>

			<a
				href="/tos"
				target="_blank"
				rel="noreferrer"
				className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<FileText className="size-5 shrink-0 text-[#a552f2]" />
				<span>利用規約</span>
			</a>

			<a
				href="/policy"
				target="_blank"
				rel="noreferrer"
				className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<ShieldCheck className="size-5 shrink-0 text-[#a552f2]" />
				<span>プライバシーポリシー</span>
			</a>
		</div>
	);
}
