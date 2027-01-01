import type React from "react";

interface EventInfoRowProps {
	label: string;
	children: React.ReactNode;
}

export const EventInfoRow = ({ label, children }: EventInfoRowProps) => (
	<div className="flex flex-wrap items-center gap-2 text-sm">
		<span className="font-bold">{label}:</span>
		{children}
	</div>
);
