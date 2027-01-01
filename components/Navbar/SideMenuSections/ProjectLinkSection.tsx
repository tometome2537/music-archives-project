import XIcon from "@/icon/XIcon";
import YouTubeIcon from "@/icon/YouTubeIcon";

export function ProjectLinkSection() {
	return (
		<div className="space-y-0.5 px-2">
			<a
				href="https://m.youtube.com/@MusicArchPJ/playlists?view=1&sort=lad&flow=grid"
				target="_blank"
				rel="noreferrer"
				className="flex items-start gap-3 rounded-2xl px-3 py-2.5 text-sm transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<YouTubeIcon className="mt-0.5 size-5 shrink-0 text-[#ec2c2e]" />
				<div>
					<div className="font-medium">YouTubeプレイリスト</div>
					<div className="text-xs text-neutral-500 dark:text-neutral-400">
						ぷらそにかに関するプレイリスト
					</div>
				</div>
			</a>

			<a
				href="https://x.com/MusicArchPJ"
				target="_blank"
				rel="noreferrer"
				className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<XIcon className="size-5 shrink-0 text-neutral-900 dark:text-neutral-100" />
				<span>サイト運営 𝕏 アカウント</span>
			</a>
		</div>
	);
}
