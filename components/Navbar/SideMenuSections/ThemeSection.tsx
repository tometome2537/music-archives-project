import { Monitor, Moon, Sun } from "lucide-react";
import { GlassTabs } from "@/components/liquid-glass";

interface ThemeSectionProps {
	selectedMode: "light" | "dark" | "device";
	setColorMode: (mode: "light" | "dark" | "device") => void;
}

export function ThemeSection({
	selectedMode,
	setColorMode,
}: ThemeSectionProps) {
	return (
		<div className="space-y-2">
			<div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
				サイトテーマ
			</div>
			<GlassTabs
				aria-label="サイトテーマ"
				size="sm"
				value={selectedMode}
				onValueChange={(value) => setColorMode(value)}
				options={[
					{
						value: "light",
						label: "ライト",
						icon: <Sun className="size-3.5" />,
					},
					{
						value: "dark",
						label: "ダーク",
						icon: <Moon className="size-3.5" />,
					},
					{
						value: "device",
						label: "端末",
						icon: <Monitor className="size-3.5" />,
					},
				]}
				className="w-full justify-between"
			/>
		</div>
	);
}
