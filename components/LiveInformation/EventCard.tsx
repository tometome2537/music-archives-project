import { GlassCard } from "@/components/liquid-glass";
import type { LiveInformation } from "@/contexts/ApiDataContext";
import { ArtistChipList } from "./ArtistChipList";
import { EventInfoRow } from "./EventInfoRow";
import { TicketInfoSection } from "./TicketInfoSection";
import { formatDateTime } from "./utils";

interface EventCardProps {
	event: LiveInformation;
}

export const EventCard = ({ event }: EventCardProps) => (
	<GlassCard className="mb-4 p-5">
		<h3 className="mb-1 text-lg font-bold">
			{event.タイトル || "タイトル未定"}
		</h3>

		{event.サブタイトル && (
			<p className="mb-3 text-sm text-neutral-500 dark:text-neutral-400">
				{event.サブタイトル}
			</p>
		)}

		<div className="my-2 flex flex-col gap-2">
			<EventInfoRow label="日時">
				<span className="text-sm">
					開場 {formatDateTime(event.開場)} / 開演 {formatDateTime(event.開演)}
				</span>
			</EventInfoRow>

			{event.会場 && (
				<EventInfoRow label="会場">
					<span className="text-sm">{event.会場}</span>
				</EventInfoRow>
			)}

			{event.出演者 && (
				<EventInfoRow label="出演">
					<ArtistChipList artists={event.出演者} />
				</EventInfoRow>
			)}
		</div>

		<hr className="my-3 border-black/10 dark:border-white/10" />
		<div className="my-2 flex flex-col gap-2">
			<TicketInfoSection event={event} />
		</div>

		{(event.情報元 || event.情報元X) && (
			<p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
				情報元: {event.情報元 || event.情報元X || "不明"}
			</p>
		)}
	</GlassCard>
);
