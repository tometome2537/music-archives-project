"use client";

import { Box, Container, Tab, Tabs } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { usePathname } from "next/navigation";
import {
	type ReactElement,
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { useBrowserInfoContext } from "@/contexts/BrowserInfoContext";

export type TabMap = {
	value: string;
	// icon: ReactElement<any>;
	icon: ReactElement;
	label: string;
	scrollTo: number;
	children: ReactNode;
	// タブが切り替わった時に実行する処理
	onClick?: () => void;
};

export default function useTabScroll(
	tabMaps: TabMap[],
	setIsPlayerFullscreen: (value: React.SetStateAction<boolean>) => void,
) {
	const theme = useTheme();
	const { isMobile } = useBrowserInfoContext();
	const pathname = usePathname();

	// 最新の tabMaps と activeTab をイベントリスナーやエフェクトから参照するための Ref
	const tabMapsRef = useRef<TabMap[]>(tabMaps);
	tabMapsRef.current = tabMaps;

	// 現在選択されているタブ（初期値はURLパスから決定）
	const [activeTab, setActiveTab] = useState<string>(() => {
		const tabName = pathname.split("/")[1] ?? "";
		const tab = tabMaps.find((x) => x.value === tabName);
		return tab?.value ?? "";
	});
	const activeTabRef = useRef<string>(activeTab);
	activeTabRef.current = activeTab;

	// scrollContainerRef: スクロールコンテナの要素を参照するための useRef を定義
	const scrollContainerRef = useRef<HTMLDivElement | null>(null);

	// タブ切り替えのスクロール中かどうか
	const [isTabScrolling, setIsTabScrolling] = useState(false);

	// プログラムによるスクロール中かどうか（スムーズスクロール途中にスナップで引き戻されるのを防ぐ）
	const isProgrammaticScrollRef = useRef(false);
	const programmaticTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
		null,
	);

	// 指定されたタブインデックスの位置にスクロールする関数
	const scrollToTabIndex = useCallback(
		(index: number, behavior: ScrollBehavior = "smooth") => {
			const scrollContainer = scrollContainerRef.current;
			if (!scrollContainer || index < 0) return;

			const targetLeft = scrollContainer.clientWidth * index;
			isProgrammaticScrollRef.current = true;
			if (programmaticTimeoutRef.current) {
				clearTimeout(programmaticTimeoutRef.current);
			}

			scrollContainer.scrollTo({
				left: targetLeft,
				behavior,
			});

			programmaticTimeoutRef.current = setTimeout(
				() => {
					isProgrammaticScrollRef.current = false;
					setIsTabScrolling(false);
				},
				behavior === "smooth" ? 500 : 50,
			);
		},
		[],
	);

	// URL (pathname) が外部から変更された場合のみ activeTab を同期する
	useEffect(() => {
		const tabName = pathname.split("/")[1] ?? "";
		const tab = tabMapsRef.current.find((x) => x.value === tabName);
		if (tab && tab.value !== activeTabRef.current) {
			setActiveTab(tab.value);
		}
	}, [pathname]);

	// 初回マウント判定（初回はアニメーションなしで正しい位置へ移動）
	const isInitialMountRef = useRef(true);

	// activeTab の変更時にスクロール・URL更新・onClick を実行する
	useEffect(() => {
		const index = tabMapsRef.current.findIndex(
			(item) => item.value === activeTab,
		);
		if (index === -1) return;

		const targetTab = tabMapsRef.current[index];
		const targetPath = activeTab ? `/${activeTab}` : "/";

		if (
			typeof window !== "undefined" &&
			window.location.pathname !== targetPath
		) {
			window.history.pushState(null, "", targetPath);
		}

		const behavior: ScrollBehavior = isInitialMountRef.current
			? "auto"
			: "smooth";
		isInitialMountRef.current = false;
		scrollToTabIndex(index, behavior);

		if (activeTab !== "") {
			setIsPlayerFullscreen(false);
		}
		targetTab.onClick?.();
	}, [activeTab, scrollToTabIndex, setIsPlayerFullscreen]);

	// リサイズと手動横スクロールを監視
	useEffect(() => {
		if (typeof window === "undefined") return;
		const scrollContainer = scrollContainerRef.current;
		if (!scrollContainer) return;

		let scrollTimeout: ReturnType<typeof setTimeout> | null = null;

		const handleResize = () => {
			const currentIndex = tabMapsRef.current.findIndex(
				(item) => item.value === activeTabRef.current,
			);
			if (currentIndex !== -1) {
				scrollToTabIndex(currentIndex, "auto");
			}
		};

		const snapToClosestTab = () => {
			if (isProgrammaticScrollRef.current) return;
			const containerWidth = scrollContainer.clientWidth;
			if (containerWidth <= 0) return;

			const currentTabs = tabMapsRef.current;
			if (currentTabs.length === 0) return;

			const closestIndex = Math.max(
				0,
				Math.min(
					currentTabs.length - 1,
					Math.round(scrollContainer.scrollLeft / containerWidth),
				),
			);

			const closestTab = currentTabs[closestIndex];
			if (closestTab && closestTab.value !== activeTabRef.current) {
				setActiveTab(closestTab.value);
			} else {
				scrollToTabIndex(closestIndex, "smooth");
			}
		};

		const handleScroll = () => {
			if (isProgrammaticScrollRef.current) return;
			setIsTabScrolling(true);
			if (scrollTimeout) {
				clearTimeout(scrollTimeout);
			}
			scrollTimeout = setTimeout(() => {
				snapToClosestTab();
			}, 150);
		};

		window.addEventListener("resize", handleResize);
		scrollContainer.addEventListener("scroll", handleScroll, { passive: true });

		return () => {
			window.removeEventListener("resize", handleResize);
			scrollContainer.removeEventListener("scroll", handleScroll);
			if (scrollTimeout) {
				clearTimeout(scrollTimeout);
			}
			if (programmaticTimeoutRef.current) {
				clearTimeout(programmaticTimeoutRef.current);
			}
		};
	}, [scrollToTabIndex]);

	const activeTabIndex = tabMaps.findIndex((item) => item.value === activeTab);

	const mainContents = (): React.ReactNode => {
		return (
			<Box
				ref={scrollContainerRef}
				sx={{
					// ブラウザ画面の横幅ぴったりで親要素を展開。横スクロールを可能にする。
					width: "100%",
					overflowX: "scroll",
				}}
			>
				<Box
					sx={{
						// Viewの数だけ横に並べる。
						width: "100%",
						display: "flex",
					}}
				>
					{tabMaps.map((x) => (
						<Box
							key={x.value}
							sx={{
								flex: "0 0 100%",
								width: "100%",
								height: "100vh",
								// ↓ tabViewの縦スクロールを切るのに必要。
								overflowY: "scroll",
								// scrollSnapAlign: "start",
								borderRight: isTabScrolling ? 1 : 0,
							}}
						>
							<Container
								component="main"
								sx={{
									// overflowY: isPlayerFullscreen
									//     ? "hidden"
									//     : "auto",
									paddingBottom: "40vh",
								}}
							>
								{x.children}
							</Container>
						</Box>
					))}
				</Box>
			</Box>
		);
	};

	const tabs = (): React.ReactNode => {
		return (
			<>
				{tabMaps.length >= 2 && (
					<Container
						disableGutters
						sx={{
							minWidth: "100vw",
							flexShrink: 0,
							backgroundColor: theme.palette.background.paper,
						}}
					>
						<Tabs
							value={Math.max(activeTabIndex, 0)}
							variant="fullWidth"
							sx={{
								"& .MuiTabs-flexContainer": {
									justifyContent: "space-around",
									backgroundColor: theme.palette.background.paper,
								},
								backgroundColor: theme.palette.background.paper,
							}}
						>
							{tabMaps.map((x, index) => (
								<Tab
									key={x.value}
									icon={x.icon}
									onClick={() => {
										setActiveTab(x.value);
										setIsPlayerFullscreen(false);
										scrollToTabIndex(index, "smooth");
									}}
									sx={{
										minWidth: 0,
										padding: 0,
										textTransform: "none",
									}}
									label={isMobile ? undefined : x.label}
									iconPosition="top"
								/>
							))}
						</Tabs>
					</Container>
				)}
			</>
		);
	};

	return {
		mainContents,
		tabs,
		activeTab,
		setActiveTab,
	};
}
