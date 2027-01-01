"use client";

import { Music, UserSquare2, Users } from "lucide-react";
import react, { Fragment, useCallback } from "react";
import AppleMusicLibrary from "@/components/MainTabs/AppleMusicLibrary";
import LinkTab from "@/components/MainTabs/LinkTab";
import { TemporaryYouTubeTab } from "@/components/MainTabs/TemporaryYouTubeTab";
import Navbar from "@/components/Navbar/Navbar";
import type { MultiSearchBarSearchSuggestion } from "@/components/Navbar/SearchBar/MultiSearchBar";
import MultiSearchBar from "@/components/Navbar/SearchBar/MultiSearchBar";
import type {
	AdditionalSearchSuggestions,
	InputValue,
} from "@/components/Navbar/SearchBar/SearchBar";
import type { PlayerItem, PlayerPlaylist } from "@/components/Player/types";
import PlayerView from "@/components/PlayerView";
import type { TabMap } from "@/components/TabScroll";
import useTabScroll from "@/components/TabScroll";
import WelcomeModal from "@/components/WelcomeModal";
import type {
	BelongHistory,
	Entity,
	YouTubeAccount,
} from "@/contexts/ApiDataContext";
import { useApiDataContext } from "@/contexts/ApiDataContext";
import { useAppleMusic } from "@/contexts/AppleMusicContext";
import { useBrowserInfoContext } from "@/contexts/BrowserInfoContext";
import AppleMusicIcon from "@/icon/AppleMusicIcon";
import YouTubeIcon from "@/icon/YouTubeIcon";

