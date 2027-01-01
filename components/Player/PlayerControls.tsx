import { Check, ChevronDown, Loader2, Plus, Repeat } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { GlassButton, GlassTabs } from "@/components/liquid-glass";
import { useAppleMusic } from "@/contexts/AppleMusicContext";
import AppleMusicIcon from "@/icon/AppleMusicIcon";
import YouTubeIcon from "@/icon/YouTubeIcon";
import { type PlayerItem, PlayerType } from "./types";

type PlayerControlsProps = {
	isFullscreen: boolean;
	setIsFullscreen: (value: boolean) => void;
	playerType?: PlayerType;
	playerItem: PlayerItem;
	title?: string;
	repeat: boolean;
	setRepeat: (value: boolean) => void;
	width: number;
	isAudio: boolean;
	setIsAudio: (value: boolean) => void;
};

export default function PlayerControls({
	isFullscreen,
	setIsFullscreen,
	playerType,
	playerItem,
	title,
	repeat,
	setRepeat,
	width,
	isAudio,
	setIsAudio,
}: PlayerControlsProps) {
	const musicKit = useAppleMusic();
	const [addingToLibrary, setAddingToLibrary] = useState(false);
	const [addedCatalogIds, setAddedCatalogIds] = useState<Set<string>>(
		() => new Set(),
	);
	const [feedback, setFeedback] = useState<{
		open: boolean;
		message: string;
		severity: "success" | "error";
	}>({ open: false, message: "", severity: "success" });

	useEffect(() => {
		if (!feedback.open) return;
		const timer = setTimeout(
			() => setFeedback((prev) => ({ ...prev, open: false })),
			3000,
		);
		return () => clearTimeout(timer);
	}, [feedback.open]);

	if (!isFullscreen) return null;

	const catalogId = playerItem.catalogId;
	const isAlreadyInLibrary = Boolean(
		playerItem.isLibrary || (catalogId && addedCatalogIds.has(catalogId)),
	);
	const canAddToLibrary = Boolean(
		playerType === PlayerType.AppleMusic &&
			musicKit.instance?.isAuthorized &&
			!musicKit.instance?.previewOnly &&
			catalogId,
	);

	const handleAddToLibrary = async () => {
		const instance = musicKit.instance;
		if (!instance || !catalogId || addingToLibrary || isAlreadyInLibrary) {
			return;
		}
		setAddingToLibrary(true);
		try {
			await instance.api.music(
				"/v1/me/library",
				{ "ids[songs]": catalogId },
				{ fetchOptions: { method: "POST" } },
			);
			setAddedCatalogIds((prev) => {
				const next = new Set(prev);
				next.add(catalogId);
				return next;
			});
			setFeedback({
				open: true,
				message: `「${playerItem.title ?? "楽曲"}」をライブラリに追加しました`,
				severity: "success",
			});
		} catch (err) {
			console.error("Failed to add song to Apple Music library:", err);
			setFeedback({
				open: true,
				message: "ライブラリへの追加に失敗しました",
				severity: "error",
			});
		} finally {
			setAddingToLibrary(false);
		}
	};

	return (
		<div
			className="mx-auto flex max-w-full shrink-0 items-center gap-2 px-2 py-2"
			style={{ width }}
		>
			<GlassButton
				size="sm"
				className="size-10 !px-0"
				onClick={() => setIsFullscreen(false)}
				aria-label="プレイヤーを縮小"
			>
				<ChevronDown className="size-5" />
			</GlassButton>

			{playerType === PlayerType.YouTube && (
				<>
					<GlassButton asChild size="sm" className="size-9 !px-0">
						<a
							href={`https://m.youtube.com/watch?v=${playerItem.mediaId}`}
							target="_blank"
							rel="noreferrer"
							aria-label="YouTubeで開く"
						>
							<YouTubeIcon className="size-4 text-[#ec2c2e]" />
						</a>
					</GlassButton>
					<GlassButton asChild size="sm" className="size-9 !px-0">
						<a
							href={`https://music.youtube.com/watch?v=${playerItem.mediaId}`}
							target="_blank"
							rel="noreferrer"
							aria-label="YouTube Musicで開く"
						>
							<Image
								src="/ytm.png"
								alt="YouTube Music リンク"
								width={18}
								height={18}
							/>
						</a>
					</GlassButton>

					{playerItem.audioId &&
					playerItem.mediaId &&
					playerItem.audioId !== playerItem.mediaId ? (
						<div className="ml-1">
							<GlassTabs
								aria-label="再生モード切り替え"
								size="sm"
								value={isAudio ? "audio" : "video"}
								onValueChange={(v) => setIsAudio(v === "audio")}
								options={[
									{ value: "audio", label: "音声" },
									{ value: "video", label: "動画" },
								]}
							/>
						</div>
					) : null}
				</>
			)}

			{playerType === PlayerType.AppleMusic && (
				<>
					<GlassButton asChild size="sm" className="size-9 !px-0">
						<a
							href={
								playerItem.url ||
								`https://music.apple.com/jp/search?term=${encodeURIComponent(
									title ?? "",
								)}`
							}
							target="_blank"
							rel="noopener noreferrer"
							aria-label="Apple Musicで開く"
						>
							<AppleMusicIcon className="size-4" />
						</a>
					</GlassButton>

					{canAddToLibrary && (
						<GlassButton
							size="sm"
							className="size-9 !px-0"
							onClick={handleAddToLibrary}
							disabled={addingToLibrary || isAlreadyInLibrary}
							title={
								isAlreadyInLibrary ? "ライブラリに追加済み" : "ライブラリに追加"
							}
							aria-label={
								isAlreadyInLibrary ? "ライブラリに追加済み" : "ライブラリに追加"
							}
						>
							{addingToLibrary ? (
								<Loader2 className="size-4 animate-spin" />
							) : isAlreadyInLibrary ? (
								<Check className="size-4 text-primary dark:text-emerald-400" />
							) : (
								<Plus className="size-4" />
							)}
						</GlassButton>
					)}
				</>
			)}

			<div className="flex-1" />

			<GlassButton
				size="sm"
				className="size-9 !px-0"
				onClick={() => setRepeat(!repeat)}
				aria-label="リピート切り替え"
			>
				<Repeat
					className={`size-4 ${
						repeat ? "text-primary dark:text-emerald-400" : ""
					}`}
				/>
			</GlassButton>

			{feedback.open && (
				<div
					role="status"
					className={`fixed bottom-20 left-1/2 z-[2000] -translate-x-1/2 rounded-full px-4 py-2 text-sm font-semibold text-white shadow-xl backdrop-blur-md ${
						feedback.severity === "success" ? "bg-primary/90" : "bg-error/90"
					}`}
				>
					{feedback.message}
				</div>
			)}
		</div>
	);
}
