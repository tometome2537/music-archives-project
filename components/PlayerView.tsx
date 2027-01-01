import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import type { YouTubePlayer } from "react-youtube";
import { useAppleMusic } from "@/contexts/AppleMusicContext";
import { useBrowserInfoContext } from "@/contexts/BrowserInfoContext";
import {
	useAppleMusicEvents,
	usePlaybackEndHandling,
	usePlayerLayout,
	usePlayerSwitching,
} from "./Player/hooks";
import PlayerContent from "./Player/PlayerContent";
import PlayerControls from "./Player/PlayerControls";
import PlayerInfo from "./Player/PlayerInfo";
import PlayerPlaylist from "./Player/PlayerPlaylist";
import type {
	PlayerItem,
	PlayerPlaylist as PlaylistType,
} from "./Player/types";
import type { YouTubePlayerState } from "./YouTubePlayerView";

type PlayerProps = {
	isPlayerFullscreen: boolean;
	setIsPlayerFullscreen: Dispatch<SetStateAction<boolean>>;
	playerItem: PlayerItem | undefined;
	setPlayerItem: Dispatch<SetStateAction<PlayerItem | undefined>>;
	playerPlaylist?: PlaylistType;
	setPlayerPlaylist?: Dispatch<SetStateAction<PlaylistType | undefined>>;
	style?: React.CSSProperties;
};

