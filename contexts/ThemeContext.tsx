"use client";

import Cookies from "js-cookie";
import React, { useEffect, useState } from "react";
import { GlassSurfaceProvider } from "@/components/liquid-glass";

/** カラーモードの選択オプション */
export type ColorModeChoice = "light" | "dark" | "device";
export type ResolvedColorMode = "light" | "dark";

interface ColorModeContextType {
	/** 選択中のカラーモード */
	selectedMode: ColorModeChoice;
	/** 実際に適用されているカラーモード */
	resolvedMode: ResolvedColorMode;
	/** カラーモードを設定する関数 */
	setColorMode: (colorMode: ColorModeChoice) => void;
	toggleColorMode: () => void;
}

const ColorModeContext = React.createContext<ColorModeContextType>({
	selectedMode: "device",
	resolvedMode: "dark",
	setColorMode: () => {},
	toggleColorMode: () => {},
});

export const ThemeRegistry = (props: {
	children: React.ReactNode;
	initColorMode: ColorModeChoice;
}) => {
	// デフォルトをダークモードにすることで、深夜にサイトを開いた際の一瞬の白背景を防ぐ
	const [prefersDark, setPrefersDark] = useState<boolean>(true);
	const [selectedMode, setSelectedMode] = useState<ColorModeChoice>(
		props.initColorMode,
	);

	useEffect(() => {
		const mql = window.matchMedia("(prefers-color-scheme: dark)");
		setPrefersDark(mql.matches);
		const listener = (e: MediaQueryListEvent) => setPrefersDark(e.matches);
		mql.addEventListener("change", listener);
		return () => mql.removeEventListener("change", listener);
	}, []);

	const resolvedMode: ResolvedColorMode =
		selectedMode !== "device" ? selectedMode : prefersDark ? "dark" : "light";

	useEffect(() => {
		const root = document.documentElement;
		root.classList.toggle("dark", resolvedMode === "dark");
		root.style.colorScheme = resolvedMode;
	}, [resolvedMode]);

	const colorMode = React.useMemo<ColorModeContextType>(
		() => ({
			selectedMode,
			resolvedMode,
			setColorMode: (nextMode: ColorModeChoice) => {
				Cookies.set("colorMode", nextMode);
				setSelectedMode(nextMode);
			},
			toggleColorMode: () => {
				const nextMode: ColorModeChoice =
					resolvedMode === "light" ? "dark" : "light";
				Cookies.set("colorMode", nextMode);
				setSelectedMode(nextMode);
			},
		}),
		[selectedMode, resolvedMode],
	);

	return (
		<ColorModeContext.Provider value={colorMode}>
			<GlassSurfaceProvider surface="hybrid">
				{props.children}
			</GlassSurfaceProvider>
		</ColorModeContext.Provider>
	);
};

export const useColorModeContext = (): ColorModeContextType =>
	React.useContext(ColorModeContext);
