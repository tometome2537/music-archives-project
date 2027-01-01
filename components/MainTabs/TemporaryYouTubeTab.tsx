import type { Dispatch, SetStateAction } from "react";
import { Fragment, useCallback, useEffect, useState } from "react";
import LoadingPage from "@/components/LoadingPage";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
import type { MultiSearchBarSearchSuggestion } from "@/components/Navbar/SearchBar/MultiSearchBar";
import type { InputValue } from "@/components/Navbar/SearchBar/SearchBar";
import searchBarExternalChip from "@/components/Navbar/SearchBar/SearchBarExternalChip";
import type { PlayerItem, PlayerPlaylist } from "@/components/Player/types";
import { PlayerType } from "@/components/Player/types";
import type { Video, YouTubeAccount } from "@/contexts/ApiDataContext";
import { useApiDataContext } from "@/contexts/ApiDataContext";
import { useBrowserInfoContext } from "@/contexts/BrowserInfoContext";
import {
	type V1YoutubeReleasesGet200Response,
	YouTubeApi,
} from "@/src/generated/api-node-tometome";
import Album from "../Album";
import Loading from "../Loading";
import Thumbnail from "../Thumbnail";

type TemporaryYouTubeTab = {
	inputValue: InputValue[];
	searchSuggestion: MultiSearchBarSearchSuggestion[];
	setInputValue: Dispatch<SetStateAction<InputValue[]>>;
	playerItem: PlayerItem | undefined;
	setPlayerItem: Dispatch<SetStateAction<PlayerItem | undefined>>;
	setPlayerPlaylist: Dispatch<SetStateAction<PlayerPlaylist | undefined>>;
	setIsPlayerFullscreen: Dispatch<SetStateAction<boolean>>;
};

enum LoadingState {
	Loading = 0,
	FastLoaded = 1,
	AllLoaded = 2,
}

