export enum PlayerType {
	YouTube = "YouTube",
	AppleMusic = "AppleMusic",
}

export type PlayerItem = {
	type?: PlayerType;
	mediaId?: string; // YouTubeの場合はvideoId。AppleMusicの場合はID
	audioId?: string; // Youtubeの場合はトピックチャンネルのaudioのみの動画のID
	title?: string;
	author?: string;
	short?: boolean;
	description?: string;
	viewCount?: number;
	channelId?: string;
	publishedAt?: Date;
	duration?: number;
	arWidth?: number; // 画面比率の幅
	arHeight?: number; // 画面比率の高さ
	artworkUrl?: string; // Apple Music等のアートワークURL
	url?: string; // 楽曲ページ等の外部URL
	catalogId?: string; // Apple MusicのカタログID（ライブラリ追加用）
	isLibrary?: boolean; // Apple Musicのユーザーライブラリ内の楽曲かどうか
	queueIndex?: number; // Apple Musicキュー内のインデックス
	node?: React.ReactNode;
};

export type PlayerPlaylist = {
	title?: string;
	albumCatalogId?: string;
	videos: PlayerItem[];
};