export default function RootLayout() {
	const apiData = useApiDataContext(
		"YouTubeAccount",
		"Entity",
		"Music",
		"BelongHistory",
	);
	const { isMobile } = useBrowserInfoContext();
	const musicKit = useAppleMusic();

	const [inputValue, setInputValue] = react.useState<InputValue[]>([]);
	const [searchSuggestion, setSearchSuggestion] = react.useState<
		MultiSearchBarSearchSuggestion[]
	>([]);
	const [availableCategoryIds, setAvailableCategoryIds] =
		react.useState<string[]>();
	const [fixedOptionValues, setFixedOptionValues] = react.useState<string[]>();
	const [limitSearchCategory, setLimitSearchCategory] =
		react.useState<AdditionalSearchSuggestions[]>();
	const [textSuggestionCategory, setTextSuggestionCategory] =
		react.useState<AdditionalSearchSuggestions[]>();
	const [inProgressInput, setInProgressInput] = react.useState<boolean>(false);

	const [navbarHeight, setNavbarHeight] = react.useState<number | undefined>(
		undefined,
	);

	const [isPlayerFullscreen, setIsPlayerFullscreen] =
		react.useState<boolean>(false);
	const [playerItem, setPlayerItem] = react.useState<PlayerItem | undefined>(
		undefined,
	);
	const [playerPlaylist, setPlayerPlaylist] = react.useState<
		PlayerPlaylist | undefined
	>();

	const ArtistsSearchSuggestions = useCallback(() => {
		const result: MultiSearchBarSearchSuggestion[] = [];
		const artists: string[] =
			apiData?.Music?.data?.map((item) =>
				item.musicArtist ? item.musicArtist : "",
			) || [];
		const uniqueArtists: string[] = artists.filter(
			(item, index, self) => self.indexOf(item) === index,
		);

		for (const artistName of uniqueArtists) {
			if (artistName) {
				result.push({
					label: String(artistName),
					value: String(artistName),
					categoryId: "musicArtistName",
					categoryLabel: "楽曲アーティスト",
					categorySort: 20,
					icon: <Music className="size-4" />,
					queryMinLengthForSuggestions: 1,
				});
			}
		}

		return result;
	}, [apiData?.Music?.data]);

	const musicSearchSuggestions = useCallback(() => {
		const result: MultiSearchBarSearchSuggestion[] = [];

		const musicTitles: string[] =
			apiData.Music.data.map((item) =>
				item.musicTitle ? item.musicTitle : "",
			) || [];
		const uniqueMusicTitle: string[] = musicTitles.filter(
			(musicTitle, index) => musicTitles.indexOf(musicTitle) === index,
		);
		for (const musicTitle of uniqueMusicTitle) {
			if (musicTitle) {
				result.push({
					label: String(musicTitle),
					value: String(musicTitle),
					categoryId: "musicTitle",
					categoryLabel: "楽曲タイトル",
					categorySort: 19,
					queryMinLengthForSuggestions: 1,
				});
			}
		}

		return result;
	}, [apiData.Music.data]);

	const entitySearchSuggestions = useCallback(() => {
		const result: MultiSearchBarSearchSuggestion[] = [];

		const Entity: Entity[] = apiData.Entity.data;
		const YouTubeAccounts: YouTubeAccount[] = apiData.YouTubeAccount.data;

		const YMTopicAccounts: YouTubeAccount[] =
			apiData.YouTubeAccount.data.filter((item) => item.topic);
		const YMOACAccounts: YouTubeAccount[] = apiData.YouTubeAccount.data.filter(
			(item) => item.officialArtistChannel,
		);

		const checkYM = (entityId: string): boolean =>
			YMTopicAccounts.some((item) => item.entityId?.includes(entityId)) ||
			YMOACAccounts.some((item) => item.entityId?.includes(entityId));

		const belongHistory: BelongHistory[] = apiData.BelongHistory.data;
		const checkBelongPlusonica = (entityId: string): boolean =>
			belongHistory.some(
				(item) =>
					item.entityId?.includes(entityId) &&
					item.entityOrganizationId === "ぷらそにか" &&
					item.leaveDate === null,
			);

		const checkBelongPlusonicaArea = (
			entityId: string,
		): [string | null, number | null] => {
			const targetOrganizations = [
				{ name: "ぷらそにか東京", sort: 98 },
				{ name: "ぷらそにか札幌", sort: 96 },
				{ name: "ぷらそにか名古屋", sort: 94 },
				{ name: "ぷらそにか大阪", sort: 92 },
				{ name: "ぷらそにか福岡", sort: 90 },
			];

			const targetOrganizationSet = new Set(
				targetOrganizations.map((org) => org.name),
			);
			const belongList = belongHistory
				.filter((item) =>
					targetOrganizationSet.has(item.entityOrganizationId ?? ""),
				)
				.sort((a, b) => {
					if (!a.leaveDate && !b.leaveDate) return 0;
					if (!a.leaveDate) return -1;
					if (!b.leaveDate) return 1;

					return (
						new Date(b.leaveDate).getTime() - new Date(a.leaveDate).getTime()
					);
				});

			const r = belongList.find((item) => item.entityId?.includes(entityId));
			return [
				r?.entityOrganizationId ?? null,
				targetOrganizations.find(
					(item) => item.name === r?.entityOrganizationId,
				)?.sort ?? null,
			];
		};

		if (Entity.length !== 0 && YouTubeAccounts.length !== 0) {
			for (const item of Entity) {
				const pickup = checkYM(item.id ?? "");
				const belongPlusonica = checkBelongPlusonica(item.id ?? "");
				const plusonicaArea = checkBelongPlusonicaArea(item.id ?? "");

				const resultItem: MultiSearchBarSearchSuggestion = {
					sort: item.category === "person" ? 99 : 100,
					label: item.name + (pickup ? " ♪" : ""),
					value: item.id ?? "",
					filterMatchText: (item.rubyJaHiragana ?? "") + (item.id ?? ""),
					icon:
						item.category === "person" ? undefined : (
							<Users className="size-4" />
						),
					imgSrc: (() => {
						try {
							const YouTubeAccount: YouTubeAccount | undefined =
								YouTubeAccounts.find((vvv) => {
									if (vvv.entityId === null) {
										return false;
									}
									return vvv.entityId
										.split(/ , |,| ,|, /)
										.includes(item.id ?? "");
								});
							const data = YouTubeAccount
								? JSON.parse(YouTubeAccount.apiData ?? "")
								: undefined;
							return data.snippet.thumbnails.default.url;
						} catch (_error) {
							return undefined;
						}
					})(),

					categoryId: item.category === "person" ? "actor" : "organization",
					categoryLabel:
						item.category === "person"
							? plusonicaArea[0]
								? belongPlusonica
									? `${plusonicaArea[0]}`
									: `${plusonicaArea[0]}(卒業)`
								: belongPlusonica
									? "アーティスト"
									: "アーティスト(卒業)"
							: "グループ",
					categorySort:
						item.category === "person"
							? belongPlusonica
								? plusonicaArea[1]
									? pickup
										? plusonicaArea[1] + 1
										: plusonicaArea[1]
									: 81
								: plusonicaArea[1]
									? pickup
										? plusonicaArea[1] - 20
										: plusonicaArea[1] - 21
									: 69
							: pickup
								? 103
								: 102,
				};
				result.push(resultItem);
			}
		}

		return result;
	}, [
		apiData.Entity.data,
		apiData.YouTubeAccount.data,
		apiData.BelongHistory.data,
	]);

	const setActiveTabRef = react.useRef<(tabValue: string) => void>(() => {});

	const handleOpenAppleMusicInApp = useCallback(
		(entityId: string, name: string, avatarUrl?: string) => {
			const suggestion = entitySearchSuggestions().find(
				(item) => item.value === entityId,
			);
			const nextInput: InputValue = suggestion
				? {
						...suggestion,
						sort: suggestion.sort ?? 99,
						createdAt: new Date(),
					}
				: {
						label: name,
						value: entityId,
						imgSrc: avatarUrl,
						categoryId: "actor",
						categoryLabel: "アーティスト",
						sort: 99,
						createdAt: new Date(),
					};
			setInputValue([nextInput]);
			setIsPlayerFullscreen(false);
			setActiveTabRef.current("AppleMusic");
		},
		[entitySearchSuggestions],
	);

	const handleNavigateToAppleMusicTab = useCallback(() => {
		setIsPlayerFullscreen(false);
		setActiveTabRef.current("AppleMusic");
	}, []);

	const tabMaps: TabMap[] = react.useMemo(() => {
		const list: TabMap[] = [
			{
				value: "link",
				icon: (
					<UserSquare2 className="size-4 text-primary dark:text-emerald-400" />
				),
				label: "リンク集",
				children: (
					<LinkTab
						inputValue={inputValue}
						onOpenAppleMusic={handleOpenAppleMusicInApp}
					/>
				),
				scrollTo: 0,
				onClick: () => {
					setAvailableCategoryIds(["actor"]);
					setLimitSearchCategory([]);
					setFixedOptionValues([]);
					setTextSuggestionCategory([]);
				},
			},
			{
				value: "",
				icon: <YouTubeIcon className="size-4 text-[#ec2c2e]" />,
				label: "ぷらそにか",
				scrollTo: 0,
				children: (
					<TemporaryYouTubeTab
						key="tempYoutube"
						inputValue={inputValue}
						searchSuggestion={searchSuggestion}
						setInputValue={setInputValue}
						playerItem={playerItem}
						setPlayerItem={setPlayerItem}
						setPlayerPlaylist={setPlayerPlaylist}
						setIsPlayerFullscreen={setIsPlayerFullscreen}
					/>
				),
			},
			// {
			//     value: "liveInformation",
			//     icon: <CalendarMonthIcon />,
			//     label: "LIVE情報(β版)",
			//     scrollTo: 0,
			//     children: <LiveInformationTab key="liveInformation" />,
			//     onClick: () => {
			//         setAvailableCategoryIds([]);
			//         setLimitSearchCategory([]);
			//         setFixedOptionValues([]);
			//     },
			// },
		];

		if (musicKit.instance?.isAuthorized) {
			list.push({
				value: "AppleMusic",
				icon: <AppleMusicIcon className="size-4" />,
				label: "Apple Music",
				scrollTo: 0,
				children: (
					<AppleMusicLibrary key="AppleMusic" inputValue={inputValue} />
				),
			});
		}

		list.map((item, index) => {
			if (typeof window !== "undefined") {
				item.scrollTo = window.innerWidth * index;
			}
			return item;
		});

		return list;
	}, [
		musicKit,
		inputValue,
		playerItem,
		searchSuggestion,
		handleOpenAppleMusicInApp,
	]);

	const { mainContents, tabs, activeTab, setActiveTab } = useTabScroll(
		tabMaps,
		setIsPlayerFullscreen,
	);
	setActiveTabRef.current = setActiveTab;

	react.useEffect(() => {
		if (activeTab === "") {
			setAvailableCategoryIds([
				"",
				"actor",
				"organization",
				"title",
				"description",
				"specialWord_plusonica",
				"musicArtistName",
				"musicTitle",
			]);
			setLimitSearchCategory([]);
			setFixedOptionValues(["UCZx7esGXyW6JXn98byfKEIA"]);
			setTextSuggestionCategory([
				{
					sort: 20,
					categoryId: "title",
					categoryLabel: "タイトル",
				},
				{
					sort: 22,
					categoryId: "description",
					categoryLabel: "概要欄",
				},
			]);

			const result: MultiSearchBarSearchSuggestion[] = [];

			result.push({
				label: "ぷらそにか(original)",
				value: "ぷらそにか(original)",
				categoryId: "specialWord_plusonica",
				categoryLabel: "特別な検索",
				categorySort: 999,
				icon: <Music className="size-4" />,
			});
			result.push({
				label: "ぷらっとみゅーじっく♪",
				value: "ぷらっとみゅーじっく♪",
				categoryId: "specialWord_plusonica",
				categoryLabel: "特別な検索",
				categorySort: 999,
				icon: <Music className="size-4" />,
			});
			result.push(...entitySearchSuggestions());
			result.push(...ArtistsSearchSuggestions());
			result.push(...musicSearchSuggestions());

			setSearchSuggestion(result);
		} else if (activeTab === "link") {
			setAvailableCategoryIds(["actor", "organization"]);
			setLimitSearchCategory([]);
			setFixedOptionValues([]);
			setTextSuggestionCategory([]);
			setSearchSuggestion(entitySearchSuggestions());
		} else if (activeTab === "AppleMusic") {
			setAvailableCategoryIds([
				"",
				"actor",
				"organization",
				"musicArtistName",
				"musicTitle",
			]);
			setLimitSearchCategory([]);
			setFixedOptionValues([]);
			setTextSuggestionCategory([]);

			const result: MultiSearchBarSearchSuggestion[] = [];
			result.push(...entitySearchSuggestions());
			result.push(...ArtistsSearchSuggestions());
			result.push(...musicSearchSuggestions());

			setSearchSuggestion(result);
		}
	}, [
		activeTab,
		entitySearchSuggestions,
		ArtistsSearchSuggestions,
		musicSearchSuggestions,
	]);

	react.useEffect(() => {
		if (navigator.webdriver === true) {
			location.href = "https://google.com";
		}

		document.oncontextmenu = () => false;

		return () => {
			document.oncontextmenu = null;
		};
	}, []);

	const showPlayerFullscreen = isPlayerFullscreen && Boolean(playerItem?.type);
	// Navbar は fixed / z-40 で常に最前面に表示されるため、
	// モバイルでも拡大プレイヤーは Navbar の下から開始しないと上部が隠れてしまう。
	const footerTop = showPlayerFullscreen ? `${navbarHeight ?? 0}px` : "auto";

	return (
		<Fragment>
			<Navbar
				style={{
					visibility: isMobile && inProgressInput ? "hidden" : "visible",
					height: isMobile && inProgressInput ? "20vh" : undefined,
				}}
				setNavbarHeight={setNavbarHeight}
			>
				<MultiSearchBar
					style={{
						visibility: "visible",
						position: isMobile && inProgressInput ? "fixed" : undefined,
						top: isMobile && inProgressInput ? 0 : undefined,
						minWidth: isMobile && inProgressInput ? "auto" : undefined,
						width: isMobile && inProgressInput ? "90%" : undefined,
					}}
					inputValue={inputValue}
					setInputValue={setInputValue}
					searchSuggestion={searchSuggestion}
					fixedOptionValues={fixedOptionValues}
					availableCategoryIds={availableCategoryIds}
					textSuggestionCategory={textSuggestionCategory}
					dateSuggestionCategory={[]}
					limitSearchCategory={limitSearchCategory}
					showTagIcon={inputValue.length <= 2 ? true : !isMobile}
					showTagCount={isMobile ? 2 : undefined}
					searchOnChange={() => {
						setIsPlayerFullscreen(false);
					}}
					setInProgressInput={setInProgressInput}
				/>
			</Navbar>
			{mainContents()}
			<footer
				className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col"
				style={{
					top: footerTop,
					bottom: 0,
				}}
			>
				<div
					className={`relative flex min-h-0 flex-1 flex-col ${
						showPlayerFullscreen
							? "pointer-events-auto h-full"
							: "pointer-events-none"
					}`}
				>
					<PlayerView
						playerItem={playerItem}
						setPlayerItem={setPlayerItem}
						playerPlaylist={playerPlaylist}
						setPlayerPlaylist={setPlayerPlaylist}
						isPlayerFullscreen={isPlayerFullscreen}
						setIsPlayerFullscreen={setIsPlayerFullscreen}
					/>
					<div
						className={
							showPlayerFullscreen
								? "pointer-events-none absolute inset-x-0 bottom-0 z-20"
								: "pointer-events-none"
						}
					>
						{tabs()}
					</div>
				</div>
			</footer>
			<WelcomeModal onNavigateToAppleMusic={handleNavigateToAppleMusicTab} />
		</Fragment>
	);
}
