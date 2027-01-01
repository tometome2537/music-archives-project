"use client";

import { useEffect } from "react";
import { useColorModeContext } from "@/contexts/ThemeContext";
import packageJson from "@/package.json";
import { AppleMusicSection } from "./SideMenuSections/AppleMusicSection";
import { BetaSiteLinkSection } from "./SideMenuSections/BetaSiteLinkSection";
import { ContactSection } from "./SideMenuSections/ContactSection";
import { CopyrightSection } from "./SideMenuSections/CopyrightSection";
import { HeaderSection } from "./SideMenuSections/HeaderSection";
import { LegalSection } from "./SideMenuSections/LegalSection";
import { OfficialLinkSection } from "./SideMenuSections/OfficialLinkSection";
import { ProjectLinkSection } from "./SideMenuSections/ProjectLinkSection";
import { SpecialThanksSection } from "./SideMenuSections/SpecialThanksSection";
import { ThemeSection } from "./SideMenuSections/ThemeSection";

interface SideMenuProps {
	open: boolean;
	onClose: () => void;
}

export default function SideMenu({ open, onClose }: SideMenuProps) {
	const { selectedMode, setColorMode } = useColorModeContext();

	useEffect(() => {
		if (!open) return;
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [open, onClose]);

	if (!open) return null;

	return (
		<div
			className="fixed inset-0 z-50 flex"
			role="dialog"
			aria-modal="true"
			aria-label="サイドメニュー"
		>
			<button
				type="button"
				aria-label="サイドメニューを閉じる"
				className="fixed inset-0 cursor-default bg-black/35 backdrop-blur-xs transition-opacity"
				onClick={onClose}
			/>
			<aside className="glass-surface relative z-10 flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto rounded-r-3xl border-l-0 py-3">
				<ul className="divide-y divide-black/10 dark:divide-white/10">
					<li className="pb-2">
						<HeaderSection onClose={onClose} />
					</li>
					<li className="py-2">
						<AppleMusicSection setMenu={onClose} />
					</li>
					<li className="py-2">
						<OfficialLinkSection />
					</li>
					<li className="px-4 py-3">
						<ThemeSection
							selectedMode={selectedMode}
							setColorMode={(mode) => {
								setColorMode(mode);
								onClose();
							}}
						/>
					</li>
					<li className="py-2">
						<ProjectLinkSection />
						<ContactSection />
					</li>
					<li className="py-2">
						<SpecialThanksSection onClose={onClose} />
					</li>
					<li className="py-2">
						<LegalSection />
					</li>
					<li className="py-2">
						<BetaSiteLinkSection />
					</li>
					<li className="pt-2">
						<CopyrightSection onClose={onClose} version={packageJson.version} />
					</li>
				</ul>
			</aside>
		</div>
	);
}
