"use client";

import AddIcon from "@mui/icons-material/Add";
import AlbumIcon from "@mui/icons-material/Album";
import CheckIcon from "@mui/icons-material/Check";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import RefreshIcon from "@mui/icons-material/Refresh";
import {
	Alert,
	Box,
	Button,
	Card,
	CardActionArea,
	CardContent,
	Chip,
	CircularProgress,
	IconButton,
	Portal,
	Snackbar,
	Tooltip,
	Typography,
} from "@mui/material";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import Loading from "@/components/Loading";
import type { InputValue } from "@/components/Navbar/SearchBar/SearchBar";
import { useApiDataContext } from "@/contexts/ApiDataContext";
import type { MediaItem, ResponseMusicApi } from "@/contexts/AppleMusicContext";
import { AppleMusicTypes, useAppleMusic } from "@/contexts/AppleMusicContext";
import AppleMusicIcon from "@/icon/AppleMusicIcon";

type AppleMusicLibraryProps = {
	inputValue: InputValue[];
};

type LibraryState = {
	title: string;
	subtitle?: string;
	items: MediaItem[];
	loading: boolean;
	error: string | null;
};

const AVAILABLE_CATEGORY_IDS = new Set([
	"",
	"actor",
	"organization",
	"musicArtistName",
	"musicTitle",
]);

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

function formatArtworkUrl(url: string | undefined, size = 400): string | null {
	if (!url) return null;
	return url.replace("{w}", String(size)).replace("{h}", String(size));
}

function getReleaseYear(releaseDate: string | undefined): string | null {
	if (!releaseDate) return null;
	const year = releaseDate.slice(0, 4);
	return /^\d{4}$/.test(year) ? year : null;
}

