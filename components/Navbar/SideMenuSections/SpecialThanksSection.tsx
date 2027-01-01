import { Star } from "lucide-react";
import Image from "next/image";

interface SpecialThanksSectionProps {
	onClose: () => void;
}

export function SpecialThanksSection({ onClose }: SpecialThanksSectionProps) {
	return (
		<div className="space-y-0.5 px-2">
			<button
				type="button"
				onClick={onClose}
				className="w-full cursor-pointer rounded-2xl px-3 py-2 text-left text-base font-bold transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				Special Thanks
			</button>

			<a
				href="https://sssapi.app"
				target="_blank"
				rel="noreferrer"
				className="flex items-start gap-3 rounded-2xl px-3 py-2.5 text-sm transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<Image
					src="/sssapi_logo.png"
					alt="SSSAPI ロゴ"
					width={25}
					height={25}
					className="mt-0.5 shrink-0 rounded-md"
				/>
				<div>
					<div className="font-medium">SSSAPI</div>
					<div className="mt-0.5 whitespace-pre-line text-xs text-neutral-500 dark:text-neutral-400">
						{
							"当サイトではSSSAPI様のサービスを利用させていただいています。\nここに感謝の意を表します。"
						}
					</div>
				</div>
			</a>

			<button
				type="button"
				onClick={onClose}
				className="flex w-full cursor-pointer items-start gap-3 rounded-2xl px-3 py-2.5 text-left text-sm transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<Star className="mt-0.5 size-5 shrink-0 fill-yellow-400 text-yellow-400" />
				<div className="whitespace-pre-line text-xs text-neutral-500 dark:text-neutral-400">
					{
						"その他情報提供・バグ報告してくださった方々\n本当にありがとうございます。"
					}
				</div>
			</button>
		</div>
	);
}
