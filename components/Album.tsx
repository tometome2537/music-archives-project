"use client";

import Image from "next/image";
import type { MouseEventHandler } from "react";

type AlbumProps = {
	title?: string;
	onClick?: MouseEventHandler<HTMLElement>;
	imgSrc?: string;
	style?: React.CSSProperties;
	year?: string;
};

export default function Album(props: AlbumProps) {
	return (
		<button
			type="button"
			className="glass-surface group block cursor-pointer rounded-2xl p-2 text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
			style={{
				minWidth: "18vw",
				margin: "0 1vw",
				...props.style,
			}}
			onClick={props.onClick}
		>
			{props.imgSrc && (
				<div className="overflow-hidden rounded-xl">
					<Image
						key={props.imgSrc}
						src={props.imgSrc}
						alt={props.title ?? ""}
						width={160}
						height={160}
						className="h-auto w-full object-contain transition-transform duration-300 group-hover:scale-105"
						loading="eager"
					/>
				</div>
			)}
			<p className="mt-2 truncate text-center text-sm font-medium">
				{props.title ?? "不明"}
			</p>
			{props.year && (
				<p className="mt-0.5 text-center text-xs text-neutral-500 dark:text-neutral-400">
					{props.year}
				</p>
			)}
		</button>
	);
}
