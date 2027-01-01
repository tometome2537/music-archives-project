"use client";

import {
	AlertTriangle,
	Check,
	Link as LinkIcon,
	ListMusic,
	Loader2,
	Play,
	X,
} from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { GlassButton } from "@/components/liquid-glass";
import {
	GlassDialog,
	GlassDialogContent,
	GlassDialogFooter,
	GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { useAppleMusic } from "@/contexts/AppleMusicContext";
import AppleMusicIcon from "@/icon/AppleMusicIcon";

const WELCOME_MODAL_STORAGE_KEY = "welcome";
const WELCOME_MODAL_VERSION: string = "2026/12/28";

const APPLE_MUSIC_FEATURES = [
	{
		icon: ListMusic,
		title: "「Apple Music」タブが解放",
		description:
			"メンバーや関連アーティストの楽曲検索、あなたのライブラリ閲覧がサイト内で利用できます。",
	},
	{
		icon: Play,
		title: "サイト内プレイヤーでそのまま再生",
		description:
			"ページを移動せずApple Musicの楽曲を直接再生したり、お気に入りをライブラリへ追加できます。",
	},
	{
		icon: LinkIcon,
		title: "リンク集からダイレクトに楽曲へ",
		description:
			"メンバーのリンク集にあるApple Musicボタンから、そのままアプリ内でディスコグラフィを開けます。",
	},
] as const;

function hasSeenWelcomeModal(): boolean {
	try {
		return (
			window.localStorage.getItem(WELCOME_MODAL_STORAGE_KEY) ===
			WELCOME_MODAL_VERSION
		);
	} catch {
		return false;
	}
}

function markWelcomeModalSeen(): void {
	try {
		window.localStorage.setItem(
			WELCOME_MODAL_STORAGE_KEY,
			WELCOME_MODAL_VERSION,
		);
	} catch {
		// プライベートブラウジング等でlocalStorageが利用できない場合は無視
	}
}

type WelcomeModalProps = {
	onNavigateToAppleMusic?: () => void;
};

export default function WelcomeModal({
	onNavigateToAppleMusic,
}: WelcomeModalProps) {
	const musicKit = useAppleMusic();
	const [open, setOpen] = useState(false);
	const [isAuthorizing, setIsAuthorizing] = useState(false);
	const [hasSignedIn, setHasSignedIn] = useState(false);
	const [authError, setAuthError] = useState<string | null>(null);

	useEffect(() => {
		if (typeof window === "undefined") return;
		if (!hasSeenWelcomeModal()) {
			setOpen(true);
		}
	}, []);

	useEffect(() => {
		if (!musicKit.instance?.isAuthorized) return;
		markWelcomeModalSeen();
		if (isAuthorizing) {
			setHasSignedIn(true);
			setIsAuthorizing(false);
		} else if (!hasSignedIn) {
			setOpen(false);
		}
	}, [musicKit.instance?.isAuthorized, isAuthorizing, hasSignedIn]);

	const handleClose = useCallback(() => {
		markWelcomeModalSeen();
		setOpen(false);
	}, []);

	const handleNavigateToAppleMusic = useCallback(() => {
		markWelcomeModalSeen();
		setOpen(false);
		onNavigateToAppleMusic?.();
	}, [onNavigateToAppleMusic]);

	const handleAppleMusicSignIn = useCallback(async () => {
		if (!musicKit.instance) return;
		setAuthError(null);
		setIsAuthorizing(true);
		try {
			await musicKit.instance.authorize();
			if (musicKit.instance.isAuthorized) {
				markWelcomeModalSeen();
				setHasSignedIn(true);
			}
		} catch {
			setAuthError(
				"Apple Musicへのサインインを完了できませんでした。もう一度お試しください。",
			);
		} finally {
			setIsAuthorizing(false);
		}
	}, [musicKit.instance]);

	const canSignIn = musicKit.isReady && Boolean(musicKit.instance);

	return (
		<GlassDialog
			open={open}
			onOpenChange={(nextOpen) => {
				if (!nextOpen) handleClose();
			}}
		>
			<GlassDialogContent className="w-[min(34rem,calc(100%-2rem))] max-h-[90dvh] overflow-y-auto p-6">
				<div className="relative flex items-center gap-3.5 pr-9">
					<button
						type="button"
						aria-label="閉じる"
						onClick={handleClose}
						className="absolute -top-1 -right-1 flex size-8 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition hover:bg-black/5 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
					>
						<X className="size-4" />
					</button>

					<div className="size-13 shrink-0 overflow-hidden rounded-2xl shadow-md">
						<Image
							src="/icon_border_radius.png"
							alt="ぷらそにかアーカイブス"
							width={52}
							height={52}
							priority
						/>
					</div>
					<div>
						<GlassDialogTitle className="text-lg font-bold leading-snug">
							ぷらそにかアーカイブスへようこそ！
						</GlassDialogTitle>
						<p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300 sm:text-sm">
							ぷらそにかの動画やメンバーの音楽をまとめて探せるファン制作アーカイブサイトです。
						</p>
					</div>
				</div>

				<div className="mt-2">
					{hasSignedIn ? (
						<div className="glass-subtle rounded-2xl p-5 text-center">
							<div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-primary text-white shadow-md">
								<Check className="size-6" />
							</div>
							<p className="text-base font-bold">
								Apple Music にサインインしました！
							</p>
							<p className="mt-1.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
								「Apple
								Music」タブが解放されました。メンバーやアーティストの楽曲をサイト内プレイヤーでそのまま楽しめます。
							</p>
							{musicKit.instance?.previewOnly && (
								<p className="mt-2.5 text-xs text-neutral-500 dark:text-neutral-400">
									※ Apple Music
									サブスクリプションに未加入のため、試聴再生となります。
								</p>
							)}
						</div>
					) : (
						<>
							<div className="glass-subtle rounded-2xl p-4">
								<div className="mb-3 flex items-center gap-2">
									<AppleMusicIcon className="size-5.5" />
									<p className="text-sm font-bold sm:text-base">
										Apple Music にサインインして機能を拡張
									</p>
								</div>

								<div className="space-y-3">
									{APPLE_MUSIC_FEATURES.map((feature) => {
										const Icon = feature.icon;
										return (
											<div
												key={feature.title}
												className="flex items-start gap-3"
											>
												<div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-black/8 text-neutral-900 dark:bg-white/12 dark:text-white">
													<Icon className="size-4" />
												</div>
												<div>
													<p className="text-sm font-semibold">
														{feature.title}
													</p>
													<p className="mt-0.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
														{feature.description}
													</p>
												</div>
											</div>
										);
									})}
								</div>
							</div>

							{(authError || musicKit.error) && (
								<div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-neutral-800 dark:text-amber-100">
									<AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
									<span>
										{authError ??
											"現在Apple Musicの初期化に失敗しました。後から左上のメニューよりサインインをお試しください。"}
									</span>
								</div>
							)}

							<p className="mt-3 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
								※ サインインは後から左上のメニューからも行えます。Apple Music
								のサブスクリプションに未加入の場合は試聴再生となります。
							</p>
						</>
					)}
				</div>

				<GlassDialogFooter stack className="mt-2 flex-col gap-2">
					{hasSignedIn ? (
						<>
							<GlassButton
								material="tinted"
								size="lg"
								className="w-full bg-primary text-white"
								icon={<AppleMusicIcon className="size-4" />}
								iconPosition="start"
								onClick={handleNavigateToAppleMusic}
							>
								Apple Music タブへ移動
							</GlassButton>
							<GlassButton size="md" className="w-full" onClick={handleClose}>
								このまま閉じる
							</GlassButton>
						</>
					) : (
						<>
							<GlassButton
								material="tinted"
								size="lg"
								className="w-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
								disabled={!canSignIn || isAuthorizing}
								icon={
									isAuthorizing || (!musicKit.isReady && !musicKit.error) ? (
										<Loader2 className="size-4 animate-spin" />
									) : (
										<AppleMusicIcon className="size-4" />
									)
								}
								iconPosition="start"
								onClick={handleAppleMusicSignIn}
							>
								{isAuthorizing
									? "サインイン中..."
									: !musicKit.isReady && !musicKit.error
										? "Apple Music を準備中..."
										: "Apple Music にサインイン"}
							</GlassButton>
							<GlassButton size="md" className="w-full" onClick={handleClose}>
								サインインせずに始める
							</GlassButton>
						</>
					)}
				</GlassDialogFooter>
			</GlassDialogContent>
		</GlassDialog>
	);
}
