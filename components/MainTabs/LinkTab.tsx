"use client";

import { ChevronRight, ExternalLink, Globe } from "lucide-react";
import { useMemo } from "react";
import Loading from "@/components/Loading";
import type { InputValue } from "@/components/Navbar/SearchBar/SearchBar";
import type {
	AppleMusicAccount,
	XAccount,
	YouTubeAccount,
} from "@/contexts/ApiDataContext";
import { useApiDataContext } from "@/contexts/ApiDataContext";
import { useAppleMusic } from "@/contexts/AppleMusicContext";
import AppleMusicIcon from "@/icon/AppleMusicIcon";
import XIcon from "@/icon/XIcon";
import YouTubeIcon from "@/icon/YouTubeIcon";

type LinkTabProps = {
	inputValue: InputValue[];
	onOpenAppleMusic?: (
		entityId: string,
		name: string,
		avatarUrl?: string,
	) => void;
};

type YouTubeApiSnippet = {
	title?: string;
	customUrl?: string;
	thumbnails?: {
		default?: { url?: string };
		medium?: { url?: string };
		high?: { url?: string };
	};
};

type ParsedYouTubeAccount = {
	account: YouTubeAccount;
	title: string;
	handle: string | null;
	url: string | null;
	thumbnailUrl: string | undefined;
};

type MemberLinkGroup = {
	entityId: string;
	name: string;
	avatarUrl: string | undefined;
	link: string | null;
	youtubeAccounts: ParsedYouTubeAccount[];
	xAccounts: { account: XAccount; handle: string; url: string }[];
	appleMusicAccounts: { account: AppleMusicAccount; url: string }[];
};

function toTrimmedString(value: unknown): string | null {
	if (value === null || value === undefined) return null;
	const str = String(value).trim();
	return str || null;
}

function parseEntityIds(entityId: unknown): string[] {
	const str = toTrimmedString(entityId);
	if (!str) return [];
	return str
		.split(",")
		.map((id) => id.trim())
		.filter(Boolean);
}

function parseYouTubeApiSnippet(
	apiData: string | null,
): YouTubeApiSnippet | undefined {
	if (!apiData || typeof apiData !== "string") return undefined;
	try {
		const parsed = JSON.parse(apiData);
		return parsed?.snippet as YouTubeApiSnippet | undefined;
	} catch {
		return undefined;
	}
}

function normalizeHandle(userName: unknown): string | null {
	const str = toTrimmedString(userName);
	if (!str) return null;
	const trimmed = str.replace(/^@+/, "");
	return trimmed || null;
}

function buildYouTubeAccountInfo(
	account: YouTubeAccount,
): ParsedYouTubeAccount {
	const snippet = parseYouTubeApiSnippet(account.apiData);
	const handle =
		normalizeHandle(account.userName) ?? normalizeHandle(snippet?.customUrl);
	const userId = toTrimmedString(account.userId);
	const url = handle
		? `https://www.youtube.com/@${handle}`
		: userId
			? `https://www.youtube.com/channel/${userId}`
			: null;
	const title =
		toTrimmedString(account.name) ||
		toTrimmedString(snippet?.title) ||
		(handle ? `@${handle}` : "YouTube チャンネル");
	const thumbnailUrl =
		snippet?.thumbnails?.medium?.url ?? snippet?.thumbnails?.default?.url;

	return {
		account,
		title,
		handle,
		url,
		thumbnailUrl,
	};
}

