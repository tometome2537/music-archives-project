import { Box } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import type { YouTubePlayer } from "react-youtube";
import { useAppleMusic } from "@/contexts/AppleMusicContext";
import { useBrowserInfoContext } from "@/contexts/BrowserInfoContext";
import rgbToHex from "@/libs/colorConverter";
import {
	useAppleMusicEvents,
	usePlaybackEndHandling,
	usePlayerLayout,
	usePlayerSwitching,
} from "./Player/hooks";

import PlayerContent from "./Player/PlayerContent";
// プレイヤー関連のコンポーネントとフック
import PlayerControls from "./Player/PlayerControls";
import PlayerInfo from "./Player/PlayerInfo";
import PlayerPlaylist from "./Player/PlayerPlaylist";
import type {
	PlayerItem,
	PlayerPlaylist as PlaylistType,
} from "./Player/types";
import type { YouTubePlayerState } from "./YouTubePlayerView";

type PlayerProps = {
	// フルスクリーンで表示するかどうか
	isPlayerFullscreen: boolean;
	setIsPlayerFullscreen: Dispatch<SetStateAction<boolean>>;
	playerItem: PlayerItem | undefined;
	setPlayerItem: Dispatch<SetStateAction<PlayerItem | undefined>>;
	playerPlaylist?: PlaylistType; // プレイリスト
	setPlayerPlaylist?: Dispatch<SetStateAction<PlaylistType | undefined>>;
	style?: React.CSSProperties; // 外部からスタイルを受け取る（オプション）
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

	// テーマ設定を取得
	const theme = useTheme();
	// ブラウザ情報を取得
	const { screenWidth, screenHeight, isMobile } = useBrowserInfoContext();

	const musicKit = useAppleMusic();

	// プレイヤーの状態
	const [youTubePlayerState, setYouTubePlayerState] =
		useState<YouTubePlayerState>();
	const [youTubePlayer, setYouTubePlayer] = useState<YouTubePlayer | undefined>(
		undefined,
	);
	const [isAudio, setIsAudio] = useState<boolean>(false);
	const [repeat, setRepeat] = useState<boolean>(false);
	const [isAppleMusicPlaying, setIsAppleMusicPlaying] =
		useState<boolean>(false);
	// 音声/動画を切り替えた瞬間の再生位置。別の曲には引き継がない。
	const [audioVideoResume, setAudioVideoResume] = useState<{
		mediaId: string;
		audioId: string;
		time: number;
	} | null>(null);
	const [resumeTrackKey, setResumeTrackKey] = useState(
		`${playerItem?.mediaId ?? ""}:${playerItem?.audioId ?? ""}`,
	);

	// カスタムフックを使用
	useAppleMusicEvents(
		musicKit,
		setPlayerItem,
		setPlayerPlaylist,
		setIsAppleMusicPlaying,
	);

	// プレイヤー切り替え処理
	usePlayerSwitching(
		musicKit,
		playerItem,
		setPlayerItem,
		playerPlaylist,
		setPlayerPlaylist,
		setRepeat,
	);

	// 再生終了時の処理
	usePlaybackEndHandling(
		youTubePlayerState,
		youTubePlayer,
		playerPlaylist,
		setPlayerItem,
		repeat,
	);

	const trackKey = `${playerItem?.mediaId ?? ""}:${playerItem?.audioId ?? ""}`;
	// 曲が変わったら、音声/動画切り替え用の再生位置は破棄する。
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

	// レイアウト計算
	const { aspectRatio, width } = usePlayerLayout(
		isPlayerFullscreen,
		isMobile,
		screenWidth,
		screenHeight,
		youTubePlayerState,
		playerItem,
	);

	// プレイヤー表示用の条件チェック
	if (!playerItem?.type) {
		return null;
	}

	// Apple Music用アートワーク情報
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

	return (
		<Box
			sx={{
				overflowY: isPlayerFullscreen ? "hidden" : "auto",
				flex: isPlayerFullscreen ? 1 : undefined,
				minHeight: isPlayerFullscreen ? 0 : undefined,
				display: isPlayerFullscreen ? "flex" : undefined,
				flexDirection: isPlayerFullscreen ? "column" : undefined,
			}}
		>
			<Box
				sx={{
					position: "relative",
					display: isMobile ? "block" : "flex",
					flex: isPlayerFullscreen ? 1 : undefined,
					minHeight: isPlayerFullscreen ? 0 : undefined,
					width: "100%",
					height: "100%",
					maxWidth: "100vw",
					maxHeight: "100%",
					backgroundColor: isPlayerFullscreen
						? `rgba(
                ${rgbToHex(theme.palette.background.paper).r},
                ${rgbToHex(theme.palette.background.paper).g},
                ${rgbToHex(theme.palette.background.paper).b},
                0.90
              )`
						: `rgba(
                ${rgbToHex(theme.palette.background.paper).r},
                ${rgbToHex(theme.palette.background.paper).g},
                ${rgbToHex(theme.palette.background.paper).b},
                0.75
              )`,
					backdropFilter: isPlayerFullscreen ? "blur(15px)" : "blur(20px)",
					WebkitBackdropFilter: isPlayerFullscreen
						? "blur(15px)"
						: "blur(20px)",
					overflow: "hidden",
					padding: "0",
					margin: "0",
					borderTopLeftRadius: isPlayerFullscreen ? "0" : "1em",
					borderTopRightRadius: isPlayerFullscreen ? "0" : "1em",
					textAlign: "center",
					...style,
				}}
			>
				{/* 左カラム */}
				<Box
					sx={{
						display: "flex",
						flexDirection: isPlayerFullscreen ? "column" : "row",
						width:
							isPlayerFullscreen &&
							!isMobile &&
							playerPlaylist &&
							playerPlaylist.videos.length !== 0
								? "70%"
								: "100%",
						height: isPlayerFullscreen ? "100%" : undefined,
						minHeight: isPlayerFullscreen ? 0 : undefined,
						margin: isPlayerFullscreen ? "" : "0 auto",
						justifyContent: isPlayerFullscreen ? "flex-start" : "center",
					}}
				>
					{/* コントロールバー */}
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

					{/* プレイヤー本体とミニプレイヤー */}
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

					{/* 詳細情報（フルスクリーン時） */}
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
				</Box>

				{/* 右カラム（デスクトップ用プレイリスト） */}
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
			</Box>
		</Box>
	);
}
