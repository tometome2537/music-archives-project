import AddIcon from "@mui/icons-material/Add";
import CheckIcon from "@mui/icons-material/Check";
import EqualizerIcon from "@mui/icons-material/Equalizer";
import {
	Alert,
	Avatar,
	Box,
	Button,
	CircularProgress,
	IconButton,
	List,
	ListItem,
	ListItemAvatar,
	ListItemButton,
	ListItemText,
	Portal,
	Snackbar,
	Tooltip,
	Typography,
} from "@mui/material";
import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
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
		<List dense disablePadding sx={{ textAlign: "left" }}>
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
					<ListItem
						key={`${item.mediaId ?? "track"}-${item.queueIndex ?? index}`}
						disablePadding
						secondaryAction={
							canAddSongsToLibrary && item.catalogId ? (
								<Tooltip
									title={
										isTrackInLibrary
											? "ライブラリに追加済み"
											: "ライブラリに追加"
									}
								>
									<span>
										<IconButton
											edge="end"
											size="small"
											disabled={isTrackAdding || isTrackInLibrary}
											onClick={handleAddTrackToLibrary(item)}
											aria-label={
												isTrackInLibrary
													? "ライブラリに追加済み"
													: "ライブラリに追加"
											}
										>
											{isTrackAdding ? (
												<CircularProgress size={16} />
											) : isTrackInLibrary ? (
												<CheckIcon fontSize="small" color="primary" />
											) : (
												<AddIcon fontSize="small" />
											)}
										</IconButton>
									</span>
								</Tooltip>
							) : undefined
						}
					>
						<ListItemButton
							selected={isCurrent}
							onClick={handleItemClick(item, index)}
							sx={{
								borderRadius: 1,
								pr: canAddSongsToLibrary && item.catalogId ? 5.5 : 2,
							}}
						>
							<Typography
								variant="caption"
								color={isCurrent ? "primary" : "text.secondary"}
								sx={{
									width: 24,
									flexShrink: 0,
									textAlign: "center",
									mr: 1,
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
								}}
							>
								{isCurrent ? (
									<EqualizerIcon fontSize="small" color="primary" />
								) : (
									index + 1
								)}
							</Typography>
							{item.artworkUrl && (
								<ListItemAvatar sx={{ minWidth: 44 }}>
									<Avatar
										variant="rounded"
										src={item.artworkUrl}
										alt={item.title ?? ""}
										sx={{ width: 36, height: 36 }}
									/>
								</ListItemAvatar>
							)}
							<ListItemText
								primary={item.title ?? "不明な曲"}
								secondary={item.author}
								slotProps={{
									primary: {
										noWrap: true,
										variant: "body2",
										sx: { fontWeight: isCurrent ? 700 : 400 },
									},
									secondary: {
										noWrap: true,
										variant: "caption",
									},
								}}
							/>
							{durationText && (
								<Typography
									variant="caption"
									color="text.secondary"
									sx={{ ml: 1, flexShrink: 0 }}
								>
									{durationText}
								</Typography>
							)}
						</ListItemButton>
					</ListItem>
				);
			})}
		</List>
	);

	const feedbackSnackbar = (
		<Portal>
			<Snackbar
				open={feedback.open}
				autoHideDuration={3000}
				onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
				anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
				sx={{ zIndex: 2000 }}
			>
				<Alert
					onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
					severity={feedback.severity}
					variant="filled"
					sx={{ width: "100%" }}
				>
					{feedback.message}
				</Alert>
			</Snackbar>
		</Portal>
	);

	const renderPlaylistHeader = () => (
		<Box
			sx={{
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				gap: 1,
				my: 1.5,
				px: 1.5,
			}}
		>
			<Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
				{playerPlaylist.title}
			</Typography>
			{canAddAlbumToLibrary && (
				<Button
					size="small"
					variant={isAlbumInLibrary ? "outlined" : "contained"}
					disabled={addingAlbum || isAlbumInLibrary}
					startIcon={
						addingAlbum ? (
							<CircularProgress size={16} color="inherit" />
						) : isAlbumInLibrary ? (
							<CheckIcon />
						) : (
							<AddIcon />
						)
					}
					onClick={handleAddAlbumToLibrary}
				>
					{isAlbumInLibrary
						? "アルバムをライブラリに追加済み"
						: "アルバムをライブラリに追加"}
				</Button>
			)}
		</Box>
	);

	// モバイル表示用プレイリスト
	if (isMobile && isFullscreen) {
		return (
			<>
				{isAppleMusicPlaylist ? (
					renderPlaylistHeader()
				) : (
					<h3>{playerPlaylist.title}</h3>
				)}
				{isAppleMusicPlaylist ? (
					<Box sx={{ px: 1 }}>{renderAppleMusicList()}</Box>
				) : (
					playerPlaylist.videos.map((item: PlayerItem, index: number) => (
						<Box
							key={item.mediaId}
							sx={{
								maxWidth: "80vw",
								margin: "0 auto",
							}}
						>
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
						</Box>
					))
				)}
				{feedbackSnackbar}
			</>
		);
	}

	// デスクトップ用プレイリスト（右カラム）
	if (!isMobile && isFullscreen && playerPlaylist.videos.length > 0) {
		return (
			<Box
				style={{
					display: "block",
					width: "30%",
					height: "100%",
					minHeight: 0,
				}}
			>
				<Box
					style={{
						overflowY: "auto",
						height: "100%",
						maxHeight: "100%",
						paddingBottom: "2em",
					}}
				>
					{isAppleMusicPlaylist ? (
						renderPlaylistHeader()
					) : (
						<h3>{playerPlaylist.title}</h3>
					)}
					{isAppleMusicPlaylist ? (
						<Box sx={{ px: 1.5 }}>{renderAppleMusicList()}</Box>
					) : (
						playerPlaylist.videos.map((item: PlayerItem, index: number) => (
							<Box
								key={item.mediaId}
								sx={{
									maxWidth: "25vw",
									margin: "0 auto",
								}}
							>
								<Thumbnail
									videoId={item.mediaId || ""}
									title={item.title}
									viewCount={item.viewCount}
									channelTitle={item.author}
									publishedAt={item.publishedAt}
									onClick={handleItemClick(item, index)}
								/>
							</Box>
						))
					)}
				</Box>
				{feedbackSnackbar}
			</Box>
		);
	}

	return null;
}
