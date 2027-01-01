"use client";

import { Menu } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { Dispatch, SetStateAction } from "react";
import { useEffect, useRef, useState } from "react";
import { GlassButton } from "@/components/liquid-glass";
import { useBrowserInfoContext } from "@/contexts/BrowserInfoContext";
import SideMenu from "./SideMenu";

type NavbarProps = {
	setNavbarHeight?: Dispatch<SetStateAction<number | undefined>>;
	children?: React.ReactNode;
	style?: React.CSSProperties;
};

export default function Navbar(props: NavbarProps) {
	const { isMobile } = useBrowserInfoContext();
	const [menu, setMenu] = useState<boolean>(false);
	const navbarRef = useRef<HTMLElement | null>(null);
	const [navbarHeight, setNavbarHeight] = useState<number | undefined>(
		undefined,
	);

	useEffect(() => {
		if (typeof window === "undefined") return;
		const updateNavHeight = () => {
			if (navbarRef.current) {
				const height = navbarRef.current.clientHeight;
				if (props.setNavbarHeight) {
					props.setNavbarHeight(height);
				}
				setNavbarHeight(height);
			}
		};

		updateNavHeight();
		window.addEventListener("resize", updateNavHeight);

		const observer =
			typeof ResizeObserver !== "undefined" && navbarRef.current
				? new ResizeObserver(updateNavHeight)
				: null;
		if (observer && navbarRef.current) {
			observer.observe(navbarRef.current);
		}

		return () => {
			window.removeEventListener("resize", updateNavHeight);
			observer?.disconnect();
		};
	}, [props.setNavbarHeight]);

	return (
		<>
			<header
				ref={navbarRef}
				className="glass-surface fixed inset-x-0 top-0 z-40 border-x-0 border-t-0"
				style={props.style}
			>
				<div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-3 py-2 sm:px-5">
					{!isMobile && (
						<>
							<GlassButton
								aria-label="メニューを開く"
								size="sm"
								className="size-10 !px-0"
								onClick={() => setMenu(true)}
							>
								<Menu className="size-5" />
							</GlassButton>
							<Link
								href="/"
								className="shrink-0 overflow-hidden rounded-xl transition-transform hover:scale-105"
							>
								<Image
									src="/icon_border_radius.png"
									alt="ぷらそにかアーカイブスロゴ"
									width={34}
									height={34}
								/>
							</Link>
							<div className="flex-1" />
						</>
					)}

					<div className={isMobile ? "w-full" : "w-[70%]"}>
						{isMobile && (
							<div className="mb-1.5 flex items-center justify-between">
								<Link href="/" className="shrink-0 overflow-hidden rounded-xl">
									<Image
										src="/icon_border_radius.png"
										alt="ぷらそにかアーカイブスロゴ"
										width={36}
										height={36}
									/>
								</Link>
								<GlassButton
									aria-label="メニューを開く"
									size="sm"
									className="size-9 !px-0"
									onClick={() => setMenu(true)}
								>
									<Menu className="size-5" />
								</GlassButton>
							</div>
						)}
						{props.children}
					</div>

					{!isMobile && <div className="flex-1" />}
				</div>
			</header>

			<div style={{ height: navbarHeight ?? 64 }} aria-hidden="true" />

			<SideMenu open={menu} onClose={() => setMenu(false)} />
		</>
	);
}
