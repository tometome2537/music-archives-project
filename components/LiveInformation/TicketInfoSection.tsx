import { Fragment } from "react";
import { GlassButton } from "@/components/liquid-glass";
import type { LiveInformation } from "@/contexts/ApiDataContext";
import { formatDateTime } from "./utils";

interface TicketInfoSectionProps {
	event: LiveInformation;
}

export const TicketInfoSection = ({ event }: TicketInfoSectionProps) => (
	<Fragment>
		<span className="text-sm font-bold">チケット情報:</span>
		<div className="ml-2 flex flex-wrap gap-3 text-sm">
			{event.チケット !== null && (
				<span>一般: {event.チケット.toLocaleString()}円</span>
			)}
			{event.前売りチケット !== null && (
				<span>前売: {event.前売りチケット.toLocaleString()}円</span>
			)}
			{event.学生チケット !== null && (
				<span>学生: {event.学生チケット.toLocaleString()}円</span>
			)}
			{event.女性チケット !== null && (
				<span>女性: {event.女性チケット.toLocaleString()}円</span>
			)}
			{event.配信チケット !== null && (
				<span>配信: {event.配信チケット.toLocaleString()}円</span>
			)}
			{event.ドリンク !== null && (
				<span>ドリンク: {event.ドリンク.toLocaleString()}円</span>
			)}
		</div>

		{event.配信開始日 && event.配信終了日 && (
			<div className="ml-2 text-sm">
				配信期間: {formatDateTime(event.配信開始日)} 〜{" "}
				{formatDateTime(event.配信終了日)}
			</div>
		)}

		{event.チケット購入リンク && (
			<div className="mt-2">
				<GlassButton
					asChild
					material="tinted"
					size="sm"
					className="bg-primary text-white"
				>
					<a
						href={event.チケット購入リンク}
						target="_blank"
						rel="noopener noreferrer"
					>
						チケットを購入する
					</a>
				</GlassButton>
			</div>
		)}
	</Fragment>
);