export default function LinkTab(props: LinkTabProps) {
	const musicKit = useAppleMusic();
	const isAppleMusicAuthorized = Boolean(musicKit.instance?.isAuthorized);
	const apiData = useApiDataContext(
		"Entity",
		"YouTubeAccount",
		"XAccount",
		"AppleMusicAccount",
	);

	const selectedInputs = useMemo(() => {
		const seen = new Set<string>();
		return props.inputValue.filter((item) => {
			if (item.categoryId !== "actor" && item.categoryId !== "organization") {
				return false;
			}
			if (seen.has(item.value)) {
				return false;
			}
			seen.add(item.value);
			return true;
		});
	}, [props.inputValue]);

	const memberLinkGroups = useMemo<MemberLinkGroup[]>(() => {
		const youtubeByEntity = new Map<string, ParsedYouTubeAccount[]>();
		for (const account of apiData.YouTubeAccount.data) {
			const parsed = buildYouTubeAccountInfo(account);
			if (!parsed.url) continue;
			const dedupeKey = parsed.url.toLowerCase();
			for (const id of parseEntityIds(account.entityId)) {
				const list = youtubeByEntity.get(id) ?? [];
				if (!list.some((item) => item.url?.toLowerCase() === dedupeKey)) {
					list.push(parsed);
				}
				youtubeByEntity.set(id, list);
			}
		}

		for (const list of youtubeByEntity.values()) {
			list.sort((a, b) => {
				const aTopic = a.account.topic ? 1 : 0;
				const bTopic = b.account.topic ? 1 : 0;
				return aTopic - bTopic;
			});
		}

		const xByEntity = new Map<
			string,
			{ account: XAccount; handle: string; url: string }[]
		>();
		for (const account of apiData.XAccount.data) {
			const handle = normalizeHandle(account.userName);
			if (!handle) continue;
			const handleLower = handle.toLowerCase();
			const entry = {
				account,
				handle,
				url: `https://x.com/${handle}`,
			};
			for (const id of parseEntityIds(account.entityId)) {
				const list = xByEntity.get(id) ?? [];
				if (!list.some((item) => item.handle.toLowerCase() === handleLower)) {
					list.push(entry);
				}
				xByEntity.set(id, list);
			}
		}

		const appleMusicByEntity = new Map<
			string,
			{ account: AppleMusicAccount; url: string }[]
		>();
		for (const account of apiData.AppleMusicAccount.data) {
			const artistId = toTrimmedString(account.appleMusicArtistId);
			if (!artistId) continue;
			const entry = {
				account,
				url: `https://music.apple.com/jp/artist/${artistId}`,
			};
			for (const id of parseEntityIds(account.entityId)) {
				const list = appleMusicByEntity.get(id) ?? [];
				if (!list.some((item) => item.url === entry.url)) {
					list.push(entry);
				}
				appleMusicByEntity.set(id, list);
			}
		}

		const entityMap = new Map(
			apiData.Entity.data
				.map((e) => {
					const id = toTrimmedString(e.id);
					return id ? ([id, e] as const) : null;
				})
				.filter(
					(
						entry,
					): entry is readonly [string, (typeof apiData.Entity.data)[number]] =>
						entry !== null,
				),
		);

		const buildGroup = (
			entityId: string,
			fallbackName?: string,
			fallbackAvatar?: string,
		): MemberLinkGroup => {
			const entity = entityMap.get(entityId);
			const link = entity?.link ?? null;
			const youtubeAccounts = youtubeByEntity.get(entityId) ?? [];
			const xAccounts = xByEntity.get(entityId) ?? [];
			const appleMusicAccounts = appleMusicByEntity.get(entityId) ?? [];
			const primaryThumb =
				youtubeAccounts.find((yt) => !yt.account.topic && yt.thumbnailUrl)
					?.thumbnailUrl ??
				youtubeAccounts.find((yt) => yt.thumbnailUrl)?.thumbnailUrl;

			return {
				entityId,
				name:
					toTrimmedString(entity?.name) ||
					fallbackName?.replace(/\s*♪$/, "").trim() ||
					entityId,
				avatarUrl: fallbackAvatar || primaryThumb,
				link,
				youtubeAccounts,
				xAccounts,
				appleMusicAccounts,
			};
		};

		if (selectedInputs.length > 0) {
			return selectedInputs.map((input) =>
				buildGroup(input.value, input.label, input.imgSrc),
			);
		}

		const groups: MemberLinkGroup[] = [];
		const addedIds = new Set<string>();

		for (const entity of apiData.Entity.data) {
			const entityId = toTrimmedString(entity.id);
			if (!entityId || addedIds.has(entityId)) continue;
			const group = buildGroup(entityId);
			const totalLinks =
				(group.link ? 1 : 0) +
				group.youtubeAccounts.length +
				group.xAccounts.length +
				group.appleMusicAccounts.length;
			if (totalLinks > 0) {
				groups.push(group);
				addedIds.add(entityId);
			}
		}

		return groups;
	}, [
		apiData.Entity.data,
		apiData.YouTubeAccount.data,
		apiData.XAccount.data,
		apiData.AppleMusicAccount.data,
		selectedInputs,
	]);

	const isLoading =
		apiData.Entity.data.length === 0 &&
		apiData.YouTubeAccount.data.length === 0 &&
		apiData.XAccount.data.length === 0 &&
		apiData.AppleMusicAccount.data.length === 0 &&
		(apiData.Entity.status === "loading" ||
			apiData.Entity.status === "idle" ||
			apiData.YouTubeAccount.status === "loading" ||
			apiData.YouTubeAccount.status === "idle" ||
			apiData.XAccount.status === "loading" ||
			apiData.XAccount.status === "idle");

	if (isLoading) {
		return (
			<div className="py-16">
				<Loading />
			</div>
		);
	}

	return (
		<div className="py-4">
			<h2 className="mb-1.5 text-xl font-bold sm:text-2xl">SNSリンク集</h2>

			{selectedInputs.length === 0 && (
				<p className="mb-4 text-sm text-neutral-500 dark:text-neutral-400">
					検索バーからメンバーを選択すると、選択したメンバーのSNSリンクを絞り込んで表示できます。
				</p>
			)}

			{memberLinkGroups.length === 0 ? (
				<div className="py-12 text-center text-neutral-500 dark:text-neutral-400">
					表示できるSNSリンクがありません。
				</div>
			) : (
				<div
					className={
						memberLinkGroups.length === 1
							? "grid max-w-[600px] grid-cols-1 gap-4"
							: "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
					}
				>
					{memberLinkGroups.map((group) => {
						const hasAnyLink =
							group.link ||
							group.youtubeAccounts.length > 0 ||
							group.xAccounts.length > 0 ||
							group.appleMusicAccounts.length > 0;

						return (
							<div
								key={group.entityId}
								className="glass-surface flex flex-col overflow-hidden rounded-3xl"
							>
								<div className="flex items-center gap-3 p-4 pb-3">
									{group.avatarUrl ? (
										<img
											src={group.avatarUrl}
											alt={group.name}
											className="size-11 shrink-0 rounded-full object-cover shadow-sm"
										/>
									) : (
										<div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/20 text-base font-bold text-primary dark:text-emerald-300">
											{group.name[0]}
										</div>
									)}
									<h3 className="truncate text-base font-bold">{group.name}</h3>
								</div>

								<hr className="border-black/8 dark:border-white/10" />

								{hasAnyLink ? (
									<ul className="space-y-0.5 p-2">
										{group.link ? (
											<li key={`link-${group.link}`}>
												<a
													href={group.link}
													target="_blank"
													rel="noopener noreferrer"
													className="flex items-center gap-3 rounded-2xl px-3 py-2 transition hover:bg-black/5 dark:hover:bg-white/10"
												>
													<Globe className="size-5 shrink-0 text-primary dark:text-emerald-400" />
													<div className="min-w-0 flex-1">
														<div className="text-sm font-medium">リンク集</div>
														<div className="truncate text-xs text-neutral-500 dark:text-neutral-400">
															{group.link}
														</div>
													</div>
													<ExternalLink className="size-4 shrink-0 text-neutral-400" />
												</a>
											</li>
										) : null}

										{group.youtubeAccounts.map((yt, index) => (
											<li key={`yt-${yt.account.userId ?? yt.handle ?? index}`}>
												<a
													href={yt.url ?? undefined}
													target="_blank"
													rel="noopener noreferrer"
													className="flex items-center gap-3 rounded-2xl px-3 py-2 transition hover:bg-black/5 dark:hover:bg-white/10"
												>
													<YouTubeIcon className="size-5 shrink-0 text-[#ec2c2e]" />
													<div className="min-w-0 flex-1">
														<div className="flex flex-wrap items-center gap-1.5">
															<span className="break-words text-sm font-medium">
																{yt.title}
															</span>
															{yt.account.officialArtistChannel && (
																<span className="glass-subtle rounded-full px-2 py-0.5 text-[10px] font-semibold">
																	公式アーティスト
																</span>
															)}
															{yt.account.topic && (
																<span className="glass-subtle rounded-full px-2 py-0.5 text-[10px] font-semibold">
																	Topic
																</span>
															)}
														</div>
														<div className="truncate text-xs text-neutral-500 dark:text-neutral-400">
															{yt.handle ? `@${yt.handle}` : "YouTube"}
														</div>
													</div>
													<ExternalLink className="size-4 shrink-0 text-neutral-400" />
												</a>
											</li>
										))}

										{group.xAccounts.map((x) => (
											<li key={`x-${x.handle}`}>
												<a
													href={x.url}
													target="_blank"
													rel="noopener noreferrer"
													className="flex items-center gap-3 rounded-2xl px-3 py-2 transition hover:bg-black/5 dark:hover:bg-white/10"
												>
													<XIcon className="size-5 shrink-0 text-neutral-900 dark:text-neutral-100" />
													<div className="min-w-0 flex-1">
														<div className="truncate text-sm font-medium">
															@{x.handle}
														</div>
														<div className="text-xs text-neutral-500 dark:text-neutral-400">
															𝕏
														</div>
													</div>
													<ExternalLink className="size-4 shrink-0 text-neutral-400" />
												</a>
											</li>
										))}

										{group.appleMusicAccounts.map((am) => (
											<li key={`am-${am.account.appleMusicArtistId}`}>
												{isAppleMusicAuthorized && props.onOpenAppleMusic ? (
													<button
														type="button"
														onClick={() =>
															props.onOpenAppleMusic?.(
																group.entityId,
																group.name,
																group.avatarUrl,
															)
														}
														className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-left transition hover:bg-black/5 dark:hover:bg-white/10"
													>
														<AppleMusicIcon className="size-5 shrink-0" />
														<div className="min-w-0 flex-1">
															<div className="text-sm font-medium">
																Apple Music
															</div>
															<div className="truncate text-xs text-neutral-500 dark:text-neutral-400">
																{group.name}
															</div>
														</div>
														<ChevronRight className="size-4 shrink-0 text-neutral-400" />
													</button>
												) : (
													<a
														href={am.url}
														target="_blank"
														rel="noopener noreferrer"
														className="flex items-center gap-3 rounded-2xl px-3 py-2 transition hover:bg-black/5 dark:hover:bg-white/10"
													>
														<AppleMusicIcon className="size-5 shrink-0" />
														<div className="min-w-0 flex-1">
															<div className="text-sm font-medium">
																Apple Music
															</div>
															<div className="truncate text-xs text-neutral-500 dark:text-neutral-400">
																{group.name}
															</div>
														</div>
														<ExternalLink className="size-4 shrink-0 text-neutral-400" />
													</a>
												)}
											</li>
										))}
									</ul>
								) : (
									<div className="p-4 text-sm text-neutral-500 dark:text-neutral-400">
										登録されているSNSリンクはありません。
									</div>
								)}
							</div>
						);
					})}
				</div>
			)}
		</div>
	);
}