export default function PlayerView(props: PlayerProps) {
	const {
		isPlayerFullscreen,
		setIsPlayerFullscreen,
		playerItem,
		setPlayerItem,
		playerPlaylist,
		setPlayerPlaylist,
		style,
	} = props;

	const { screenWidth, screenHeight, isMobile } = useBrowserInfoContext();
	const musicKit = useAppleMusic();

	const [youTubePlayerState, setYouTubePlayerState] =
		useState<YouTubePlayerState>();
	const [youTubePlayer, setYouTubePlayer] = useState<YouTubePlayer | undefined>(
		undefined,
	);
	const [isAudio, setIsAudio] = useState<boolean>(false);
	const [repeat, setRepeat] = useState<boolean>(false);
	const [isAppleMusicPlaying, setIsAppleMusicPlaying] =
		useState<boolean>(false);
	const [audioVideoResume, setAudioVideoResume] = useState<{
		mediaId: string;
		audioId: string;
		time: number;
	} | null>(null);
	const [resumeTrackKey, setResumeTrackKey] = useState(
		`${playerItem?.mediaId ?? ""}:${playerItem?.audioId ?? ""}`,
	);

	useAppleMusicEvents(
		musicKit,
		setPlayerItem,
		setPlayerPlaylist,
		setIsAppleMusicPlaying,
	);

	usePlayerSwitching(
		musicKit,
		playerItem,
		setPlayerItem,
		playerPlaylist,
		setPlayerPlaylist,
		setRepeat,
	);

	usePlaybackEndHandling(
		youTubePlayerState,
		youTubePlayer,
		playerPlaylist,
		setPlayerItem,
		repeat,
	);

	const trackKey = `${playerItem?.mediaId ?? ""}:${playerItem?.audioId ?? ""}`;
	if (trackKey !== resumeTrackKey) {
		setResumeTrackKey(trackKey);
		setAudioVideoResume(null);
	}

	const handleSetIsAudio = (next: boolean) => {
		const mediaId = playerItem?.mediaId;
		const audioId = playerItem?.audioId;
		let time: number | undefined;
		try {
			time = youTubePlayer?.getCurrentTime();
		} catch {
			time = undefined;
		}
		if (
			mediaId &&
			audioId &&
			typeof time === "number" &&
			Number.isFinite(time) &&
			time > 0
		) {
			setAudioVideoResume({ mediaId, audioId, time });
		} else {
			setAudioVideoResume(null);
		}
		setIsAudio(next);
	};

	const startSeconds =
		trackKey === resumeTrackKey &&
		audioVideoResume &&
		audioVideoResume.mediaId === playerItem?.mediaId &&
		audioVideoResume.audioId === playerItem?.audioId
			? audioVideoResume.time
			: undefined;

	const { aspectRatio, width } = usePlayerLayout(
		isPlayerFullscreen,
		isMobile,
		screenWidth,
		screenHeight,
		youTubePlayerState,
		playerItem,
	);

	if (!playerItem?.type) {
		return null;
	}

	const artworkUrl =
		playerItem.artworkUrl ||
		musicKit.instance?.nowPlayingItem?.attributes.artwork?.url
			.replace("{w}", "400")
			.replace("{h}", "400") ||
		"";

	const artworkAlt =
		playerItem.title ||
		musicKit.instance?.nowPlayingItem?.attributes.name ||
		"";

	const hasDesktopPlaylist =
		isPlayerFullscreen &&
		!isMobile &&
		Boolean(playerPlaylist && playerPlaylist.videos.length !== 0);

	return (
		<div
			className={
				isPlayerFullscreen
					? "flex min-h-0 flex-1 flex-col overflow-hidden"
					: "pointer-events-none flex justify-center px-3 pb-1"
			}
		>
			<div
				className={`relative max-h-full overflow-hidden text-center ${
					isPlayerFullscreen
						? `${isMobile ? "block" : "flex"} glass-player-fullscreen min-h-0 h-full w-full max-w-[100vw] flex-1 rounded-none`
						: "glass-player-mini pointer-events-auto inline-flex w-fit max-w-[min(36rem,calc(100vw-1.5rem))] items-center rounded-3xl px-2.5 py-1.5"
				}`}
				style={style}
			>
				<div
					className={`flex ${
						isPlayerFullscreen
							? `h-full min-h-0 flex-col justify-start ${
									hasDesktopPlaylist ? "w-[70%]" : "w-full"
								}`
							: "min-w-0 max-w-full flex-row items-center gap-2.5"
					}`}
				>
					<PlayerControls
						isFullscreen={isPlayerFullscreen}
						setIsFullscreen={setIsPlayerFullscreen}
						playerType={playerItem?.type}
						playerItem={playerItem}
						title={playerItem?.title}
						repeat={repeat}
						setRepeat={setRepeat}
						width={width}
						isAudio={isAudio}
						setIsAudio={handleSetIsAudio}
					/>

					<PlayerContent
						isFullscreen={isPlayerFullscreen}
						isMobile={isMobile}
						playerItem={playerItem}
						youTubePlayerState={youTubePlayerState}
						youTubePlayer={youTubePlayer}
						setYouTubePlayer={setYouTubePlayer}
						setYouTubePlayerState={setYouTubePlayerState}
						isAppleMusicPlaying={isAppleMusicPlaying}
						setIsFullscreen={setIsPlayerFullscreen}
						artworkUrl={artworkUrl}
						artworkAlt={artworkAlt}
						aspectRatio={aspectRatio}
						width={width}
						isAudio={isAudio}
						startSeconds={startSeconds}
					/>

					<PlayerInfo
						isMobile={isMobile}
						isPlayerFullscreen={isPlayerFullscreen}
						playerItem={playerItem}
						setPlayerItem={setPlayerItem}
						playerPlaylist={playerPlaylist}
						title={youTubePlayerState?.getVideoData.title}
						author={youTubePlayerState?.getVideoData.author}
						setIsFullscreen={setIsPlayerFullscreen}
						width={width}
					/>
				</div>

				{!isMobile && isPlayerFullscreen && (
					<PlayerPlaylist
						isFullscreen={isPlayerFullscreen}
						isMobile={isMobile}
						playerPlaylist={playerPlaylist}
						currentMediaId={playerItem.mediaId}
						currentQueueIndex={playerItem.queueIndex}
						setPlayerItem={setPlayerItem}
					/>
				)}
			</div>
		</div>
	);
}
