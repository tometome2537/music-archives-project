import AlbumIcon from "@mui/icons-material/Album";
import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import SkipNextIcon from "@mui/icons-material/SkipNext";
import SkipPreviousIcon from "@mui/icons-material/SkipPrevious";
import { Box, IconButton, Slider, Typography } from "@mui/material";
import Image from "next/image";
import type { Dispatch, SetStateAction } from "react";
import { useEffect, useState } from "react";
import type { YouTubePlayer } from "react-youtube";
import type { YouTubePlayerState } from "@/components/YouTubePlayerView";
import YouTubePlayerView from "@/components/YouTubePlayerView";
import { useAppleMusic } from "@/contexts/AppleMusicContext";
import { type PlayerItem, PlayerType } from "./types";

type PlayerContentProps = {
	isFullscreen: boolean;
	isMobile: boolean;
	playerItem?: PlayerItem;
	youTubePlayerState?: YouTubePlayerState;
	youTubePlayer?: YouTubePlayer;
	setYouTubePlayer: (player: YouTubePlayer) => void;
	setYouTubePlayerState: Dispatch<
		SetStateAction<YouTubePlayerState | undefined>
	>;
	isAppleMusicPlaying: boolean;
	setIsFullscreen: (value: boolean) => void;
	artworkUrl?: string;
	artworkAlt?: string;
	aspectRatio: number;
	width: number;
	isAudio: boolean;
	startSeconds?: number;
};

