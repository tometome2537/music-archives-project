import { Fragment } from "react";
import { useApiDataContext } from "@/contexts/ApiDataContext";
import { EventCard } from "../LiveInformation/EventCard";

export function LiveInformationTab() {
	const apiData = useApiDataContext("LiveInformation");

	return (
		<Fragment>
			<h2 className="mb-4 pt-4 text-xl font-bold">イベント情報</h2>
			{apiData.LiveInformation.data.length > 0 ? (
				apiData.LiveInformation.data.map((event) => (
					<EventCard key={event.id} event={event} />
				))
			) : (
				<p className="text-sm text-neutral-500 dark:text-neutral-400">
					イベント情報はありません
				</p>
			)}
		</Fragment>
	);
}
