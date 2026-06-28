export interface Track {
  id: string;
  title: string;
  artist: string;
  coverUrl: string;
  duration?: string;
  isLive?: boolean;
  viewers?: string;
  previewUrl?: string;
  url?: string;
}

export interface YoutubeVideo {
  id: string;
  title: string;
  duration: string;
  thumbnail: string;
  url: string;
  embedUrl: string;
  author?: string;
}

export interface DownloadLink {
  quality: string;
  url: string;
}
