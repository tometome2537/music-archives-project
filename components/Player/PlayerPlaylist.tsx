import EqualizerIcon from "@mui/icons-material/Equalizer";
import {
	Avatar,
	Box,
	List,
	ListItem,
	ListItemAvatar,
	ListItemButton,
	ListItemText,
	Typography,
} from "@mui/material";
import type { Dispatch, SetStateAction } from "react";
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

	if (!playerPlaylist || (!isMobile && !isFullscreen)) return null;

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

				return (
					<ListItem
						key={`${item.mediaId ?? "track"}-${item.queueIndex ?? index}`}
						disablePadding
					>
						<ListItemButton
							selected={isCurrent}
							onClick={handleItemClick(item, index)}
							sx={{ borderRadius: 1 }}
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

	// モバイル表示用プレイリスト
	if (isMobile && isFullscreen) {
		return (
			<>
				<h3>{playerPlaylist.title}</h3>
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
					<h3>{playerPlaylist.title}</h3>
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
			</Box>
		);
	}

	return null;
}
