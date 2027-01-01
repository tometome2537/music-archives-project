"use client";

import { usePathname } from "next/navigation";
import {
	type ReactElement,
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { GlassTabs } from "@/components/liquid-glass";
import { useBrowserInfoContext } from "@/contexts/BrowserInfoContext";

export type TabMap = {
	value: string;
	icon: ReactElement;
	label: string;
	scrollTo: number;
	children: ReactNode;
	onClick?: () => void;
};

export default function useTabScroll(
	tabMaps: TabMap[],
	setIsPlayerFullscreen: (value: React.SetStateAction<boolean>) => void,
) {
	const { isMobile } = useBrowserInfoContext();
	const pathname = usePathname();

	const tabMapsRef = useRef<TabMap[]>(tabMaps);
	tabMapsRef.current = tabMaps;

	const [activeTab, setActiveTab] = useState<string>(() => {
		const tabName = pathname.split("/")[1] ?? "";
		const tab = tabMaps.find((x) => x.value === tabName);
		return tab?.value ?? "";
	});
	const activeTabRef = useRef<string>(activeTab);
	activeTabRef.current = activeTab;

	const scrollContainerRef = useRef<HTMLDivElement | null>(null);
	const [isTabScrolling, setIsTabScrolling] = useState(false);

	const isProgrammaticScrollRef = useRef(false);
	const programmaticTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
		null,
	);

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

	useEffect(() => {
		const tabName = pathname.split("/")[1] ?? "";
		const tab = tabMapsRef.current.find((x) => x.value === tabName);
		if (tab && tab.value !== activeTabRef.current) {
			setActiveTab(tab.value);
		}
	}, [pathname]);

	const isInitialMountRef = useRef(true);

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

	const mainContents = (): React.ReactNode => {
		return (
			<div ref={scrollContainerRef} className="w-full overflow-x-scroll">
				<div className="flex w-full">
					{tabMaps.map((x) => (
						<div
							key={x.value}
							className={`h-screen w-full flex-[0_0_100%] overflow-y-scroll ${
								isTabScrolling
									? "border-r border-black/10 dark:border-white/10"
									: ""
							}`}
						>
							<main className="mx-auto w-full max-w-7xl px-3 pb-[40vh] sm:px-6">
								{x.children}
							</main>
						</div>
					))}
				</div>
			</div>
		);
	};

	const tabs = (): React.ReactNode => {
		if (tabMaps.length < 2) return null;

		const tabKey = (v: string) => (v === "" ? "__home__" : v);
		const fromKey = (k: string) => (k === "__home__" ? "" : k);

		return (
			<div className="pointer-events-none flex w-full shrink-0 justify-center px-3 pb-3 pt-1.5">
				<GlassTabs
					aria-label="メインナビゲーション"
					size="lg"
					value={tabKey(activeTab)}
					onValueChange={(nextKey) => {
						const nextVal = fromKey(nextKey);
						const idx = tabMaps.findIndex((t) => t.value === nextVal);
						setActiveTab(nextVal);
						setIsPlayerFullscreen(false);
						if (idx !== -1) {
							scrollToTabIndex(idx, "smooth");
						}
					}}
					options={tabMaps.map((x) => ({
						value: tabKey(x.value),
						icon: x.icon,
						label: isMobile ? "" : x.label,
						"aria-label": x.label,
					}))}
					className="pointer-events-auto shadow-lg"
				/>
			</div>
		);
	};

	return {
		mainContents,
		tabs,
		activeTab,
		setActiveTab,
	};
}
