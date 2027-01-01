import DevBoxIcon from "@/icon/DevBoxIcon";
import DiscordIcon from "@/icon/DiscordIcon";

export function BetaSiteLinkSection() {
	return (
		<div className="space-y-0.5 px-2">
			<a
				href="https://discord.com/invite/mEsfSKFueq"
				target="_blank"
				rel="noreferrer"
				className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<DiscordIcon className="size-5 shrink-0 text-[#5865F2] dark:text-[#7c99ff]" />
				<span>アーカイブスサーバー</span>
			</a>

			<a
				href="https://beta-music-archives-project.vercel.app"
				target="_blank"
				rel="noreferrer"
				className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
			>
				<DevBoxIcon className="size-5 shrink-0 text-[#032eeb] dark:text-[#5785e2]" />
				<span>β版 アーカイブス</span>
			</a>
		</div>
	);
}
