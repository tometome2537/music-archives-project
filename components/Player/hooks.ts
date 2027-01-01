import type { Dispatch, SetStateAction } from "react";
import { useCallback, useEffect, useMemo } from "react";
import type { YouTubePlayer } from "react-youtube";
import type { YouTubePlayerState } from "@/components/YouTubePlayerView";
import type { MediaItem, useAppleMusic } from "@/contexts/AppleMusicContext";
import { type PlayerItem, type PlayerPlaylist, PlayerType } from "./types";

function extractAppleMusicCatalogId(item: MediaItem): string | undefined {
	return (
		item.attributes?.playParams?.catalogId ??
		item.attributes?.playParams?.reportingId ??
		(/^\d+$/.test(item.id) ? item.id : undefined)
	);
}

function extractAppleMusicAlbumCatalogId(item: MediaItem): string | undefined {
	const url = item.attributes?.url;
	if (!url) return undefined;
	const match = url.match(/\/album\/(?:[^/]+\/)?(\d+)/);
	return match?.[1];
}

function buildAppleMusicSongUrl(item: MediaItem, storefront: string): string {
	const directUrl = item.attributes?.url;
	if (directUrl) return directUrl;

	const catalogId = extractAppleMusicCatalogId(item);

	if (catalogId) {
		return `https://music.apple.com/${storefront}/song/${catalogId}`;
	}

	const term = [item.attributes?.artistName, item.attributes?.name]
		.filter(Boolean)
		.join(" ");
	return `https://music.apple.com/${storefront}/search?term=${encodeURIComponent(term)}`;
}

function mapMediaItemToPlayerItem(
	item: MediaItem,
	storefront: string,
	queueIndex?: number,
): PlayerItem {
	return {
		type: PlayerType.AppleMusic,
		mediaId: item.id,
		title: item.attributes?.name ?? item.name,
		author: item.attributes?.artistName ?? "Unknown Artist",
		duration: item.attributes?.durationInMillis
			? Math.round(item.attributes.durationInMillis / 1000)
			: undefined,
		arWidth: item.attributes?.artwork?.width ?? 300,
		arHeight: item.attributes?.artwork?.height ?? 300,
		artworkUrl: item.attributes?.artwork?.url
			?.replace("{w}", "400")
			.replace("{h}", "400"),
		url: buildAppleMusicSongUrl(item, storefront),
		catalogId: extractAppleMusicCatalogId(item),
		isLibrary: Boolean(item.attributes?.playParams?.isLibrary),
		queueIndex,
	};
}

// Apple Musicのイベント監視フック
export function useAppleMusicEvents(
	musicKit: ReturnType<typeof useAppleMusic>,
	setPlayerItem: Dispatch<SetStateAction<PlayerItem | undefined>>,
	setPlayerPlaylist:
		| Dispatch<SetStateAction<PlayerPlaylist | undefined>>
		| undefined,
	setIsAppleMusicPlaying: Dispatch<SetStateAction<boolean>>,
) {
	useEffect(() => {
		const instance = musicKit.instance;
		if (!instance) return;

		const storefront = instance.storefrontCountryCode || "jp";

		const syncPlaylistFromItems = (items: MediaItem[] | undefined) => {
			if (!setPlayerPlaylist) return;
			if (!items || items.length === 0) {
				setPlayerPlaylist(undefined);
				return;
			}
			const validItems = items.filter((item) => Boolean(item?.attributes));
			if (validItems.length === 0) {
				setPlayerPlaylist(undefined);
				return;
			}
			const albumTitle =
				validItems[0]?.attributes?.albumName?.trim() || "プレイリスト";
			const albumCatalogId = validItems
				.map((item) => extractAppleMusicAlbumCatalogId(item))
				.find(Boolean);
			setPlayerPlaylist({
				title: albumTitle,
				albumCatalogId,
				videos: validItems.map((item, index) =>
					mapMediaItemToPlayerItem(item, storefront, index),
				),
			});
		};

		const handleItemChange = (event: { item: MediaItem | null }) => {
			const item = event.item;
			if (!item?.attributes) return;

			const queueItems = instance.queue?.items;
			const currentIndex =
				typeof instance.nowPlayingItemIndex === "number" &&
				instance.nowPlayingItemIndex >= 0
					? instance.nowPlayingItemIndex
					: queueItems?.findIndex((q) => q.id === item.id);

			setPlayerItem(
				mapMediaItemToPlayerItem(
					item,
					storefront,
					currentIndex !== undefined && currentIndex >= 0
						? currentIndex
						: undefined,
				),
			);

			if (queueItems && queueItems.length > 0) {
				syncPlaylistFromItems(queueItems);
			}
		};

		const handleQueueItemsChange = (event: { items: MediaItem[] }) => {
			syncPlaylistFromItems(event.items);
		};

		const handlePlaybackStateChange = () => {
			setIsAppleMusicPlaying(Boolean(instance.isPlaying));
		};

		// 初期状態を同期
		setIsAppleMusicPlaying(Boolean(instance.isPlaying));
		if (instance.nowPlayingItem?.attributes) {
			handleItemChange({ item: instance.nowPlayingItem });
		} else if (instance.queue?.items && instance.queue.items.length > 0) {
			syncPlaylistFromItems(instance.queue.items);
		}

		instance.addEventListener("nowPlayingItemWillChange", handleItemChange);
		instance.addEventListener("nowPlayingItemDidChange", handleItemChange);
		instance.addEventListener("queueItemsDidChange", handleQueueItemsChange);
		instance.addEventListener(
			"playbackStateDidChange",
			handlePlaybackStateChange,
		);

		return () => {
			instance.removeEventListener(
				"nowPlayingItemWillChange",
				handleItemChange,
			);
			instance.removeEventListener("nowPlayingItemDidChange", handleItemChange);
			instance.removeEventListener(
				"queueItemsDidChange",
				handleQueueItemsChange,
			);
			instance.removeEventListener(
				"playbackStateDidChange",
				handlePlaybackStateChange,
			);
		};
	}, [
		musicKit.instance,
		setPlayerItem,
		setPlayerPlaylist,
		setIsAppleMusicPlaying,
	]);
}