export function TemporaryYouTubeTab(props: TemporaryYouTubeTab) {
	const apiData = useApiDataContext();
	const { isMobile } = useBrowserInfoContext();

	const [apiDataVideo, setApiDataVideo] = useState<Video[]>([]);
	const [resultVideo, setResultVideo] = useState<Video[] | null>(null);
	const [artistYTM, setArtistYTM] = useState<string | null>(null);

	const [albums, setAlbums] = useState<
		NonNullable<V1YoutubeReleasesGet200Response["releases"]>
	>([]);

	const [loading, setLoading] = useState<LoadingState>(LoadingState.Loading);
	const [error, setError] = useState<string | null>(null);

	const fetchEvents = useCallback(async () => {
		try {
			const fastParams = {
				filter__channelTitle__contains: "ぷらそにか",
				filter__privacyStatus__exact: "public",
				order_by: "-publishedAt",
				limit: "15",
			};
			const fastData = await apiData.Video.getDataWithParams(fastParams);
			setApiDataVideo(fastData);
			setLoading(LoadingState.FastLoaded);

			const slowParams = {
				filter__channelTitle__contains: "ぷらそにか",
				filter__privacyStatus__exact: "public",
				order_by: "-publishedAt",
				offset: "15",
			};
			const restData = await apiData.Video.getDataWithParams(slowParams);
			setApiDataVideo((data) => data.concat(restData));
			setLoading(LoadingState.AllLoaded);

			setApiDataVideo((data) =>
				data.filter(
					(x: Video, i: number, self: Video[]) =>
						self.findIndex((y: Video) => y.videoId === x.videoId) === i,
				),
			);
		} catch (err) {
			setError((err as Error).message);
			setLoading(LoadingState.AllLoaded);
		}
	}, [apiData.Video.getDataWithParams]);

	useEffect(() => {
		fetchEvents();
	}, [fetchEvents]);

	useEffect(() => {
		if (apiDataVideo.length === 0) {
			setLoading(LoadingState.AllLoaded);
			return;
		}

		setLoading(LoadingState.Loading);
		const result = apiDataVideo.filter((item) => {
			if (item.short === true) {
				return false;
			}

			for (const inputValue of props.inputValue) {
				if (inputValue.categoryId === "YouTubeChannel") {
					if (item.channelId !== inputValue.value) {
						return false;
					}
				}
				if (inputValue.categoryId === "actor") {
					if (!item.person?.match(inputValue.value)) {
						return false;
					}
				}

				if (inputValue.categoryId === "organization") {
					if (!item.organization?.match(inputValue.value)) {
						return false;
					}
				}

				if (inputValue.categoryId === "title") {
					if (!item.title?.match(inputValue.value)) {
						return false;
					}
				}

				if (inputValue.categoryId === "") {
					if (
						!(
							item.person?.match(inputValue.value) ||
							item.title?.match(inputValue.value) ||
							(item.apiData &&
								JSON.parse(item.apiData).snippet.description?.match(
									inputValue.value,
								))
						)
					) {
						return false;
					}
				}

				if (inputValue.categoryId === "description") {
					if (
						item.apiData &&
						!JSON.parse(item.apiData).snippet.description?.match(
							inputValue.value,
						)
					) {
						return false;
					}
				}

				if (inputValue.categoryId === "musicArtistName") {
					if (
						!item.title?.match(inputValue.value) ||
						(item.tagText && !item.tagText?.match(inputValue.value))
					) {
						return false;
					}
				}

				if (inputValue.categoryId === "musicTitle") {
					if (!item.title?.match(inputValue.value)) {
						return false;
					}
				}

				if (inputValue.value === "ぷらっとみゅーじっく♪") {
					if (!item.title?.match(/ぷらそにか/)) {
						return false;
					}
					if (
						item.apiData &&
						!JSON.parse(item.apiData).snippet.description?.match(
							/ぷらっとみゅーじっく/,
						)
					) {
						return false;
					}
				}

				if (inputValue.value === "ぷらそにか(original)") {
					if (!item.title?.match(/ぷらそにか/)) {
						return false;
					}
					if (!item.title?.match(/original/)) {
						return false;
					}
				}
			}

			return true;
		});

		setResultVideo(result);
		setLoading(LoadingState.AllLoaded);
	}, [props.inputValue, apiDataVideo]);

	const fetchReleases = useCallback(async (channelId: string) => {
		const youtubeApi = new YouTubeApi();
		const res = await youtubeApi.v1YoutubeReleasesGet({
			channelid: channelId,
		});
		const sortAlbums = (res.releases ?? []).slice().sort((a, b) => {
			const aIncludes = a.type?.includes("album") ? -1 : 1;
			const bIncludes = b.type?.includes("album") ? -1 : 1;
			return aIncludes - bIncludes;
		});
		setAlbums(sortAlbums);
	}, []);

	useEffect(() => {
		const YMTopicAccounts: YouTubeAccount[] =
			apiData.YouTubeAccount.data.filter((item) => item.topic);
		const YMOACAccounts: YouTubeAccount[] = apiData.YouTubeAccount.data.filter(
			(item) => item.officialArtistChannel,
		);

		props.inputValue.find((inputValue) => {
			if (
				inputValue.categoryId === "actor" ||
				inputValue.categoryId === "organization"
			) {
				const topicCh = YMTopicAccounts.find((item) =>
					item.entityId?.includes(inputValue.value),
				);
				if (topicCh) {
					fetchReleases(topicCh.userId ?? "");
					setArtistYTM(topicCh.name);
					return true;
				}
				const OACCh = YMOACAccounts.find((item) =>
					item.entityId?.includes(inputValue.value),
				);
				if (OACCh) {
					fetchReleases(OACCh.userId ?? "");
					setArtistYTM(OACCh.name);
					return true;
				}
				setArtistYTM(null);
				setAlbums([]);
				return false;
			}
			if (inputValue.categoryId === "specialWord_plusonica") {
				fetchReleases("UC3tYTei6p55gWg2rr0g4ybQ");
				setArtistYTM("ぷらそにか");
				return true;
			}
			return false;
		});
		if (props.inputValue.length === 0) {
			setArtistYTM(null);
			setAlbums([]);
		}
	}, [apiData.YouTubeAccount.data, props.inputValue, fetchReleases]);

	if (apiDataVideo.length === 0 && loading === LoadingState.Loading) {
		return <LoadingPage />;
	}

	if (error) {
		return (
			<div className="flex justify-center py-12">
				<GlassCard className="flex flex-col items-center gap-4 p-6 text-center">
					<p className="text-sm text-error dark:text-red-300">
						VideoViewTemporary Error: {error}
					</p>
					<GlassButton
						material="tinted"
						className="bg-primary text-white"
						onClick={fetchEvents}
					>
						再読み込み
					</GlassButton>
				</GlassCard>
			</div>
		);
	}

	return (
		<Fragment>
			<div className="py-3">
				{artistYTM && albums.length !== 0 && (
					<div className="mb-6">
						<h4 className="mb-3 text-center text-sm font-bold sm:text-base">
							{`${artistYTM.replace(" - Topic", "")} さんのアルバムも聴いてみよう ♪`}
						</h4>
						<div className="flex max-w-full gap-2 overflow-x-auto pb-2">
							{albums.map((albumsItem) => (
								<Album
									key={albumsItem.title}
									style={{
										minWidth: isMobile ? "36vw" : "15vw",
									}}
									title={albumsItem.title}
									year={`${albumsItem.type}・${albumsItem.year}年`}
									imgSrc={albumsItem.thumbnailUrl}
									onClick={() => {
										const fetch = async () => {
											const youtubeApi = new YouTubeApi();
											const res = await youtubeApi.v1YoutubeReleaseGet({
												releaseid: albumsItem.releaseId ?? "",
											});
											const tracks = res.releaseItems ?? [];
											props.setPlayerItem({
												type: PlayerType.YouTube,
												mediaId: tracks[0].releaseVideoId,
												audioId: tracks[0].videoId,
											});
											if (tracks.length !== 0) {
												props.setPlayerPlaylist({
													title: albumsItem?.title,
													videos: tracks.map((item) => {
														return {
															type: PlayerType.YouTube,
															mediaId: item.releaseVideoId,
															audioId: item.videoId,
														};
													}),
												});
											}
										};
										fetch();
										props.setIsPlayerFullscreen(true);
									}}
								/>
							))}
						</div>
					</div>
				)}

				{resultVideo &&
					(resultVideo.length !== 0 ? (
						<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
							{resultVideo.map((item: Video) => (
								<div key={item.videoId} className="w-full">
									<Thumbnail
										videoId={item.videoId ?? ""}
										title={item.title ?? undefined}
										viewCount={Number(item.viewCount)}
										channelTitle={item.channelTitle ?? undefined}
										publishedAt={new Date(item.publishedAt || 0)}
										onClick={() => {
											props.setPlayerItem({
												type: PlayerType.YouTube,
												mediaId: item.videoId ?? undefined,
											});
											const searchResult: Array<PlayerItem> = resultVideo
												? resultVideo.map((videoItem: Video) => {
														const actorId = videoItem.person
															? videoItem.person
																	.split(/ , |,| ,|, /)
																	.filter((v) => v)
															: [];
														const organizationId = Object.keys(
															JSON.parse(videoItem.organization || "{}"),
														);
														const result: PlayerItem = {
															type: PlayerType.YouTube,
															mediaId: videoItem.videoId ?? undefined,
															title: videoItem.title ?? undefined,
															description:
																videoItem.apiData &&
																JSON.parse(videoItem.apiData).snippet
																	.description,
															viewCount: Number(videoItem.viewCount),
															channelId: videoItem.channelId ?? undefined,
															author: videoItem.channelTitle ?? undefined,
															publishedAt: videoItem.publishedAt
																? new Date(videoItem.publishedAt)
																: undefined,
															node: searchBarExternalChip({
																ids: [...actorId, ...organizationId],
																searchSuggestion: props.searchSuggestion,
																setInputValue: props.setInputValue,
																onClick: () =>
																	props.setIsPlayerFullscreen(false),
															}),
														};
														return result;
													})
												: [];
											props.setPlayerPlaylist({
												videos: searchResult,
											});
											props.setIsPlayerFullscreen(true);
										}}
									/>
								</div>
							))}
						</div>
					) : (
						<div className="py-16 text-center text-neutral-500 dark:text-neutral-400">
							検索結果が0です。
						</div>
					))}
			</div>
			{loading !== LoadingState.AllLoaded &&
				loading !== LoadingState.FastLoaded && (
					<div className="pt-6">
						<Loading />
					</div>
				)}
		</Fragment>
	);
}
