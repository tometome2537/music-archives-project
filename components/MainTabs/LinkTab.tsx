"use client";

import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import LanguageIcon from "@mui/icons-material/Language";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import XIcon from "@mui/icons-material/X";
import YouTubeIcon from "@mui/icons-material/YouTube";
import {
	Avatar,
	Box,
	Card,
	CardContent,
	Chip,
	Divider,
	List,
	ListItem,
	ListItemButton,
	ListItemIcon,
	ListItemText,
	Typography,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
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
	const theme = useTheme();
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

		// 通常チャンネルを先に、トピックチャンネルを後に並べる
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

		// メンバー未選択時はSNSリンクが1件以上あるメンバーを一覧表示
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
			<Box sx={{ py: 8 }}>
				<Loading />
			</Box>
		);
	}

	return (
		<Box sx={{ py: 2 }}>
			<Typography variant="h5" gutterBottom sx={{ fontWeight: "bold" }}>
				SNSリンク集
			</Typography>

			{selectedInputs.length === 0 && (
				<Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
					検索バーからメンバーを選択すると、選択したメンバーのSNSリンクを絞り込んで表示できます。
				</Typography>
			)}

			{memberLinkGroups.length === 0 ? (
				<Box
					sx={{
						py: 6,
						textAlign: "center",
						color: "text.secondary",
					}}
				>
					<Typography variant="body1">
						表示できるSNSリンクがありません。
					</Typography>
				</Box>
			) : (
				<Box
					sx={{
						display: "grid",
						gap: 2,
						gridTemplateColumns:
							memberLinkGroups.length === 1
								? "minmax(0, 600px)"
								: {
										xs: "1fr",
										sm: "repeat(2, minmax(0, 1fr))",
										md: "repeat(3, minmax(0, 1fr))",
									},
					}}
				>
					{memberLinkGroups.map((group) => {
						const hasAnyLink =
							group.link ||
							group.youtubeAccounts.length > 0 ||
							group.xAccounts.length > 0 ||
							group.appleMusicAccounts.length > 0;

						return (
							<Card
								key={group.entityId}
								variant="outlined"
								sx={{
									borderRadius: 2,
									display: "flex",
									flexDirection: "column",
								}}
							>
								<CardContent sx={{ pb: 1 }}>
									<Box
										sx={{
											display: "flex",
											alignItems: "center",
											gap: 1.5,
										}}
									>
										<Avatar
											src={group.avatarUrl}
											alt={group.name}
											sx={{ width: 44, height: 44 }}
										>
											{group.name[0]}
										</Avatar>
										<Typography variant="h6" noWrap sx={{ fontWeight: 600 }}>
											{group.name}
										</Typography>
									</Box>
								</CardContent>

								<Divider />

								{hasAnyLink ? (
									<List dense disablePadding sx={{ py: 0.5 }}>
										{group.link ? (
											<ListItem key={`link-${group.link}`} disablePadding>
												<ListItemButton
													component="a"
													href={group.link}
													target="_blank"
													rel="noopener noreferrer"
												>
													<ListItemIcon sx={{ minWidth: 40 }}>
														<LanguageIcon
															sx={{ color: theme.palette.primary.main }}
														/>
													</ListItemIcon>
													<ListItemText
														primary="リンク集"
														secondary={group.link}
														slotProps={{
															primary: {
																variant: "body2",
															},
															secondary: {
																noWrap: true,
															},
														}}
													/>
													<OpenInNewIcon
														fontSize="small"
														sx={{ color: "text.secondary", ml: 1 }}
													/>
												</ListItemButton>
											</ListItem>
										) : null}
										{group.youtubeAccounts.map((yt, index) => (
											<ListItem
												key={`yt-${yt.account.userId ?? yt.handle ?? index}`}
												disablePadding
											>
												<ListItemButton
													component="a"
													href={yt.url ?? undefined}
													target="_blank"
													rel="noopener noreferrer"
												>
													<ListItemIcon sx={{ minWidth: 40 }}>
														<YouTubeIcon sx={{ color: "rgb(236,44,46)" }} />
													</ListItemIcon>
													<ListItemText
														primary={
															<Box
																sx={{
																	display: "flex",
																	alignItems: "center",
																	gap: 0.75,
																	flexWrap: "wrap",
																}}
															>
																<Typography
																	variant="body2"
																	sx={{ wordBreak: "break-word" }}
																>
																	{yt.title}
																</Typography>
																{yt.account.officialArtistChannel && (
																	<Chip
																		label="公式アーティスト"
																		size="small"
																		variant="outlined"
																		sx={{ height: 20, fontSize: "0.7rem" }}
																	/>
																)}
																{yt.account.topic && (
																	<Chip
																		label="Topic"
																		size="small"
																		variant="outlined"
																		sx={{ height: 20, fontSize: "0.7rem" }}
																	/>
																)}
															</Box>
														}
														secondary={yt.handle ? `@${yt.handle}` : "YouTube"}
														slotProps={{
															secondary: {
																noWrap: true,
															},
														}}
													/>
													<OpenInNewIcon
														fontSize="small"
														sx={{ color: "text.secondary", ml: 1 }}
													/>
												</ListItemButton>
											</ListItem>
										))}

										{group.xAccounts.map((x) => (
											<ListItem key={`x-${x.handle}`} disablePadding>
												<ListItemButton
													component="a"
													href={x.url}
													target="_blank"
													rel="noopener noreferrer"
												>
													<ListItemIcon sx={{ minWidth: 40 }}>
														<XIcon
															sx={{
																color:
																	theme.palette.mode === "dark"
																		? "#F5F5F5"
																		: "#121212",
															}}
														/>
													</ListItemIcon>
													<ListItemText
														primary={`@${x.handle}`}
														secondary="𝕏"
														slotProps={{
															primary: {
																noWrap: true,
																variant: "body2",
															},
														}}
													/>
													<OpenInNewIcon
														fontSize="small"
														sx={{ color: "text.secondary", ml: 1 }}
													/>
												</ListItemButton>
											</ListItem>
										))}

										{group.appleMusicAccounts.map((am) => (
											<ListItem
												key={`am-${am.account.appleMusicArtistId}`}
												disablePadding
											>
												{isAppleMusicAuthorized && props.onOpenAppleMusic ? (
													<ListItemButton
														onClick={() =>
															props.onOpenAppleMusic?.(
																group.entityId,
																group.name,
																group.avatarUrl,
															)
														}
													>
														<ListItemIcon sx={{ minWidth: 40 }}>
															<AppleMusicIcon />
														</ListItemIcon>
														<ListItemText
															primary="Apple Music"
															secondary={group.name}
															slotProps={{
																primary: {
																	variant: "body2",
																},
																secondary: {
																	noWrap: true,
																},
															}}
														/>
														<ChevronRightIcon
															fontSize="small"
															sx={{ color: "text.secondary", ml: 1 }}
														/>
													</ListItemButton>
												) : (
													<ListItemButton
														component="a"
														href={am.url}
														target="_blank"
														rel="noopener noreferrer"
													>
														<ListItemIcon sx={{ minWidth: 40 }}>
															<AppleMusicIcon />
														</ListItemIcon>
														<ListItemText
															primary="Apple Music"
															secondary={group.name}
															slotProps={{
																primary: {
																	variant: "body2",
																},
																secondary: {
																	noWrap: true,
																},
															}}
														/>
														<OpenInNewIcon
															fontSize="small"
															sx={{ color: "text.secondary", ml: 1 }}
														/>
													</ListItemButton>
												)}
											</ListItem>
										))}
									</List>
								) : (
									<CardContent>
										<Typography variant="body2" color="text.secondary">
											登録されているSNSリンクはありません。
										</Typography>
									</CardContent>
								)}
							</Card>
						);
					})}
				</Box>
			)}
		</Box>
	);
}