// プレイヤー切り替え処理フック
export function usePlayerSwitching(
	musicKit: ReturnType<typeof useAppleMusic>,
	playerItem: PlayerItem | undefined,
	setPlayerItem: Dispatch<SetStateAction<PlayerItem | undefined>>,
	playerPlaylist: PlayerPlaylist | undefined,
	setPlayerPlaylist:
		| Dispatch<SetStateAction<PlayerPlaylist | undefined>>
		| undefined,
	setRepeat: Dispatch<SetStateAction<boolean>>,
) {
	// プレイリスト内のアイテムを見つけるユーティリティ関数
	const findPlaylistItem = useCallback(
		(mediaId?: string) => {
			if (!mediaId || !playerPlaylist?.videos) return undefined;
			return playerPlaylist.videos.find((item) => item.mediaId === mediaId);
		},
		[playerPlaylist?.videos],
	);

	useEffect(() => {
		// Apple Music再生時はMusicKit側でキュー・曲切り替えを管理するため干渉しない
		if (playerItem?.type === PlayerType.AppleMusic) {
			return;
		}

		// YouTube等へ切り替えた場合はApple Musicを停止
		if (musicKit.instance?.isPlaying) {
			musicKit.instance.stop();
		}

		// プレイリストチェック
		const isInPlaylist = findPlaylistItem(playerItem?.mediaId);

		// プレイリストにないvideoIdが外部から設定された場合は、Playlistを破棄する
		if (!isInPlaylist && setPlayerPlaylist && playerPlaylist) {
			setPlayerPlaylist(undefined);
			setRepeat(false);
		}

		// 再生中のvideoIdが変更された時にPlaylistから動画詳細を取得する
		if (isInPlaylist) {
			setPlayerItem(isInPlaylist);
			setRepeat(false);
		}
	}, [
		musicKit,
		playerItem,
		setPlayerItem,
		findPlaylistItem,
		playerPlaylist,
		setPlayerPlaylist,
		setRepeat,
	]);

	return { findPlaylistItem };
}

// 再生終了時の処理フック
export function usePlaybackEndHandling(
	youTubePlayerState: YouTubePlayerState | undefined,
	youTubePlayer: YouTubePlayer | undefined,
	playerPlaylist: PlayerPlaylist | undefined,
	setPlayerItem: Dispatch<SetStateAction<PlayerItem | undefined>>,
	repeat: boolean,
) {
	useEffect(() => {
		if (youTubePlayerState?.state !== "ended") return;

		// 再生が終わったらプレイリストの次の曲を再生するか、ループする
		if (repeat && youTubePlayer) {
			// ループ再生
			youTubePlayer.playVideo();
		} else if (
			playerPlaylist?.videos &&
			youTubePlayerState?.getVideoData.video_id
		) {
			// 次の曲を再生
			const playListIndex = playerPlaylist.videos.findIndex(
				(item) => item.mediaId === youTubePlayerState.getVideoData.video_id,
			);

			if (playListIndex !== undefined && playListIndex >= 0) {
				const nextItem = playerPlaylist.videos[playListIndex + 1];
				if (nextItem) {
					setPlayerItem(nextItem);
				}
			}
		}
	}, [
		youTubePlayerState?.state,
		youTubePlayerState?.getVideoData.video_id,
		youTubePlayer,
		playerPlaylist?.videos,
		setPlayerItem,
		repeat,
	]);
}

// レイアウト計算フック
export function usePlayerLayout(
	isFullscreen: boolean,
	isMobile: boolean,
	screenWidth: number,
	screenHeight: number,
	youTubePlayerState: YouTubePlayerState | undefined,
	playerItem: PlayerItem | undefined,
) {
	// アスペクト比の計算
	const aspectRatio = useMemo(() => {
		if (youTubePlayerState?.getVideoData.author.endsWith(" - Topic")) {
			return 1;
		}
		if (playerItem?.arWidth && playerItem.arHeight) {
			return playerItem.arWidth / playerItem.arHeight;
		}
		return 16 / 9;
	}, [
		youTubePlayerState?.getVideoData.author,
		playerItem?.arWidth,
		playerItem?.arHeight,
	]);

	// プレイヤーの幅を計算
	const width = useMemo(() => {
		if (isFullscreen) {
			if (isMobile) {
				// Apple Music はアートワークの下にシークバー・操作ボタン・曲情報が続くため、
				// 画面幅いっぱいだと縦に収まらない。高さ基準でも上限を設ける。
				if (playerItem?.type === PlayerType.AppleMusic) {
					return Math.min(screenWidth * 0.8, screenHeight * 0.35 * aspectRatio);
				}
				return youTubePlayerState?.getVideoData.author.endsWith(" - Topic")
					? screenWidth * 0.8
					: screenWidth;
			}
			return screenHeight * 0.55 * aspectRatio;
		}
		return screenHeight * 0.1 * aspectRatio;
	}, [
		isFullscreen,
		isMobile,
		playerItem?.type,
		youTubePlayerState?.getVideoData.author,
		screenWidth,
		screenHeight,
		aspectRatio,
	]);

	return { aspectRatio, width };
}
