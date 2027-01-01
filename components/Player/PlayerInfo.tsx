import type { Dispatch, SetStateAction } from "react";
import Description from "@/components/Description";
import PlayerPlaylist from "../Player/PlayerPlaylist";
import type { PlayerItem, PlayerPlaylist as PlaylistType } from "./types";

type PlayerInfoProps = {
	isMobile: boolean;
	isPlayerFullscreen: boolean;
	playerItem: PlayerItem;
	setPlayerItem: Dispatch<SetStateAction<PlayerItem | undefined>>;
	playerPlaylist?: PlaylistType;
	title?: string;
	author?: string;
	setIsFullscreen: (value: boolean) => void;
	width: number;
};

export default function PlayerInfo({
	isMobile,
	isPlayerFullscreen,
	playerItem,
	setPlayerItem,
	playerPlaylist,
	title,
	author,
	width,
}: PlayerInfoProps) {
	if (!isPlayerFullscreen) return null;

	const displayTitle = playerItem?.title || title;
	const displayAuthor = (playerItem?.author || author || "").replace(
		" - Topic",
		"",
	);

	return (
		<div
			className="mx-auto min-h-0 max-w-full flex-1 overflow-y-auto px-2 pb-24"
			style={{ width }}
		>
			<h3 className="mt-2 truncate text-base font-bold">{displayTitle}</h3>
			<p className="truncate text-sm text-neutral-500 dark:text-neutral-400">
				{displayAuthor}
			</p>

			{playerItem?.node ? <div className="my-2">{playerItem?.node}</div> : null}

			<div className="my-2">
				{isPlayerFullscreen && playerItem?.description && (
					<Description
						text={playerItem.description}
						date={playerItem?.publishedAt}
						maxLine={2}
					/>
				)}
			</div>

			{isMobile && isPlayerFullscreen && (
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
	);
}
