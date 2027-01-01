"use client";

import {
	AlertCircle,
	Check,
	Disc3,
	Info,
	Loader2,
	Play,
	Plus,
	RefreshCw,
} from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import Loading from "@/components/Loading";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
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

	useEffect(() => {
		if (!feedback.open) return;
		const timer = setTimeout(
			() => setFeedback((prev) => ({ ...prev, open: false })),
			3000,
		);
		return () => clearTimeout(timer);
	}, [feedback.open]);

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

	const validInputs = useMemo(
		() =>
			props.inputValue.filter(
				(item) =>
					AVAILABLE_CATEGORY_IDS.has(item.categoryId) &&
					Boolean(toTrimmedString(item.value) ?? toTrimmedString(item.label)),
			),
		[props.inputValue],
	);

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

				if (validInputs.length === 0) {
					await fetchUserLibrary();
					return;
				}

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

	if (musicKit.error) {
		return (
			<div className="py-8">
				<div className="glass-surface flex items-center gap-3 rounded-2xl border-error/40 p-4 text-sm text-error dark:text-red-300">
					<AlertCircle className="size-5 shrink-0" />
					<span>Apple Music の初期化に失敗しました: {musicKit.error}</span>
				</div>
			</div>
		);
	}

	if (!musicKit.isReady) {
		return (
			<div className="py-16">
				<Loading />
			</div>
		);
	}

	if (!musicKit.instance?.isAuthorized) {
		return (
			<div className="flex justify-center py-14">
				<GlassCard className="flex max-w-md flex-col items-center gap-4 p-8 text-center">
					<AppleMusicIcon className="size-12" />
					<h2 className="text-lg font-bold">
						Apple Music にログインしてください
					</h2>
					<p className="text-sm text-neutral-600 dark:text-neutral-300">
						ログインするとライブラリの表示や楽曲の再生ができます。
					</p>
					<GlassButton
						material="tinted"
						size="lg"
						className="bg-primary text-white"
						icon={<AppleMusicIcon className="size-4" />}
						iconPosition="start"
						onClick={() => musicKit.instance?.authorize()}
					>
						Apple Music にログイン
					</GlassButton>
				</GlassCard>
			</div>
		);
	}

	return (
		<div className="py-4">
			<div className="mb-4 flex flex-wrap items-center justify-between gap-2">
				<div>
					<h2 className="text-xl font-bold sm:text-2xl">
						{libraryState.title}
					</h2>
					{libraryState.subtitle && (
						<p className="text-sm text-neutral-500 dark:text-neutral-400">
							{libraryState.subtitle}
						</p>
					)}
				</div>

				{libraryState.items.length > 0 && !libraryState.loading && (
					<span className="glass-subtle rounded-full px-3 py-1 text-xs font-semibold">
						{libraryState.items.length} 件
					</span>
				)}
			</div>

			{musicKit.instance.previewOnly && (
				<div className="glass-subtle mb-4 flex items-center gap-2.5 rounded-2xl border-sky-500/30 p-3.5 text-sm">
					<Info className="size-4 shrink-0 text-sky-500" />
					<span>
						Apple Music サブスクリプションに未加入のため、試聴のみ再生されます。
					</span>
				</div>
			)}

			{libraryState.error && (
				<div className="glass-surface mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-error/40 p-4 text-sm text-error dark:text-red-300">
					<div className="flex items-center gap-2.5">
						<AlertCircle className="size-5 shrink-0" />
						<span>{libraryState.error}</span>
					</div>
					<GlassButton
						size="sm"
						icon={<RefreshCw className="size-3.5" />}
						iconPosition="start"
						onClick={() => setReloadTrigger((c) => c + 1)}
					>
						再試行
					</GlassButton>
				</div>
			)}

			{libraryState.loading ? (
				<div className="py-16">
					<Loading />
				</div>
			) : libraryState.items.length === 0 ? (
				<div className="py-16 text-center text-neutral-500 dark:text-neutral-400">
					表示できるアルバムが見つかりませんでした。
				</div>
			) : (
				<div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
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
							<div
								key={item.id}
								className={`glass-surface group relative flex flex-col overflow-hidden rounded-3xl transition-all duration-200 hover:-translate-y-1 hover:shadow-xl ${
									isSelected ? "ring-2 ring-primary dark:ring-emerald-400" : ""
								}`}
							>
								{canAddAlbum && (
									<button
										type="button"
										disabled={isAdding || isAdded}
										onClick={(e) => handleAddAlbumToLibrary(e, item)}
										title={
											isAdded
												? "ライブラリに追加済み"
												: "アルバムをライブラリに追加"
										}
										aria-label={
											isAdded
												? "ライブラリに追加済み"
												: "アルバムをライブラリに追加"
										}
										className="absolute top-2.5 right-2.5 z-10 flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md transition hover:bg-black/80 disabled:cursor-default"
									>
										{isAdding ? (
											<Loader2 className="size-4 animate-spin" />
										) : isAdded ? (
											<Check className="size-4 text-emerald-400" />
										) : (
											<Plus className="size-4" />
										)}
									</button>
								)}

								<button
									type="button"
									onClick={() => handlePlayAlbum(item)}
									className="flex h-full cursor-pointer flex-col text-left"
								>
									<div className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-black/5 dark:bg-white/5">
										{artworkUrl ? (
											<Image
												src={artworkUrl}
												alt={item.attributes?.name ?? "アルバムアートワーク"}
												fill
												sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, 20vw"
												className="object-cover transition-transform duration-300 group-hover:scale-105"
											/>
										) : (
											<Disc3 className="size-14 text-neutral-400" />
										)}

										<div
											className={`absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-[1px] transition-opacity duration-200 ${
												isSelected
													? "opacity-100"
													: "opacity-0 group-hover:opacity-100"
											}`}
										>
											<div className="flex size-12 items-center justify-center rounded-full bg-[#FA243C]/90 text-white shadow-lg">
												<Play className="ml-0.5 size-6 fill-current" />
											</div>
										</div>
									</div>

									<div className="flex-1 p-3">
										<p
											title={item.attributes?.name}
											className="truncate text-sm font-semibold"
										>
											{item.attributes?.name ?? "タイトル不明"}
										</p>
										<p
											title={item.attributes?.artistName}
											className="mt-0.5 truncate text-xs text-neutral-500 dark:text-neutral-400"
										>
											{item.attributes?.artistName ?? "アーティスト不明"}
										</p>
										{(releaseYear || item.attributes?.trackCount) && (
											<p className="mt-0.5 truncate text-[11px] text-neutral-400 dark:text-neutral-500">
												{[
													releaseYear,
													item.attributes?.trackCount
														? `${item.attributes.trackCount}曲`
														: null,
												]
													.filter(Boolean)
													.join(" ・ ")}
											</p>
										)}
									</div>
								</button>
							</div>
						);
					})}
				</div>
			)}

			{feedback.open && (
				<div
					role="status"
					className={`fixed bottom-20 left-1/2 z-[2000] -translate-x-1/2 rounded-full px-4 py-2 text-sm font-semibold text-white shadow-xl backdrop-blur-md ${
						feedback.severity === "success" ? "bg-primary/90" : "bg-error/90"
					}`}
				>
					{feedback.message}
				</div>
			)}
		</div>
	);
}
