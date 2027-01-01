import { AudioLines, Check, Loader2, Plus } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import { useEffect, useState } from "react";
import { GlassButton } from "@/components/liquid-glass";
import Thumbnail from "@/components/Thumbnail";
import { useAppleMusic } from "@/contexts/AppleMusicContext";
import {
	type PlayerItem,
	PlayerType,
	type PlayerPlaylist as PlaylistType,
} from "./types";

type PlayerPlaylistProps = {
	isFullscreen: boolean;
	isMobile: boolean;
	playerPlaylist?: PlaylistType;
	currentMediaId?: string;
	currentQueueIndex?: number;
	setPlayerItem: Dispatch<SetStateAction<PlayerItem | undefined>>;
};

function formatDuration(seconds: number | undefined): string {
	if (!seconds || !Number.isFinite(seconds)) return "";
	const mins = Math.floor(seconds / 60);
	const secs = Math.floor(seconds % 60);
	return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function PlayerPlaylist({
	isFullscreen,
	isMobile,
	playerPlaylist,
	currentMediaId,
	currentQueueIndex,
	setPlayerItem,
}: PlayerPlaylistProps) {
	const musicKit = useAppleMusic();
	const [addingIds, setAddingIds] = useState<Set<string>>(() => new Set());
	const [addedIds, setAddedIds] = useState<Set<string>>(() => new Set());
	const [addingAlbum, setAddingAlbum] = useState(false);
	const [addedAlbumKeys, setAddedAlbumKeys] = useState<Set<string>>(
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

	if (!playerPlaylist || (!isMobile && !isFullscreen)) return null;

	const canAddSongsToLibrary = Boolean(
		musicKit.instance?.isAuthorized && !musicKit.instance?.previewOnly,
	);

	const albumKey =
		playerPlaylist.albumCatalogId ||
		playerPlaylist.videos
			.map((v) => v.catalogId)
			.filter(Boolean)
			.join(",");
	const allTracksInLibrary =
		playerPlaylist.videos.length > 0 &&
		playerPlaylist.videos.every((item) =>
			Boolean(
				item.isLibrary || (item.catalogId && addedIds.has(item.catalogId)),
			),
		);
	const isAlbumInLibrary = Boolean(
		allTracksInLibrary || (albumKey && addedAlbumKeys.has(albumKey)),
	);
	const canAddAlbumToLibrary = Boolean(
		canAddSongsToLibrary &&
			playerPlaylist.videos.some(
				(item) => item.type === PlayerType.AppleMusic,
			) &&
			(playerPlaylist.albumCatalogId ||
				playerPlaylist.videos.some((item) => item.catalogId)),
	);

	const handleAddAlbumToLibrary = async () => {
		const instance = musicKit.instance;
		if (!instance || addingAlbum || isAlbumInLibrary) return;

		const albumId = playerPlaylist.albumCatalogId;
		const songCatalogIds = playerPlaylist.videos
			.map((v) => v.catalogId)
			.filter((id): id is string => Boolean(id));

		if (!albumId && songCatalogIds.length === 0) return;

		setAddingAlbum(true);
		try {
			if (albumId) {
				await instance.api.music(
					"/v1/me/library",
					{ "ids[albums]": albumId },
					{ fetchOptions: { method: "POST" } },
				);
			} else {
				await instance.api.music(
					"/v1/me/library",
					{ "ids[songs]": songCatalogIds.join(",") },
					{ fetchOptions: { method: "POST" } },
				);
			}

			if (albumKey) {
				setAddedAlbumKeys((prev) => {
					const next = new Set(prev);
					next.add(albumKey);
					return next;
				});
			}
			setAddedIds((prev) => {
				const next = new Set(prev);
				for (const id of songCatalogIds) {
					next.add(id);
				}
				return next;
			});
			setFeedback({
				open: true,
				message: `「${playerPlaylist.title ?? "アルバム"}」をライブラリに追加しました`,
				severity: "success",
			});
		} catch (err) {
			console.error("Failed to add album to Apple Music library:", err);
			setFeedback({
				open: true,
				message: "アルバムのライブラリ追加に失敗しました",
				severity: "error",
			});
		} finally {
			setAddingAlbum(false);
		}
	};

	const handleAddTrackToLibrary =
		(item: PlayerItem) => async (e: React.MouseEvent) => {
			e.stopPropagation();
			const instance = musicKit.instance;
			const catalogId = item.catalogId;
			if (!instance || !catalogId || addingIds.has(catalogId)) return;

			setAddingIds((prev) => {
				const next = new Set(prev);
				next.add(catalogId);
				return next;
			});

			try {
				await instance.api.music(
					"/v1/me/library",
					{ "ids[songs]": catalogId },
					{ fetchOptions: { method: "POST" } },
				);
				setAddedIds((prev) => {
					const next = new Set(prev);
					next.add(catalogId);
					return next;
				});
				setFeedback({
					open: true,
					message: `「${item.title ?? "楽曲"}」をライブラリに追加しました`,
					severity: "success",
				});
			} catch (err) {
				console.error("Failed to add track to Apple Music library:", err);
				setFeedback({
					open: true,
					message: "ライブラリへの追加に失敗しました",
					severity: "error",
				});
			} finally {
				setAddingIds((prev) => {
					const next = new Set(prev);
					next.delete(catalogId);
					return next;
				});
			}
		};

	const isAppleMusicPlaylist = playerPlaylist.videos.some(
		(item) => item.type === PlayerType.AppleMusic,
	);

	const handleItemClick =
		(item: PlayerItem, index: number) => async (e: React.MouseEvent) => {
			e.stopPropagation();
			if (item.type === PlayerType.AppleMusic) {
				const instance = musicKit.instance;
				if (!instance) return;
				const targetIndex = item.queueIndex ?? index;
				instance.changeToMediaAtIndex(targetIndex);
				if (!instance.isPlaying) {
					try {
						await instance.play();
					} catch (err) {
						console.error("Failed to play selected Apple Music track:", err);
					}
				}
				return;
			}
			setPlayerItem(item);
		};

	const renderAppleMusicList = () => (
		<ul className="space-y-1 text-left">
			{playerPlaylist.videos.map((item: PlayerItem, index: number) => {
				const isCurrent =
					currentQueueIndex !== undefined && item.queueIndex !== undefined
						? item.queueIndex === currentQueueIndex
						: item.mediaId === currentMediaId;
				const durationText = formatDuration(item.duration);
				const isTrackInLibrary = Boolean(
					item.isLibrary || (item.catalogId && addedIds.has(item.catalogId)),
				);
				const isTrackAdding = Boolean(
					item.catalogId && addingIds.has(item.catalogId),
				);

				return (
					<li
						key={`${item.mediaId ?? "track"}-${item.queueIndex ?? index}`}
						className={`flex items-center gap-2 rounded-2xl px-2 py-1.5 transition ${
							isCurrent
								? "bg-primary/15 dark:bg-emerald-500/20"
								: "hover:bg-black/5 dark:hover:bg-white/10"
						}`}
					>
						<button
							type="button"
							onClick={handleItemClick(item, index)}
							className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
						>
							<span className="flex w-6 shrink-0 items-center justify-center text-xs text-neutral-500 dark:text-neutral-400">
								{isCurrent ? (
									<AudioLines className="size-4 text-primary dark:text-emerald-400" />
								) : (
									index + 1
								)}
							</span>
							{item.artworkUrl && (
								<img
									src={item.artworkUrl}
									alt={item.title ?? ""}
									className="size-9 shrink-0 rounded-lg object-cover"
								/>
							)}
							<div className="min-w-0 flex-1">
								<div
									className={`truncate text-sm ${
										isCurrent ? "font-bold" : "font-normal"
									}`}
								>
									{item.title ?? "不明な曲"}
								</div>
								{item.author && (
									<div className="truncate text-xs text-neutral-500 dark:text-neutral-400">
										{item.author}
									</div>
								)}
							</div>
							{durationText && (
								<span className="shrink-0 text-xs text-neutral-500 dark:text-neutral-400">
									{durationText}
								</span>
							)}
						</button>

						{canAddSongsToLibrary && item.catalogId && (
							<button
								type="button"
								disabled={isTrackAdding || isTrackInLibrary}
								onClick={handleAddTrackToLibrary(item)}
								title={
									isTrackInLibrary ? "ライブラリに追加済み" : "ライブラリに追加"
								}
								aria-label={
									isTrackInLibrary ? "ライブラリに追加済み" : "ライブラリに追加"
								}
								className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-black/10 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-white/15"
							>
								{isTrackAdding ? (
									<Loader2 className="size-4 animate-spin" />
								) : isTrackInLibrary ? (
									<Check className="size-4 text-primary dark:text-emerald-400" />
								) : (
									<Plus className="size-4" />
								)}
							</button>
						)}
					</li>
				);
			})}
		</ul>
	);

	const feedbackToast = feedback.open ? (
		<div
			role="status"
			className={`fixed bottom-20 left-1/2 z-[2000] -translate-x-1/2 rounded-full px-4 py-2 text-sm font-semibold text-white shadow-xl backdrop-blur-md ${
				feedback.severity === "success" ? "bg-primary/90" : "bg-error/90"
			}`}
		>
			{feedback.message}
		</div>
	) : null;

	const renderPlaylistHeader = () => (
		<div className="my-3 flex flex-col items-center gap-2 px-3">
			<h3 className="text-base font-bold">{playerPlaylist.title}</h3>
			{canAddAlbumToLibrary && (
				<GlassButton
					material={isAlbumInLibrary ? "clear" : "tinted"}
					size="sm"
					className={isAlbumInLibrary ? "" : "bg-primary text-white"}
					disabled={addingAlbum || isAlbumInLibrary}
					icon={
						addingAlbum ? (
							<Loader2 className="size-3.5 animate-spin" />
						) : isAlbumInLibrary ? (
							<Check className="size-3.5" />
						) : (
							<Plus className="size-3.5" />
						)
					}
					iconPosition="start"
					onClick={handleAddAlbumToLibrary}
				>
					{isAlbumInLibrary
						? "アルバムをライブラリに追加済み"
						: "アルバムをライブラリに追加"}
				</GlassButton>
			)}
		</div>
	);

	if (isMobile && isFullscreen) {
		return (
			<>
				{isAppleMusicPlaylist ? (
					renderPlaylistHeader()
				) : (
					<h3 className="my-2 text-base font-bold">{playerPlaylist.title}</h3>
				)}
				{isAppleMusicPlaylist ? (
					<div className="px-1">{renderAppleMusicList()}</div>
				) : (
					<div className="space-y-2">
						{playerPlaylist.videos.map((item: PlayerItem, index: number) => (
							<div key={item.mediaId} className="mx-auto max-w-[85vw]">
								<Thumbnail
									videoId={item.mediaId || ""}
									thumbnailType="list"
									title={item.title}
									viewCount={item.viewCount}
									channelTitle={item.author}
									duration={item.duration}
									publishedAt={item.publishedAt}
									onClick={handleItemClick(item, index)}
								/>
							</div>
						))}
					</div>
				)}
				{feedbackToast}
			</>
		);
	}

	if (!isMobile && isFullscreen && playerPlaylist.videos.length > 0) {
		return (
			<div className="block h-full min-h-0 w-[30%] border-l border-black/10 dark:border-white/10">
				<div className="h-full max-h-full overflow-y-auto px-2 pb-24">
					{isAppleMusicPlaylist ? (
						renderPlaylistHeader()
					) : (
						<h3 className="my-3 text-base font-bold">{playerPlaylist.title}</h3>
					)}
					{isAppleMusicPlaylist ? (
						<div className="px-1.5">{renderAppleMusicList()}</div>
					) : (
						<div className="space-y-3">
							{playerPlaylist.videos.map((item: PlayerItem, index: number) => (
								<div key={item.mediaId} className="mx-auto max-w-[25vw]">
									<Thumbnail
										videoId={item.mediaId || ""}
										title={item.title}
										viewCount={item.viewCount}
										channelTitle={item.author}
										publishedAt={item.publishedAt}
										onClick={handleItemClick(item, index)}
									/>
								</div>
							))}
						</div>
					)}
				</div>
				{feedbackToast}
			</div>
		);
	}

	return null;
}
