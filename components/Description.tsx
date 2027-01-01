"use client";

import Linkify from "linkify-react";
import { useRef, useState } from "react";
import Link from "./Link";
import "linkify-plugin-hashtag";
import "linkify-plugin-mention";

type DescriptionProps = {
	text: string;
	date?: Date;
	maxLine: number;
};

const LINE_TO_PIXEL = 32;

const getLogoPath = (hostname: string): string => {
	const logoMap: Record<string, string> = {
		"twitter.com": "/x_logo.png",
		"x.com": "/x_logo.png",
		"instagram.com": "/ig_logo.png",
		"www.instagram.com": "/ig_logo.png",
		"tiktok.com": "/tiktok_logo.png",
		"www.tiktok.com": "/tiktok_logo.png",
		"youtube.com": "/yt_logo.png",
		"www.youtube.com": "/yt_logo.png",
	};

	return logoMap[hostname] || "";
};

const LinkRenderer = ({
	attributes,
	content,
}: {
	attributes: { [attr: string]: React.ReactNode };
	content: string;
}) => {
	let isYouTubeLink = false;

	try {
		const url = new URL(content);
		const pathSegments = url.pathname.split("/").filter((segment) => segment);

		if (
			url.hostname === "youtu.be" ||
			(/youtube.com/i.test(url.hostname) && pathSegments[0] === "watch")
		) {
			isYouTubeLink = true;
		}

		const avatarSrc = isYouTubeLink
			? "/yt_logo.png"
			: getLogoPath(url.hostname);
		if (avatarSrc) {
			return (
				<Link
					{...(attributes as Record<string, unknown>)}
					underline="none"
					className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-black/10 bg-white/60 px-2.5 py-0.5 align-middle text-xs font-medium text-neutral-800 backdrop-blur-sm transition hover:bg-white/80 dark:border-white/15 dark:bg-white/10 dark:text-neutral-100 dark:hover:bg-white/20"
				>
					<img
						src={avatarSrc}
						alt=""
						className="size-4 shrink-0 rounded-full object-cover"
					/>
					<span className="truncate">{content}</span>
				</Link>
			);
		}

		return <Link {...(attributes as Record<string, unknown>)}>{content}</Link>;
	} catch {
		return <Link {...(attributes as Record<string, unknown>)}>{content}</Link>;
	}
};

const HashtagRenderer = ({
	attributes,
	content,
}: {
	attributes: { [attr: string]: React.ReactNode };
	content: string;
}) => (
	<Link
		className="text-sky-500 hover:underline dark:text-sky-400"
		underline="none"
		{...(attributes as Record<string, unknown>)}
	>
		{content}
	</Link>
);

const MentionRenderer = ({
	attributes,
	content,
}: {
	attributes: { [attr: string]: React.ReactNode };
	content: string;
}) => (
	<Link
		className="text-sky-500 hover:underline dark:text-sky-400"
		underline="none"
		{...(attributes as Record<string, unknown>)}
	>
		{content}
	</Link>
);

export default function Description(props: DescriptionProps) {
	const { text, maxLine, date } = props;

	const contentRef = useRef<HTMLSpanElement>(null);
	const [isExpanded, setIsExpanded] = useState(false);

	const formattedDate = date
		? `${date.toLocaleDateString("ja-JP", {
				year: "numeric",
				month: "long",
				day: "numeric",
				hour12: false,
			})} に公開済み`
		: null;

	const linkifyOptions = {
		render: {
			url: LinkRenderer,
			hashtag: HashtagRenderer,
			mention: MentionRenderer,
		},
		formatHref: {
			hashtag: (href: string) =>
				`https://www.youtube.com/hashtag/${href.substring(1)}`,
			mention: (href: string) =>
				`https://www.youtube.com/@${href.substring(1)}`,
		},
	};

	const toggle = () => setIsExpanded((prev) => !prev);

	return (
		<div className="glass-subtle mx-2.5 rounded-2xl p-3.5 text-sm leading-relaxed whitespace-pre-line">
			<div
				style={{
					maxHeight: isExpanded ? "none" : maxLine * LINE_TO_PIXEL,
					overflow: "hidden",
				}}
			>
				<Linkify
					as="span"
					options={{
						...linkifyOptions,
						target: "_blank",
					}}
					ref={contentRef}
				>
					{formattedDate ? `${formattedDate}\n${text}` : text}
				</Linkify>
			</div>
			<button
				type="button"
				onClick={(e) => {
					e.stopPropagation();
					toggle();
				}}
				className="mt-2 cursor-pointer text-xs font-semibold text-primary hover:underline dark:text-emerald-400"
			>
				{isExpanded ? "一部を表示" : "...もっと見る"}
			</button>
		</div>
	);
}
