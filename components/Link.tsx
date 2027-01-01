import NextLink, { type LinkProps as NextLinkProps } from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";

export type AppLinkProps = Omit<
	AnchorHTMLAttributes<HTMLAnchorElement>,
	"href"
> &
	Partial<Omit<NextLinkProps, "href">> & {
		href?: string;
		children: ReactNode;
		underline?: "none" | "hover" | "always";
	};

export default function Link({
	children,
	href = "#",
	className,
	underline = "hover",
	...props
}: AppLinkProps) {
	const underlineClass =
		underline === "none"
			? "no-underline"
			: underline === "always"
				? "underline"
				: "hover:underline";

	return (
		<NextLink
			href={href}
			className={`text-primary transition-colors hover:text-primary-light dark:text-emerald-400 dark:hover:text-emerald-300 ${underlineClass} ${className ?? ""}`}
			{...props}
		>
			{children}
		</NextLink>
	);
}
