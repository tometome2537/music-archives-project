interface ArtistChipListProps {
	artists: string;
}

export const ArtistChipList = ({ artists }: ArtistChipListProps) => (
	<div className="flex flex-wrap gap-1.5">
		{artists.split(",").map((artist) => (
			<span
				key={artist.trim()}
				className="glass-subtle rounded-full px-2.5 py-0.5 text-xs font-medium"
			>
				{artist.trim()}
			</span>
		))}
	</div>
);