export default function PlayerContent({
	isFullscreen,
	isMobile,
	playerItem,
	youTubePlayerState,
	youTubePlayer,
	setYouTubePlayer,
	setYouTubePlayerState,
	isAppleMusicPlaying,
	setIsFullscreen,
	artworkUrl,
	artworkAlt,
	aspectRatio,
	width,
	isAudio,
	startSeconds,
}: PlayerContentProps) {
	const musicKit = useAppleMusic();
	const isAppleMusic = playerItem?.type === PlayerType.AppleMusic;
	const isPlaying = isAppleMusic
		? isAppleMusicPlaying
		: youTubePlayerState?.state === "playing";

	const [currentTime, setCurrentTime] = useState<number>(0);
	const [duration, setDuration] = useState<number>(0);
	const [seekingTime, setSeekingTime] = useState<number | null>(null);

	// Apple Music の再生位置・総再生時間を監視
	useEffect(() => {
		const instance = musicKit.instance;
		if (!isAppleMusic || !instance) return;

		const syncTimes = () => {
			const nextTime = Number.isFinite(instance.currentPlaybackTime)
				? Math.max(0, instance.currentPlaybackTime)
				: 0;
			const nextDuration =
				Number.isFinite(instance.currentPlaybackDuration) &&
				instance.currentPlaybackDuration > 0
					? instance.currentPlaybackDuration
					: (playerItem?.duration ?? 0);
			setCurrentTime(nextTime);
			setDuration(nextDuration);
		};

		const handleTimeChange = (event: {
			currentPlaybackDuration: number;
			currentPlaybackTime: number;
		}) => {
			if (Number.isFinite(event.currentPlaybackTime)) {
				setCurrentTime(Math.max(0, event.currentPlaybackTime));
			}
			if (
				Number.isFinite(event.currentPlaybackDuration) &&
				event.currentPlaybackDuration > 0
			) {
				setDuration(event.currentPlaybackDuration);
			}
		};

		const handleDurationChange = (event: { duration: number }) => {
			if (Number.isFinite(event.duration) && event.duration > 0) {
				setDuration(event.duration);
			}
		};

		const handleItemChange = () => {
			setSeekingTime(null);
			syncTimes();
		};

		syncTimes();
		instance.addEventListener("playbackTimeDidChange", handleTimeChange);
		instance.addEventListener(
			"playbackDurationDidChange",
			handleDurationChange,
		);
		instance.addEventListener("nowPlayingItemDidChange", handleItemChange);

		return () => {
			instance.removeEventListener("playbackTimeDidChange", handleTimeChange);
			instance.removeEventListener(
				"playbackDurationDidChange",
				handleDurationChange,
			);
			instance.removeEventListener("nowPlayingItemDidChange", handleItemChange);
		};
	}, [isAppleMusic, musicKit.instance, playerItem?.duration]);

	const formatTime = (seconds: number): string => {
		if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
		const mins = Math.floor(seconds / 60);
		const secs = Math.floor(seconds % 60);
		return `${mins}:${secs.toString().padStart(2, "0")}`;
	};

	const displayTime = seekingTime ?? currentTime;
	const maxDuration = duration > 0 ? duration : (playerItem?.duration ?? 0);

	// 再生/一時停止ボタンのクリックハンドラー
	const handlePlayPause = (e: React.MouseEvent) => {
		e.stopPropagation();
		if (isAppleMusic) {
			if (!musicKit.instance) return;
			if (isAppleMusicPlaying) {
				musicKit.instance.pause();
			} else {
				musicKit.instance.play();
			}
			return;
		}

		if (!youTubePlayer) return;

		if (youTubePlayerState?.state === "playing") {
			youTubePlayer.pauseVideo();
		} else {
			youTubePlayer.playVideo();
		}
	};

	const handlePrevious = (e: React.MouseEvent) => {
		e.stopPropagation();
		if (isAppleMusic) {
			musicKit.instance?.skipToPreviousItem();
		}
	};

	const handleNext = (e: React.MouseEvent) => {
		e.stopPropagation();
		if (isAppleMusic) {
			musicKit.instance?.skipToNextItem();
		}
	};

	// プレイヤーアイテムのクリックハンドラー
	const handlePlayerItemClick = () => {
		setIsFullscreen(!isFullscreen);
	};

	return (
		<>
			{/* プレイヤー */}
			{playerItem?.type === PlayerType.YouTube ? (
				<YouTubePlayerView
					videoId={
						isAudio && playerItem?.audioId
							? playerItem?.audioId
							: playerItem?.mediaId || ""
					}
					aspectRatio={aspectRatio}
					width={width}
					style={{
						margin: "0 auto",
						maxWidth: "100%",
						maxHeight: "100%",
						flexShrink: 0,
					}}
					playerRadius={!(isMobile && isFullscreen && aspectRatio !== 1)}
					setPlayer={setYouTubePlayer}
					setPlayerState={setYouTubePlayerState}
					startSeconds={startSeconds}
				/>
			) : (
				<Box
					sx={{
						display: "flex",
						flexDirection: "column",
						alignItems: "center",
						margin: "0 auto",
						maxWidth: "100%",
						flexShrink: 0,
					}}
				>
					<Box
						onClick={!isFullscreen ? handlePlayerItemClick : undefined}
						sx={{
							width: width,
							height: width / aspectRatio,
							maxWidth: "100%",
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
							cursor: !isFullscreen ? "pointer" : "default",
							bgcolor: "action.hover",
							borderRadius: "0.6em",
							overflow: "hidden",
						}}
					>
						{artworkUrl ? (
							<Image
								width={width}
								height={width / aspectRatio}
								src={artworkUrl}
								alt={artworkAlt || ""}
								style={{
									width: "100%",
									height: "100%",
									objectFit: "cover",
									borderRadius: "0.6em",
								}}
							/>
						) : (
							<AlbumIcon sx={{ fontSize: Math.min(width * 0.5, 96) }} />
						)}
					</Box>

					{/* フルスクリーン時の Apple Music シークバー＆再生コントロール */}
					{isFullscreen && isAppleMusic && (
						<Box
							sx={{
								width: width,
								maxWidth: "90vw",
								mt: 1.5,
								px: 1,
							}}
						>
							<Slider
								size="small"
								min={0}
								max={maxDuration > 0 ? maxDuration : 1}
								value={maxDuration > 0 ? Math.min(displayTime, maxDuration) : 0}
								disabled={maxDuration <= 0}
								aria-label="再生位置"
								onChange={(_, value) => {
									if (typeof value === "number") {
										setSeekingTime(value);
									}
								}}
								onChangeCommitted={async (_, value) => {
									if (typeof value === "number") {
										try {
											await musicKit.instance?.seekToTime(value);
											setCurrentTime(value);
										} catch (err) {
											console.error("Failed to seek Apple Music:", err);
										}
									}
									setSeekingTime(null);
								}}
								sx={{
									py: 1,
									"& .MuiSlider-thumb": {
										width: 12,
										height: 12,
									},
								}}
							/>
							<Box
								sx={{
									display: "flex",
									justifyContent: "space-between",
									mt: -0.5,
								}}
							>
								<Typography variant="caption" color="text.secondary">
									{formatTime(displayTime)}
								</Typography>
								<Typography variant="caption" color="text.secondary">
									{formatTime(maxDuration)}
								</Typography>
							</Box>

							<Box
								sx={{
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
									gap: 1.5,
									mt: 0.5,
								}}
							>
								<IconButton
									onClick={handlePrevious}
									aria-label="前の曲"
									size="large"
								>
									<SkipPreviousIcon fontSize="large" />
								</IconButton>
								<IconButton
									onClick={handlePlayPause}
									aria-label={isPlaying ? "一時停止" : "再生"}
									size="large"
									sx={{
										bgcolor: "primary.main",
										color: "primary.contrastText",
										"&:hover": {
											bgcolor: "primary.dark",
										},
									}}
								>
									{isPlaying ? (
										<PauseIcon fontSize="large" />
									) : (
										<PlayArrowIcon fontSize="large" />
									)}
								</IconButton>
								<IconButton
									onClick={handleNext}
									aria-label="次の曲"
									size="large"
								>
									<SkipNextIcon fontSize="large" />
								</IconButton>
							</Box>
						</Box>
					)}
				</Box>
			)}

			{/* ミニプレイヤービュー */}
			{!isFullscreen && (
				<>
					<Box
						onClick={handlePlayerItemClick}
						onKeyDown={(e) => {
							if (e.key === "Enter" || e.key === " ") {
								e.preventDefault();
								e.currentTarget.click();
							}
						}}
						tabIndex={0}
						// role="button"
						aria-label="Toggle player fullscreen"
						sx={{
							cursor: "pointer",
							maxWidth: "40%",
							height: "auto",
							margin: "auto 0",
						}}
					>
						<Box
							sx={{
								display: "block",
								width: "auto",
								whiteSpace: "nowrap",
								overflow: "hidden",
								textOverflow: "ellipsis",
							}}
						>
							{playerItem?.title || youTubePlayerState?.getVideoData.title}
						</Box>
						<Box
							sx={{
								display: "block",
								width: "auto",
								whiteSpace: "nowrap",
								overflow: "hidden",
								textOverflow: "ellipsis",
							}}
						>
							{(
								playerItem?.author ||
								youTubePlayerState?.getVideoData.author ||
								""
							).replace(" - Topic", "")}
						</Box>
					</Box>

					{/* ミニプレイヤー再生/一時停止ボタン */}
					<Box
						sx={{
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
							maxWidth: "20%",
							margin: "auto",
						}}
					>
						<IconButton
							onClick={handlePlayPause}
							aria-label={isPlaying ? "一時停止" : "再生"}
						>
							{isPlaying ? <PauseIcon /> : <PlayArrowIcon />}
						</IconButton>
					</Box>
				</>
			)}
		</>
	);
}
