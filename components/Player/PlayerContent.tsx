import { Disc3, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import Image from "next/image";
import type { Dispatch, SetStateAction } from "react";
import { useEffect, useState } from "react";
import type { YouTubePlayer } from "react-youtube";
import { GlassButton } from "@/components/liquid-glass";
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

	const handlePlayerItemClick = () => {
		setIsFullscreen(!isFullscreen);
	};

	const commitSeek = async (value: number) => {
		try {
			await musicKit.instance?.seekToTime(value);
			setCurrentTime(value);
		} catch (err) {
			console.error("Failed to seek Apple Music:", err);
		}
		setSeekingTime(null);
	};

	return (
		<>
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
						margin: isFullscreen ? "0 auto" : "0",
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
				<div
					className={`flex max-w-full shrink-0 flex-col items-center ${
						isFullscreen ? "mx-auto" : ""
					}`}
				>
					{isFullscreen ? (
						<div
							className="flex max-w-full items-center justify-center overflow-hidden rounded-2xl bg-black/5 shadow-md dark:bg-white/10"
							style={{
								width: width,
								height: width / aspectRatio,
							}}
						>
							{artworkUrl ? (
								<Image
									width={width}
									height={width / aspectRatio}
									src={artworkUrl}
									alt={artworkAlt || ""}
									className="h-full w-full object-cover"
								/>
							) : (
								<Disc3
									className="text-neutral-400"
									style={{
										width: Math.min(width * 0.5, 96),
										height: Math.min(width * 0.5, 96),
									}}
								/>
							)}
						</div>
					) : (
						<button
							type="button"
							onClick={handlePlayerItemClick}
							aria-label="プレイヤーを拡大"
							className="flex max-w-full cursor-pointer items-center justify-center overflow-hidden rounded-2xl bg-black/5 shadow-md dark:bg-white/10"
							style={{
								width: width,
								height: width / aspectRatio,
							}}
						>
							{artworkUrl ? (
								<Image
									width={width}
									height={width / aspectRatio}
									src={artworkUrl}
									alt={artworkAlt || ""}
									className="h-full w-full object-cover"
								/>
							) : (
								<Disc3
									className="text-neutral-400"
									style={{
										width: Math.min(width * 0.5, 96),
										height: Math.min(width * 0.5, 96),
									}}
								/>
							)}
						</button>
					)}

					{isFullscreen && isAppleMusic && (
						<div className="mt-3 max-w-[90vw] px-2" style={{ width }}>
							<input
								type="range"
								min={0}
								max={maxDuration > 0 ? maxDuration : 1}
								step={0.5}
								value={maxDuration > 0 ? Math.min(displayTime, maxDuration) : 0}
								disabled={maxDuration <= 0}
								aria-label="再生位置"
								onChange={(e) => setSeekingTime(Number(e.target.value))}
								onMouseUp={(e) => commitSeek(Number(e.currentTarget.value))}
								onTouchEnd={(e) => commitSeek(Number(e.currentTarget.value))}
								className="h-1.5 w-full cursor-pointer accent-primary"
							/>
							<div className="mt-1 flex justify-between text-xs text-neutral-500 dark:text-neutral-400">
								<span>{formatTime(displayTime)}</span>
								<span>{formatTime(maxDuration)}</span>
							</div>

							<div className="mt-2 flex items-center justify-center gap-3">
								<GlassButton
									size="md"
									className="size-11 !px-0"
									onClick={handlePrevious}
									aria-label="前の曲"
								>
									<SkipBack className="size-5" />
								</GlassButton>
								<GlassButton
									material="tinted"
									size="lg"
									className="size-13 !px-0 bg-primary text-white"
									onClick={handlePlayPause}
									aria-label={isPlaying ? "一時停止" : "再生"}
								>
									{isPlaying ? (
										<Pause className="size-6" />
									) : (
										<Play className="size-6" />
									)}
								</GlassButton>
								<GlassButton
									size="md"
									className="size-11 !px-0"
									onClick={handleNext}
									aria-label="次の曲"
								>
									<SkipForward className="size-5" />
								</GlassButton>
							</div>
						</div>
					)}
				</div>
			)}

			{!isFullscreen && (
				<>
					<button
						type="button"
						onClick={handlePlayerItemClick}
						aria-label="Toggle player fullscreen"
						className="my-auto min-w-0 flex-1 cursor-pointer px-1 text-left"
					>
						<div className="truncate text-sm font-semibold">
							{playerItem?.title || youTubePlayerState?.getVideoData.title}
						</div>
						<div className="truncate text-xs text-neutral-500 dark:text-neutral-400">
							{(
								playerItem?.author ||
								youTubePlayerState?.getVideoData.author ||
								""
							).replace(" - Topic", "")}
						</div>
					</button>

					<div className="my-auto flex shrink-0 items-center justify-center pr-1">
						<GlassButton
							size="sm"
							className="size-10 !px-0"
							onClick={handlePlayPause}
							aria-label={isPlaying ? "一時停止" : "再生"}
						>
							{isPlaying ? (
								<Pause className="size-4" />
							) : (
								<Play className="size-4" />
							)}
						</GlassButton>
					</div>
				</>
			)}
		</>
	);
}
