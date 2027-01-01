"use client";

import Image from "next/image";
import type { MouseEventHandler } from "react";
import { useState } from "react";
import { formatDuration, timeAgo } from "../utils/dateUtils";
import { formatViewCount } from "../utils/numberUtils";
import NoteContent from "./NoteContent";
import YouTubePlayer from "./YouTubePlayerView";

export type ThumbnailType = "default" | "card" | "list";

export interface ThumbnailProps {
	videoId: string;
	thumbnailType?: ThumbnailType;
	isPlayingOnHover?: boolean;
	title?: string;
	viewCount?: number;
	channelTitle?: string;
	publishedAt?: Date;
	duration?: number;
	onClick?: MouseEventHandler<HTMLElement>;
}

/**
 * YouTube動画のサムネイルを表示するコンポーネント
 * thumbnailTypeに応じて3つの表示形式がある：
 * - default: 垂直レイアウト (サムネイル上、テキスト下)
 * - card: ガラスカードスタイル
 * - list: 横並びレイアウト
 */
export default function Thumbnail({
	videoId,
	thumbnailType = "default",
	isPlayingOnHover = false,
	title,
	viewCount,
	channelTitle,
	publishedAt,
	duration,
	onClick,
}: ThumbnailProps) {
	const [raised, setRaised] = useState<boolean>(false);

	switch (thumbnailType) {
		case "card":
			return renderCardThumbnail();
		case "list":
			return renderListThumbnail();
		default:
			return renderDefaultThumbnail();
	}

	function renderCardThumbnail() {
		return (
			<button
				type="button"
				onClick={onClick}
				data-videoid={videoId}
				onMouseEnter={() => setRaised(true)}
				onMouseLeave={() => setRaised(false)}
				className={`glass-surface block w-full max-w-[480px] cursor-pointer overflow-hidden rounded-3xl text-left transition-all duration-200 ${
					raised ? "-translate-y-1 shadow-xl" : ""
				}`}
			>
				<div className="relative w-full overflow-hidden pt-[56.25%]">
					{raised && isPlayingOnHover ? (
						<YouTubePlayer
							videoId={videoId}
							style={{
								position: "absolute",
								top: 0,
								left: 0,
								width: "100%",
								height: "100%",
								objectFit: "cover",
								transition: "transform 150ms",
								transform: `scale(${raised ? 1.05 : 1})`,
								pointerEvents: "none",
							}}
							width={320}
						/>
					) : (
						<img
							src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
							alt={title ? `Thumbnail of ${title}` : ""}
							loading="lazy"
							className="absolute inset-0 h-full w-full object-cover transition-transform duration-200"
							style={{ transform: `scale(${raised ? 1.05 : 1})` }}
						/>
					)}
				</div>
				<div className="p-3.5">
					<div className="line-clamp-2 min-h-[2.75rem] text-sm font-medium leading-snug">
						<NoteContent content={title || ""} />
					</div>
				</div>
			</button>
		);
	}

	function renderListThumbnail() {
		return (
			<button
				type="button"
				onClick={onClick}
				data-videoid={videoId}
				onMouseEnter={() => setRaised(true)}
				onMouseLeave={() => setRaised(false)}
				className={`glass-subtle flex w-full flex-row items-center gap-2 rounded-2xl p-2 text-left transition-transform duration-200 hover:scale-[1.02] ${
					onClick ? "cursor-pointer" : "cursor-default"
				}`}
			>
				<div className="w-[30%] shrink-0 overflow-hidden rounded-xl">
					<Image
						src={`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`}
						alt={title ? `Thumbnail of ${title}` : "Video Thumbnail"}
						width={320}
						height={180}
						className="h-auto w-full object-contain"
					/>
				</div>

				<div
					className={`min-w-0 flex-1 text-center text-sm ${
						duration === undefined ? "w-[70%]" : "w-[60%]"
					}`}
				>
					<p className="truncate font-medium">{title || ""}</p>
					{channelTitle && (
						<p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
							{channelTitle}
						</p>
					)}
				</div>

				{duration && (
					<div className="shrink-0 whitespace-nowrap pr-1 text-xs font-medium text-neutral-600 dark:text-neutral-300">
						{formatDuration(duration)}
					</div>
				)}
			</button>
		);
	}

	function renderDefaultThumbnail() {
		return (
			<button
				type="button"
				onClick={onClick}
				data-videoid={videoId}
				onMouseEnter={() => setRaised(true)}
				onMouseLeave={() => setRaised(false)}
				className={`glass-surface group flex w-full flex-col items-center rounded-3xl p-2.5 text-center transition-all duration-200 hover:-translate-y-1 hover:shadow-xl ${
					onClick ? "cursor-pointer" : "cursor-default"
				}`}
			>
				{raised && isPlayingOnHover ? (
					<div className="w-full overflow-hidden rounded-2xl">
						<YouTubePlayer
							videoId={videoId}
							style={{
								objectFit: "contain",
								pointerEvents: "none",
							}}
							width={320}
						/>
					</div>
				) : (
					<div className="w-full overflow-hidden rounded-2xl">
						<Image
							src={`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`}
							alt={title ? `Thumbnail of ${title}` : "Video Thumbnail"}
							width={320}
							height={180}
							className="h-auto w-full object-contain transition-transform duration-300 group-hover:scale-105"
							loading="lazy"
						/>
					</div>
				)}

				<p className="mt-2 w-full max-w-[30ch] truncate text-center text-sm font-medium">
					{title || ""}
				</p>

				<p className="mt-0.5 text-center text-xs text-neutral-500 dark:text-neutral-400">
					{channelTitle && channelTitle}
					{typeof viewCount === "number" &&
						` ・ ${formatViewCount(viewCount)}視聴`}
					{publishedAt && ` ・ ${timeAgo(publishedAt)}`}
				</p>
			</button>
		);
	}
}
