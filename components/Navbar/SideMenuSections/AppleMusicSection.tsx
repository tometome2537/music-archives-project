import { useEffect } from "react";
import { useAppleMusic } from "@/contexts/AppleMusicContext";
import AppleMusicIcon from "@/icon/AppleMusicIcon";

interface AppleMusicSectionProps {
	setMenu: (value: boolean) => void;
}

export function AppleMusicSection({ setMenu }: AppleMusicSectionProps) {
	const musicKit = useAppleMusic();

	useEffect(() => {
		if (!musicKit.isReady || !musicKit.instance) return;

		if (musicKit.isAuthorizationStatusDidChange) {
			setMenu(false);
			musicKit.isAuthorizationStatusDidChange = false;
		}
	}, [musicKit, setMenu]);

	return (
		<div className="px-2">
			{musicKit.instance?.isAuthorized ? (
				<button
					type="button"
					onClick={() => musicKit.instance?.unauthorize()}
					className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
				>
					<AppleMusicIcon className="size-5 shrink-0" />
					<span>Apple Music ログアウト</span>
				</button>
			) : (
				<button
					type="button"
					onClick={() => musicKit.instance?.authorize()}
					className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
				>
					<AppleMusicIcon className="size-5 shrink-0" />
					<span>Apple Music ログイン</span>
				</button>
			)}
			{musicKit.instance?.previewOnly && (
				<p className="px-3 pb-1 text-xs text-amber-600 dark:text-amber-400">
					注意 サブスクに未加入です
				</p>
			)}
		</div>
	);
}
