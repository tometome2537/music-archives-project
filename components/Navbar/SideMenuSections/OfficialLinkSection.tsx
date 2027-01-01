import { Home } from "lucide-react";
import InstagramIcon from "@/icon/InstagramIcon";
import TikTokIcon from "@/icon/TikTokIcon";
import XIcon from "@/icon/XIcon";
import YouTubeIcon from "@/icon/YouTubeIcon";

export function OfficialLinkSection() {
	return (
		<div className="space-y-0.5 px-2">
			<a
				href="https://m.youtube.com/@plusonica"
				target="_blank"
				rel="noreferrer"
				className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<YouTubeIcon className="size-5 shrink-0 text-[#ec2c2e]" />
				<span>ぷらそにか公式 YouTube</span>
			</a>

			<a
				href="https://x.com/plusonica"
				target="_blank"
				rel="noreferrer"
				className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<XIcon className="size-5 shrink-0 text-neutral-900 dark:text-neutral-100" />
				<span>ぷらそにか公式 𝕏</span>
			</a>

			<a
				href="https://www.instagram.com/plusonica/"
				target="_blank"
				rel="noreferrer"
				className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<InstagramIcon className="size-5 shrink-0 text-[#FF0069]" />
				<span>ぷらそにか公式 Instagram</span>
			</a>

			<a
				href="https://www.tiktok.com/@plusonica_official"
				target="_blank"
				rel="noreferrer"
				className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<TikTokIcon className="size-5 shrink-0 text-neutral-900 dark:text-neutral-100" />
				<span>ぷらそにか公式 TikTok</span>
			</a>

			<a
				href="https://plusonica.com"
				target="_blank"
				rel="noreferrer"
				className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<Home className="size-5 shrink-0 text-primary dark:text-emerald-400" />
				<span>ぷらそにか公式 ホームページ</span>
			</a>
		</div>
	);
}