export default function AppleMusicLibrary(props: AppleMusicLibraryProps) {
	const musicKit = useAppleMusic();
	const apiData = useApiDataContext("AppleMusicAccount", "Entity");

	const [libraryState, setLibraryState] = useState<LibraryState>({
		title: "最近追加した項目",
		items: [],
		loading: false,
		error: null,
	});
	const [playingAlbumId, setPlayingAlbumId] = useState<string | null>(null);
	const [reloadTrigger, setReloadTrigger] = useState(0);
	const [addingAlbumIds, setAddingAlbumIds] = useState<Set<string>>(
		() => new Set(),
	);
	const [addedAlbumIds, setAddedAlbumIds] = useState<Set<string>>(
		() => new Set(),
	);
	const [feedback, setFeedback] = useState<{
		open: boolean;
		message: string;
		severity: "success" | "error";
	}>({ open: false, message: "", severity: "success" });

	// Entity ID -> Apple Music Artist ID マップ
	const appleMusicArtistIdByEntity = useMemo(() => {
		const map = new Map<string, string>();
		for (const account of apiData.AppleMusicAccount.data) {
			const artistId = toTrimmedString(account.appleMusicArtistId);
			if (!artistId) continue;
			for (const entityId of parseEntityIds(account.entityId)) {
				if (!map.has(entityId)) {
					map.set(entityId, artistId);
				}
			}
		}
		return map;
	}, [apiData.AppleMusicAccount.data]);

	// Entity ID -> Entity Name マップ
	const entityNameById = useMemo(() => {
		const map = new Map<string, string>();
		for (const entity of apiData.Entity.data) {
			const id = toTrimmedString(entity.id);
			const name = toTrimmedString(entity.name);
			if (id && name) {
				map.set(id, name);
			}
		}
		return map;
	}, [apiData.Entity.data]);

	// 現在再生中のアルバムを検知（UIのハイライト用）
	useEffect(() => {
		const instance = musicKit.instance;
		if (!instance) return;

		const handleNowPlayingChange = () => {
			if (!instance.isPlaying) {
				setPlayingAlbumId(null);
			}
		};

		instance.addEventListener("playbackStateDidChange", handleNowPlayingChange);
		return () => {
			instance.removeEventListener(
				"playbackStateDidChange",
				handleNowPlayingChange,
			);
		};
	}, [musicKit.instance]);

	const isAuthorized = Boolean(musicKit.instance?.isAuthorized);

	// Apple Music タブで有効な検索条件のみを抽出
	const validInputs = useMemo(
		() =>
			props.inputValue.filter(
				(item) =>
					AVAILABLE_CATEGORY_IDS.has(item.categoryId) &&
					Boolean(toTrimmedString(item.value) ?? toTrimmedString(item.label)),
			),
		[props.inputValue],
	);

	// ライブラリ・検索データの取得
	useEffect(() => {
		const instance = musicKit.instance;
		if (!instance || !isAuthorized) return;

		let cancelled = false;

		const fetchUserLibrary = async () => {
			const res: ResponseMusicApi = await instance.api.music(
				"v1/me/library/albums",
				{
					limit: 100,
					sort: "-dateAdded",
				},
			);
			if (cancelled) return;
			setLibraryState({
				title: "ライブラリ",
				subtitle: "最近追加した項目",
				items: res?.data?.data ?? [],
				loading: false,
				error: null,
			});
		};

		const fetchData = async () => {
			setLibraryState((prev) => ({
				...prev,
				loading: true,
				error: null,
			}));

			try {
				const storefront = instance.storefrontCountryCode || "jp";

				// 検索ワードが存在しない場合はユーザーのライブラリを表示
				if (validInputs.length === 0) {
					await fetchUserLibrary();
					return;
				}

				// メンバー・グループが選択されていて、他にテキスト等の検索条件がない場合は
				// AppleMusicAccount の artistId を使って公式ディスコグラフィーを取得
				const entityInputs = validInputs.filter(
					(v) => v.categoryId === "actor" || v.categoryId === "organization",
				);
				const otherInputs = validInputs.filter(
					(v) => v.categoryId !== "actor" && v.categoryId !== "organization",
				);

				if (entityInputs.length > 0 && otherInputs.length === 0) {
					const matchedArtists = entityInputs
						.map((input) => ({
							entityId: input.value,
							name:
								entityNameById.get(input.value) ??
								input.label.replace(/\s*♪$/, "").trim(),
							artistId: appleMusicArtistIdByEntity.get(input.value) ?? null,
						}))
						.filter(
							(item, index, arr) =>
								arr.findIndex((x) => x.entityId === item.entityId) === index,
						);

					const artistsWithId = matchedArtists.filter(
						(a): a is typeof a & { artistId: string } => Boolean(a.artistId),
					);

					if (artistsWithId.length === matchedArtists.length) {
						const responses = await Promise.all(
							artistsWithId.map((artist) =>
								instance.api.music(
									`/v1/catalog/${storefront}/artists/${artist.artistId}/albums`,
									{ limit: 25 },
								),
							),
						);
						if (cancelled) return;

						const seenIds = new Set<string>();
						const mergedAlbums: MediaItem[] = [];
						for (const res of responses) {
							for (const album of res?.data?.data ?? []) {
								if (!seenIds.has(album.id)) {
									seenIds.add(album.id);
									mergedAlbums.push(album);
								}
							}
						}

						// リリース日の新しい順にソート
						mergedAlbums.sort((a, b) => {
							const dateA = a.attributes?.releaseDate ?? "";
							const dateB = b.attributes?.releaseDate ?? "";
							return dateB.localeCompare(dateA);
						});

						setLibraryState({
							title: matchedArtists.map((a) => a.name).join(" / "),
							subtitle: "Apple Music リリース一覧",
							items: mergedAlbums,
							loading: false,
							error: null,
						});
						return;
					}
				}

				// キーワード検索（メンバー名・楽曲名・アーティスト名・フリーテキスト）
				const searchTerms = validInputs
					.map((item) => {
						if (
							item.categoryId === "actor" ||
							item.categoryId === "organization"
						) {
							return (
								entityNameById.get(item.value) ??
								item.label.replace(/\s*♪$/, "").trim()
							);
						}
						return toTrimmedString(item.value) ?? item.label;
					})
					.filter(Boolean);

				const term = searchTerms.join(" ");
				if (!term) {
					await fetchUserLibrary();
					return;
				}

				const res: ResponseMusicApi = await instance.api.music(
					`/v1/catalog/${storefront}/search`,
					{
						term,
						types: AppleMusicTypes.albums,
						limit: 25,
					},
				);
				if (cancelled) return;

				setLibraryState({
					title: `「${term}」の検索結果`,
					subtitle: "Apple Music カタログ",
					items: res?.data?.results?.albums?.data ?? [],
					loading: false,
					error: null,
				});
			} catch (err) {
				if (cancelled) return;
				console.error("Apple Music fetch error:", err);
				setLibraryState((prev) => ({
					...prev,
					loading: false,
					error: "Apple Music のデータ取得に失敗しました。",
				}));
			}
		};

		fetchData();

		return () => {
			cancelled = true;
		};
	}, [
		validInputs,
		musicKit.instance,
		isAuthorized,
		appleMusicArtistIdByEntity,
		entityNameById,
		reloadTrigger,
	]);

	const handlePlayAlbum = useCallback(
		async (album: MediaItem) => {
			const instance = musicKit.instance;
			if (!instance) return;
			try {
				setPlayingAlbumId(album.id);
				await instance.setQueue({
					album: album.id,
					startPlaying: true,
				});
				if (!instance.isPlaying) {
					await instance.play();
				}
			} catch (err) {
				console.error("Failed to play Apple Music album:", err);
				setPlayingAlbumId(null);
			}
		},
		[musicKit.instance],
	);

	const handleAddAlbumToLibrary = useCallback(
		async (e: React.MouseEvent, album: MediaItem) => {
			e.stopPropagation();
			const instance = musicKit.instance;
			if (
				!instance?.isAuthorized ||
				instance.previewOnly ||
				addingAlbumIds.has(album.id) ||
				addedAlbumIds.has(album.id)
			) {
				return;
			}

			setAddingAlbumIds((prev) => {
				const next = new Set(prev);
				next.add(album.id);
				return next;
			});

			try {
				await instance.api.music(
					"/v1/me/library",
					{ "ids[albums]": album.id },
					{ fetchOptions: { method: "POST" } },
				);
				setAddedAlbumIds((prev) => {
					const next = new Set(prev);
					next.add(album.id);
					return next;
				});
				setFeedback({
					open: true,
					message: `「${album.attributes?.name ?? "アルバム"}」をライブラリに追加しました`,
					severity: "success",
				});
			} catch (err) {
				console.error("Failed to add album to Apple Music library:", err);
				setFeedback({
					open: true,
					message: "アルバムのライブラリ追加に失敗しました",
					severity: "error",
				});
			} finally {
				setAddingAlbumIds((prev) => {
					const next = new Set(prev);
					next.delete(album.id);
					return next;
				});
			}
		},
		[musicKit.instance, addingAlbumIds, addedAlbumIds],
	);

	// 初期化エラーまたは未ログイン時
	if (musicKit.error) {
		return (
			<Box sx={{ py: 4 }}>
				<Alert severity="error">
					Apple Music の初期化に失敗しました: {musicKit.error}
				</Alert>
			</Box>
		);
	}

	if (!musicKit.isReady) {
		return (
			<Box sx={{ py: 8 }}>
				<Loading />
			</Box>
		);
	}

	if (!musicKit.instance?.isAuthorized) {
		return (
			<Box
				sx={{
					py: 8,
					display: "flex",
					flexDirection: "column",
					alignItems: "center",
					gap: 2,
					textAlign: "center",
				}}
			>
				<AppleMusicIcon sx={{ fontSize: 48 }} />
				<Typography variant="h6">Apple Music にログインしてください</Typography>
				<Typography variant="body2" color="text.secondary">
					ログインするとライブラリの表示や楽曲の再生ができます。
				</Typography>
				<Button
					variant="contained"
					startIcon={<AppleMusicIcon sx={{ color: "inherit" }} />}
					onClick={() => musicKit.instance?.authorize()}
				>
					Apple Music にログイン
				</Button>
			</Box>
		);
	}

	return (
		<Box sx={{ py: 2 }}>
			<Box
				sx={{
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					flexWrap: "wrap",
					gap: 1,
					mb: 2,
				}}
			>
				<Box>
					<Typography variant="h5" sx={{ fontWeight: "bold" }}>
						{libraryState.title}
					</Typography>
					{libraryState.subtitle && (
						<Typography variant="body2" color="text.secondary">
							{libraryState.subtitle}
						</Typography>
					)}
				</Box>

				{libraryState.items.length > 0 && !libraryState.loading && (
					<Chip
						label={`${libraryState.items.length} 件`}
						size="small"
						variant="outlined"
					/>
				)}
			</Box>

			{musicKit.instance.previewOnly && (
				<Alert severity="info" sx={{ mb: 2 }}>
					Apple Music サブスクリプションに未加入のため、試聴のみ再生されます。
				</Alert>
			)}

			{libraryState.error && (
				<Alert
					severity="error"
					sx={{ mb: 2 }}
					action={
						<Button
							color="inherit"
							size="small"
							startIcon={<RefreshIcon />}
							onClick={() => setReloadTrigger((c) => c + 1)}
						>
							再試行
						</Button>
					}
				>
					{libraryState.error}
				</Alert>
			)}

			{libraryState.loading ? (
				<Box sx={{ py: 8 }}>
					<Loading />
				</Box>
			) : libraryState.items.length === 0 ? (
				<Box
					sx={{
						py: 8,
						textAlign: "center",
						color: "text.secondary",
					}}
				>
					<Typography variant="body1">
						表示できるアルバムが見つかりませんでした。
					</Typography>
				</Box>
			) : (
				<Box
					sx={{
						display: "grid",
						gap: 2,
						gridTemplateColumns: {
							xs: "repeat(2, minmax(0, 1fr))",
							sm: "repeat(3, minmax(0, 1fr))",
							md: "repeat(4, minmax(0, 1fr))",
							lg: "repeat(5, minmax(0, 1fr))",
						},
					}}
				>
					{libraryState.items.map((item) => {
						const artworkUrl = formatArtworkUrl(item.attributes?.artwork?.url);
						const releaseYear = getReleaseYear(item.attributes?.releaseDate);
						const isSelected = playingAlbumId === item.id;
						const canAddAlbum =
							item.type === AppleMusicTypes.albums &&
							!musicKit.instance?.previewOnly;
						const isAdded = addedAlbumIds.has(item.id);
						const isAdding = addingAlbumIds.has(item.id);

						return (
							<Card
								key={item.id}
								variant="outlined"
								sx={{
									position: "relative",
									borderRadius: 2,
									overflow: "hidden",
									borderColor: isSelected ? "primary.main" : undefined,
									borderWidth: isSelected ? 2 : 1,
									display: "flex",
									flexDirection: "column",
								}}
							>
								{canAddAlbum && (
									<Tooltip
										title={
											isAdded
												? "ライブラリに追加済み"
												: "アルバムをライブラリに追加"
										}
									>
										<Box
											sx={{
												position: "absolute",
												top: 8,
												right: 8,
												zIndex: 2,
											}}
										>
											<IconButton
												size="small"
												disabled={isAdding || isAdded}
												onClick={(e) => handleAddAlbumToLibrary(e, item)}
												aria-label={
													isAdded
														? "ライブラリに追加済み"
														: "アルバムをライブラリに追加"
												}
												sx={{
													bgcolor: "rgba(0, 0, 0, 0.65)",
													color: "#FFFFFF",
													"&:hover": {
														bgcolor: "rgba(0, 0, 0, 0.85)",
													},
													"&.Mui-disabled": {
														bgcolor: "rgba(0, 0, 0, 0.65)",
														color: isAdded ? "#4caf50" : "#FFFFFF",
													},
												}}
											>
												{isAdding ? (
													<CircularProgress size={18} color="inherit" />
												) : isAdded ? (
													<CheckIcon fontSize="small" />
												) : (
													<AddIcon fontSize="small" />
												)}
											</IconButton>
										</Box>
									</Tooltip>
								)}
								<CardActionArea
									onClick={() => handlePlayAlbum(item)}
									sx={{
										height: "100%",
										display: "flex",
										flexDirection: "column",
										alignItems: "stretch",
										justifyContent: "flex-start",
										"&:hover .play-overlay": {
											opacity: 1,
										},
									}}
								>
									<Box
										sx={{
											position: "relative",
											width: "100%",
											aspectRatio: "1 / 1",
											bgcolor: "action.hover",
											display: "flex",
											alignItems: "center",
											justifyContent: "center",
											overflow: "hidden",
										}}
									>
										{artworkUrl ? (
											<Image
												src={artworkUrl}
												alt={item.attributes?.name ?? "アルバムアートワーク"}
												fill
												sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, 20vw"
												style={{ objectFit: "cover" }}
											/>
										) : (
											<AlbumIcon
												sx={{ fontSize: 56, color: "text.disabled" }}
											/>
										)}

										<Box
											className="play-overlay"
											sx={{
												position: "absolute",
												inset: 0,
												bgcolor: "rgba(0, 0, 0, 0.35)",
												display: "flex",
												alignItems: "center",
												justifyContent: "center",
												opacity: isSelected ? 1 : 0,
												transition: "opacity 0.2s ease",
											}}
										>
											<Box
												sx={{
													width: 48,
													height: 48,
													borderRadius: "50%",
													bgcolor: "rgba(250, 36, 60, 0.9)",
													color: "#FFFFFF",
													display: "flex",
													alignItems: "center",
													justifyContent: "center",
													boxShadow: 2,
												}}
											>
												<PlayArrowIcon fontSize="large" />
											</Box>
										</Box>
									</Box>

									<CardContent sx={{ p: 1.5, flexGrow: 1 }}>
										<Typography
											variant="body2"
											noWrap
											title={item.attributes?.name}
											sx={{ fontWeight: 600 }}
										>
											{item.attributes?.name ?? "タイトル不明"}
										</Typography>
										<Typography
											variant="caption"
											color="text.secondary"
											noWrap
											title={item.attributes?.artistName}
											sx={{ display: "block", mt: 0.25 }}
										>
											{item.attributes?.artistName ?? "アーティスト不明"}
										</Typography>
										{(releaseYear || item.attributes?.trackCount) && (
											<Typography
												variant="caption"
												color="text.disabled"
												noWrap
												sx={{ display: "block", mt: 0.25 }}
											>
												{[
													releaseYear,
													item.attributes?.trackCount
														? `${item.attributes.trackCount}曲`
														: null,
												]
													.filter(Boolean)
													.join(" ・ ")}
											</Typography>
										)}
									</CardContent>
								</CardActionArea>
							</Card>
						);
					})}
				</Box>
			)}

			<Portal>
				<Snackbar
					open={feedback.open}
					autoHideDuration={3000}
					onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
					anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
					sx={{ zIndex: 2000 }}
				>
					<Alert
						onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
						severity={feedback.severity}
						variant="filled"
						sx={{ width: "100%" }}
					>
						{feedback.message}
					</Alert>
				</Snackbar>
			</Portal>
		</Box>
	);
}
