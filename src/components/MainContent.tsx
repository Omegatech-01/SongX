import { Play, Pause, Search, Loader2, Mic2, RotateCcw, RotateCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Track, YoutubeVideo } from '../types';

interface MainContentProps {
  onPlayTrack: (track: Track) => void;
  onPlayVideo: (video: YoutubeVideo) => void;
  currentVideo: YoutubeVideo | null;
  isSidebarOpen: boolean;
  setSidebarOpen: (isOpen: boolean) => void;
  mode?: 'music' | 'movies';
}

const CATEGORY_POOL = [
  { cat: "2026 Recent Hits", query: "2026 Hits" },
  { cat: "Recent Nigerian Songs", query: "Recent Nigerian Songs" },
  { cat: "Sad & Sentimental", query: "Sad Songs" },
  { cat: "Trending Now", query: "Top Hits" },
  { cat: "Hip Hop Classics", query: "Hip Hop" },
  { cat: "Electronic Dance", query: "EDM" },
  { cat: "Workout Anthems", query: "Workout Music" },
  { cat: "Chill Vibes", query: "LoFi" },
  { cat: "Afrobeats", query: "Afrobeats" },
  { cat: "Pop Hits", query: "Pop Hits" },
  { cat: "R&B Slow Jams", query: "RnB" },
  { cat: "Country Essentials", query: "Country Hits" },
  { cat: "Anime Openings", query: "Anime" },
  { cat: "K-Pop Top Hits", query: "Kpop Hits" },
  { cat: "Reggaeton Mix", query: "Reggaeton" },
  { cat: "Acoustic Covers", query: "Acoustic Covers" },
  { cat: "Jazz Classics", query: "Jazz Music" },
  { cat: "Classical Focus", query: "Classical Music" },
  { cat: "Gaming Soundtracks", query: "Gaming Music" },
  { cat: "Indie Rock", query: "Indie Rock" },
  { cat: "Soul & Funk", query: "Soul Funk" },
  { cat: "Latin Pop", query: "Latin Pop" },
  { cat: "90s Throwbacks", query: "90s Hits" },
  { cat: "80s Anthems", query: "80s Hits" },
  { cat: "70s Classics", query: "70s Hits" },
  { cat: "Metalcore", query: "Metalcore" },
  { cat: "Punk Rock", query: "Punk Rock" },
  { cat: "Alternative Indie", query: "Alternative Indie" },
  { cat: "Lofi Hip Hop Beats", query: "Lofi Hip Hop" },
  { cat: "Synthwave", query: "Synthwave" },
  { cat: "Gospel Music", query: "Gospel" },
  { cat: "Reggae Roots", query: "Reggae" },
  { cat: "Blues Legends", query: "Blues" },
  { cat: "Folk & Americana", query: "Folk Music" },
  { cat: "House Party", query: "House Music" },
  { cat: "Techno Beats", query: "Techno" },
  { cat: "Dubstep Drops", query: "Dubstep" },
  { cat: "Trap Bangers", query: "Trap Music" },
  { cat: "UK Drill", query: "UK Drill" },
  { cat: "Grime", query: "Grime" },
];

const MOVIE_CATEGORY_POOL = [
  { cat: "Trending Now", query: "Trending Movies" },
  { cat: "Action Blockbusters", query: "Action Movies" },
  { cat: "Top Anime", query: "Top Anime" },
  { cat: "Sci-Fi & Fantasy", query: "Sci-Fi Movies" },
  { cat: "Comedy Specials", query: "Comedy" },
  { cat: "Drama Hits", query: "Drama Movies" },
  { cat: "Horror & Thriller", query: "Horror Thriller" },
  { cat: "Romance", query: "Romance Movies" },
  { cat: "Documentaries", query: "Documentary Movies" },
  { cat: "Family & Kids", query: "Family Movies" },
  { cat: "Korean Drama", query: "KDrama" },
  { cat: "Classic Cinema", query: "Classic Movies" },
];

export default function MainContent({ onPlayTrack, onPlayVideo, currentVideo, isSidebarOpen, setSidebarOpen, mode = 'music' }: MainContentProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<{ tracks: Track[], videos: YoutubeVideo[] } | null>(null);
  const [movieResults, setMovieResults] = useState<YoutubeVideo[] | null>(null);

  const [videoStreamUrl, setVideoStreamUrl] = useState<string | null>(null);
  const [isVideoLoading, setIsVideoLoading] = useState(false);

  const [homeData, setHomeData] = useState<{ category: string, tracks: Track[] }[]>([]);
  const [movieHomeData, setMovieHomeData] = useState<{ category: string, videos: YoutubeVideo[] }[]>(() => {
    try {
      const cached = localStorage.getItem('movieHomeData');
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [];
  });
  
  useEffect(() => {
    if (movieHomeData.length > 0) {
      localStorage.setItem('movieHomeData', JSON.stringify(movieHomeData));
    }
  }, [movieHomeData]);

  const [page, setPage] = useState(0);
  const [moviePage, setMoviePage] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  
  const mainVideoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);

  const togglePlay = () => {
    if (mainVideoRef.current) {
      if (isPlaying) {
        mainVideoRef.current.pause();
      } else {
        mainVideoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const skip = (amount: number) => {
    if (mainVideoRef.current) {
      mainVideoRef.current.currentTime += amount;
    }
  };

  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const [selectedVideoForAction, setSelectedVideoForAction] = useState<YoutubeVideo | null>(null);
  const [downloadOptions, setDownloadOptions] = useState<{label: string, url: string}[] | null>(null);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);

  const handleVideoClick = (video: YoutubeVideo) => {
    if (mode === 'movies') {
      setSelectedVideoForAction(video);
      setDownloadOptions(null);
    } else {
      onPlayVideo(video);
    }
  };

  const handleStreamSelected = () => {
    if (selectedVideoForAction) {
      onPlayVideo(selectedVideoForAction);
      setSelectedVideoForAction(null);
    }
  };

  const handleRequestDownloadOptions = async () => {
    if (!selectedVideoForAction) return;
    setIsLoadingOptions(true);
    try {
      const isBilibili = selectedVideoForAction.url?.includes('bilibili.tv');
      if (isBilibili) {
        const res = await fetch(`/api/download/bilidl?url=${encodeURIComponent(selectedVideoForAction.url)}`);
        const data = await res.json();
        if (data.media && data.media.length > 0) {
          setDownloadOptions(data.media.map((m: any) => ({
            label: m.quality || 'Download Video',
            url: m.url
          })));
        } else if (data.direct) {
          setDownloadOptions([{ label: 'Direct Download', url: data.direct }]);
        } else {
          alert('No download options found');
        }
      } else {
        executeDownloadDirect('video', selectedVideoForAction);
        setSelectedVideoForAction(null);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoadingOptions(false);
    }
  };

  const executeDownloadDirect = async (type: 'audio' | 'video', video: YoutubeVideo) => {
    setIsDownloading(true);
    try {
      const filename = `${video.title}.${type === 'video' ? 'mp4' : 'mp3'}`;
      const res = await fetch(`/api/download/robust?url=${encodeURIComponent(video.url)}&type=${type}&filename=${encodeURIComponent(filename)}`);
      
      if (!res.ok) throw new Error("Download API failed");
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download failed", error);
      alert("Download failed. Please try again later.");
    } finally {
      setIsDownloading(false);
    }
  };

  const triggerDirectDownload = (url: string) => {
    window.open(url, '_blank');
    setSelectedVideoForAction(null);
    setDownloadOptions(null);
  };

  const executeDownload = async (type: 'audio' | 'video') => {
    if (!currentVideo) return;
    
    setShowDownloadMenu(false);
    executeDownloadDirect(type, currentVideo);
  };

  const loadMore = async () => {
    if (isLoadingMore || searchResults) return;
    const startIndex = page * 3;
    const itemsToLoad = [];
    
    // Cycle infinitely through the pool
    for (let i = 0; i < 3; i++) {
      itemsToLoad.push(CATEGORY_POOL[(startIndex + i) % CATEGORY_POOL.length]);
    }
    
    setIsLoadingMore(true);
    try {
      const results = await Promise.all(itemsToLoad.map(item => fetch(`/api/search/spotify?query=${encodeURIComponent(item.query)}`).then(res => res.json())));
      
      const newHomeData = results.map((res, i) => ({
        category: itemsToLoad[i].cat + (page >= Math.floor(CATEGORY_POOL.length / 3) ? ` Mix ${Math.floor(page / Math.floor(CATEGORY_POOL.length / 3)) + 1}` : ""),
        tracks: res.tracks?.map((t: any) => ({
          id: t.id + Math.random().toString(),
          title: t.title,
          artist: t.artist,
          coverUrl: t.thumb,
          duration: t.duration,
          previewUrl: t.previewUrl,
          url: t.url
        })) || []
      }));
      
      setHomeData(prev => [...prev, ...newHomeData]);
      setPage(prev => prev + 1);
    } catch(e) {
      console.error(e);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const loadMoreMovies = async () => {
    if (isLoadingMore || searchResults || movieResults) return;
    const startIndex = moviePage * 3;
    const itemsToLoad = [];
    
    for (let i = 0; i < 3; i++) {
      itemsToLoad.push(MOVIE_CATEGORY_POOL[(startIndex + i) % MOVIE_CATEGORY_POOL.length]);
    }
    
    setIsLoadingMore(true);
    try {
      const results = await Promise.all(itemsToLoad.map(item => fetch(`/api/search/bili?q=${encodeURIComponent(item.query)}`).then(res => res.json())));
      
      const newHomeData = results.map((data, i) => {
        const videos: YoutubeVideo[] = data.results?.slice(0, 10).map((v: any) => ({
          id: Math.random().toString(),
          title: v.title,
          duration: v.duration,
          thumbnail: v.thumbnail,
          url: v.videoUrl,
          embedUrl: v.videoUrl,
          author: v.uploader
        })) || [];
        return {
          category: itemsToLoad[i].cat,
          videos
        };
      });
      
      setMovieHomeData(prev => [...prev, ...newHomeData]);
      setMoviePage(prev => prev + 1);
    } catch(e) {
      console.error(e);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const observer = useRef<IntersectionObserver | null>(null);
  const lastElementRef = useCallback((node: HTMLDivElement | null) => {
    if (isLoadingMore || searchResults || movieResults) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        if (mode === 'movies') {
          loadMoreMovies();
        } else {
          loadMore();
        }
      }
    });
    if (node) observer.current.observe(node);
  }, [isLoadingMore, hasMore, searchResults, movieResults, mode, moviePage, page]);

  useEffect(() => {
    if (mode === 'movies' && movieHomeData.length === 0) {
      loadMoreMovies();
    } else if (mode === 'music' && homeData.length === 0) {
      loadMore();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    if (currentVideo) {
      setIsVideoLoading(true);
      const isBilibili = currentVideo.url?.includes('bilibili.tv');
      
      if (isBilibili) {
        fetch(`/api/download/bilidl?url=${encodeURIComponent(currentVideo.url)}`)
          .then(res => res.json())
          .then(data => {
            if (data.direct) {
              setVideoStreamUrl(`/api/proxy/video?url=${encodeURIComponent(data.direct)}`);
            } else if (data.media && data.media.length > 0) {
              setVideoStreamUrl(`/api/proxy/video?url=${encodeURIComponent(data.media[0].url)}`);
            } else {
              console.error("No stream URL found", data);
            }
          })
          .catch(e => console.error("Video stream fetch error", e))
          .finally(() => setIsVideoLoading(false));
      } else {
        fetch(`/api/download/yt-mate?url=${encodeURIComponent(currentVideo.url)}`)
          .then(res => res.json())
          .then(data => {
            if (data.data?.mp4?.url) {
              setVideoStreamUrl(data.data.mp4.url);
            } else {
              console.error("No MP4 URL found", data);
            }
          })
          .catch(e => console.error("Video stream fetch error", e))
          .finally(() => setIsVideoLoading(false));
      }
    } else {
      setVideoStreamUrl(null);
    }
  }, [currentVideo]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults(null);
      setMovieResults(null);
      return;
    }
    
    setIsSearching(true);
    try {
      if (mode === 'movies') {
        const res = await fetch(`/api/search/bili?q=${encodeURIComponent(searchQuery)}`);
        const data = await res.json();
        
        const videos: YoutubeVideo[] = data.results?.map((v: any) => ({
          id: Math.random().toString(),
          title: v.title,
          duration: v.duration,
          thumbnail: v.thumbnail,
          url: v.videoUrl,
          embedUrl: v.videoUrl,
          author: v.uploader
        })) || [];
        
        setMovieResults(videos);
        setSearchResults(null);
      } else {
        const [spotifyRes, ytRes] = await Promise.all([
          fetch(`/api/search/spotify?query=${encodeURIComponent(searchQuery)}`),
          fetch(`/api/search/youtube?query=${encodeURIComponent(searchQuery)}`)
        ]);
        
        const spotifyData = await spotifyRes.json();
        const ytData = await ytRes.json();
        
        const tracks: Track[] = spotifyData.tracks?.map((t: any) => ({
          id: t.id,
          title: t.title,
          artist: t.artist,
          coverUrl: t.thumb,
          duration: t.duration,
          previewUrl: t.previewUrl,
          url: t.url
        })) || [];
        
        const videos: YoutubeVideo[] = ytData.results?.map((v: any) => ({
          id: v.id,
          title: v.title,
          duration: v.duration,
          thumbnail: v.thumbnail,
          url: v.url,
          embedUrl: v.embedUrl
        })) || [];

        setSearchResults({ tracks, videos });
        setMovieResults(null);
      }
    } catch (error) {
      console.error("Search failed", error);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="flex-1 bg-[#050505] flex flex-col relative overflow-y-auto">
      <AnimatePresence>
        {showDownloadMenu && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[250] flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm"
            onClick={() => setShowDownloadMenu(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#121212] border border-white/10 rounded-2xl p-6 w-[300px] flex flex-col gap-4 shadow-2xl"
            >
              <h3 className="text-white font-black uppercase tracking-widest text-center mb-2">Select Format</h3>
              <button 
                onClick={() => executeDownload('audio')}
                className="w-full py-3 bg-white/5 hover:bg-white/10 rounded-xl text-white font-bold tracking-wider transition-colors border border-white/5 flex items-center justify-center gap-2"
              >
                <Mic2 className="w-5 h-5" /> Audio (MP3)
              </button>
              <button 
                onClick={() => executeDownload('video')}
                className="w-full py-3 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-xl font-bold tracking-wider transition-colors border border-orange-500/20 flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5" /> Video (MP4)
              </button>
              <button 
                onClick={() => setShowDownloadMenu(false)}
                className="w-full py-3 mt-2 text-white/50 hover:text-white transition-colors text-sm font-bold uppercase tracking-widest"
              >
                Cancel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isDownloading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[250] flex flex-col items-center justify-center bg-black/90 backdrop-blur-md"
          >
            <Loader2 className="w-16 h-16 text-orange-500 animate-spin mb-6" />
            <h2 className="text-2xl font-black uppercase tracking-widest text-white mb-2">Preparing Download</h2>
            <p className="text-gray-400 font-mono text-sm tracking-widest">Resolving highest quality stream...</p>
          </motion.div>
        )}
      </AnimatePresence>
      
      <AnimatePresence>
        {selectedVideoForAction && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[250] flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm"
            onClick={() => { setSelectedVideoForAction(null); setDownloadOptions(null); }}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#121212] border border-white/10 rounded-2xl p-6 w-[350px] flex flex-col gap-4 shadow-2xl"
            >
              <h3 className="text-white font-bold text-center line-clamp-2 mb-2">{selectedVideoForAction.title}</h3>
              
              {!downloadOptions && !isLoadingOptions && (
                <div className="flex flex-col gap-3">
                  <button 
                    onClick={handleStreamSelected}
                    className="w-full py-3 bg-white/5 hover:bg-white/10 rounded-xl text-white font-bold tracking-wider transition-colors border border-white/5 flex items-center justify-center gap-2 uppercase text-sm"
                  >
                    <Play className="w-5 h-5" /> Stream Video
                  </button>
                  <button 
                    onClick={handleRequestDownloadOptions}
                    className="w-full py-3 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-xl font-bold tracking-wider transition-colors border border-orange-500/20 flex items-center justify-center gap-2 uppercase text-sm"
                  >
                    Download
                  </button>
                </div>
              )}

              {isLoadingOptions && (
                <div className="flex flex-col items-center justify-center py-6">
                  <Loader2 className="w-8 h-8 text-orange-500 animate-spin mb-4" />
                  <span className="text-xs text-gray-400 uppercase tracking-widest">Fetching Options...</span>
                </div>
              )}

              {downloadOptions && (
                <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                  <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-500 mb-2">Select Quality</h4>
                  {downloadOptions.map((opt, i) => (
                    <button 
                      key={i}
                      onClick={() => triggerDirectDownload(opt.url)}
                      className="w-full py-2.5 px-4 bg-white/5 hover:bg-white/10 rounded-xl text-left text-white text-sm font-medium transition-colors border border-white/5"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
              
              <button 
                onClick={() => { setSelectedVideoForAction(null); setDownloadOptions(null); }}
                className="w-full py-3 mt-2 text-white/50 hover:text-white transition-colors text-sm font-bold uppercase tracking-widest"
              >
                Cancel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 px-10 py-8">
        <header className="flex flex-col md:flex-row md:justify-between items-start md:items-center mb-10 gap-6">
          <h1 className="text-2xl font-black tracking-tighter uppercase italic text-[#F5F5F5] min-w-max hidden lg:block">Good evening</h1>
          
          <form onSubmit={handleSearch} className="w-full md:flex-1 md:max-w-2xl relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
              <Search className="w-5 h-5" />
            </div>
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="What do you want to listen to?" 
              className="w-full bg-white/5 border border-white/10 rounded-full py-3.5 pl-12 pr-4 text-[#F5F5F5] placeholder:text-gray-500 focus:outline-none focus:border-orange-500 focus:bg-white/10 transition-colors font-bold tracking-wider text-xs md:text-sm uppercase shadow-lg"
            />
          </form>

          <div className="flex items-center gap-4 self-end md:self-auto hidden sm:flex shrink-0">
            <button className="bg-orange-500 text-black px-6 py-2.5 rounded-full flex items-center gap-3 hover:bg-orange-600 transition-colors">
              <span className="text-xs font-black uppercase tracking-widest">Explore Premium</span>
            </button>
            <div className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center font-black text-sm cursor-pointer shadow-lg shrink-0">
              U
            </div>
          </div>
        </header>

        {currentVideo && (
          <div className="sticky top-0 z-[100] -mx-10 px-10 pt-4 pb-6 bg-[#050505]/90 backdrop-blur-xl border-b border-white/5 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.7)] transition-all">
            <motion.div 
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="w-full max-w-4xl mx-auto rounded-2xl overflow-hidden border border-white/10 shadow-[0_0_50px_rgba(255,100,0,0.1)] bg-black aspect-video relative group/video"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/50 opacity-0 group-hover/video:opacity-100 transition-opacity z-10 pointer-events-none" />
              <div className="absolute top-4 right-4 z-20 flex gap-2 opacity-0 group-hover/video:opacity-100 transition-opacity">
                <button 
                  onClick={() => setShowDownloadMenu(true)}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 rounded-full flex items-center justify-center text-black font-bold text-xs uppercase tracking-wider transition-colors shadow-xl"
                >
                  Download
                </button>
                <button onClick={() => onPlayVideo(null as any)} className="w-8 h-8 bg-black/50 hover:bg-red-500 border border-white/20 rounded-full flex items-center justify-center text-white backdrop-blur transition-all">
                  ✕
                </button>
              </div>
              
              <div className="absolute bottom-4 left-6 right-6 z-20 opacity-0 group-hover/video:opacity-100 transition-opacity">
                <h3 className="text-white font-black text-2xl tracking-tighter truncate drop-shadow-md">{currentVideo.title}</h3>
                <p className="text-white/60 font-bold uppercase tracking-widest text-xs truncate drop-shadow-md mt-1">{currentVideo.author || "Unknown"} • {currentVideo.duration}</p>
              </div>

              {isVideoLoading ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-orange-500 z-0 bg-[#0a0a0a]">
                  <Loader2 className="w-12 h-12 animate-spin mb-4" />
                  <span className="text-xs font-bold uppercase tracking-widest drop-shadow-md">Resolving Video Stream...</span>
                </div>
              ) : videoStreamUrl ? (
                <div className="w-full h-full relative">
                  <video 
                    ref={mainVideoRef}
                    src={videoStreamUrl}
                    controls={true}
                    autoPlay
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain relative z-0"
                  />
                  <div className="absolute inset-0 z-10 flex items-center justify-center gap-8 md:gap-16 opacity-0 group-hover/video:opacity-100 transition-opacity pointer-events-none">
                    <button 
                      onClick={() => skip(-10)} 
                      className="pointer-events-auto bg-black/50 hover:bg-orange-500 hover:text-black text-white p-3 md:p-4 rounded-full backdrop-blur transition-all"
                    >
                      <RotateCcw className="w-6 h-6 md:w-8 md:h-8" />
                    </button>
                    
                    <button 
                      onClick={togglePlay} 
                      className="pointer-events-auto bg-black/50 hover:bg-orange-500 hover:text-black text-white p-4 md:p-6 rounded-full backdrop-blur transition-all"
                    >
                      {isPlaying ? <Pause className="w-8 h-8 md:w-10 md:h-10 fill-current" /> : <Play className="w-8 h-8 md:w-10 md:h-10 fill-current ml-1" />}
                    </button>

                    <button 
                      onClick={() => skip(10)} 
                      className="pointer-events-auto bg-black/50 hover:bg-orange-500 hover:text-black text-white p-3 md:p-4 rounded-full backdrop-blur transition-all"
                    >
                      <RotateCw className="w-6 h-6 md:w-8 md:h-8" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white z-0 bg-[#0a0a0a]">
                  <span className="text-xs font-bold uppercase tracking-widest text-red-500 drop-shadow-md">Failed to resolve stream</span>
                </div>
              )}
            </motion.div>
          </div>
        )}

        {isSearching ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-10 h-10 text-orange-500 animate-spin" />
          </div>
        ) : movieResults ? (
          <div className="space-y-12">
            <section>
              <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-500 mb-6">Movies & Shows</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {movieResults.map((video, idx) => (
                  <motion.div
                    key={video.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 + idx * 0.05 }}
                    onClick={() => handleVideoClick(video)}
                    className="bg-zinc-900/50 hover:bg-zinc-800/80 p-4 rounded-3xl border border-white/5 transition-colors duration-300 group cursor-pointer"
                  >
                    <div className="relative aspect-video mb-4 shadow-lg rounded-2xl overflow-hidden border border-white/10">
                      <img src={video.thumbnail} alt={video.title} referrerPolicy="no-referrer" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      <div className="absolute bottom-2 right-2 bg-black/80 px-2 py-1 rounded text-[10px] font-mono font-bold">{video.duration}</div>
                      <button className="absolute inset-0 m-auto w-12 h-12 bg-orange-500 text-black rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110 shadow-xl">
                        <Play className="w-6 h-6 ml-1" fill="currentColor" />
                      </button>
                    </div>
                    <h3 className="font-bold text-[#F5F5F5] line-clamp-2 text-sm leading-tight mb-2">{video.title}</h3>
                    <p className="text-[10px] uppercase font-bold tracking-widest opacity-40">{video.author}</p>
                  </motion.div>
                ))}
              </div>
            </section>
          </div>
        ) : searchResults ? (
          <div className="space-y-12">
            {searchResults.tracks.length > 0 && (
              <section>
                <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-500 mb-6">Top Songs</h2>
                <div className="flex flex-col gap-2">
                  {searchResults.tracks.map((track, idx) => (
                    <motion.div
                      key={track.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      onClick={() => onPlayTrack(track)}
                      className="flex items-center gap-4 bg-white/5 hover:bg-white/10 p-3 rounded-xl cursor-pointer group transition-colors"
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden relative">
                        <img src={track.coverUrl} alt={track.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Play className="w-5 h-5 fill-white" />
                        </div>
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <div className="font-bold text-[#F5F5F5] group-hover:text-orange-500 transition-colors truncate">{track.title}</div>
                        <div className="text-xs text-gray-400 font-medium truncate">{track.artist}</div>
                      </div>
                      <div className="text-xs font-mono opacity-50 mr-4">{track.duration}</div>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {searchResults.videos.length > 0 && (
              <section>
                <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-500 mb-6">Related Videos</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {searchResults.videos.map((video, idx) => (
                    <motion.div
                      key={video.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.1 + idx * 0.05 }}
                      onClick={() => handleVideoClick(video)}
                      className="bg-zinc-900/50 hover:bg-zinc-800/80 p-4 rounded-3xl border border-white/5 transition-colors duration-300 group cursor-pointer"
                    >
                      <div className="relative aspect-video mb-4 shadow-lg rounded-2xl overflow-hidden border border-white/10">
                        <img src={video.thumbnail} alt={video.title} referrerPolicy="no-referrer" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        <div className="absolute bottom-2 right-2 bg-black/80 px-2 py-1 rounded text-[10px] font-mono font-bold">{video.duration}</div>
                        <button className="absolute inset-0 m-auto w-12 h-12 bg-orange-500 text-black rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110 shadow-xl">
                          <Play className="w-6 h-6 ml-1" fill="currentColor" />
                        </button>
                      </div>
                      <h3 className="font-bold text-[#F5F5F5] line-clamp-2 text-sm leading-tight mb-2">{video.title}</h3>
                      <p className="text-[10px] uppercase font-bold tracking-widest opacity-40">YouTube Video</p>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : mode === 'movies' && movieHomeData.length > 0 ? (
          <div className="space-y-12 pb-20">
            {movieHomeData.map((section, idx) => (
              <section key={idx}>
                <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-500 mb-6">{section.category}</h2>
                <div className="flex overflow-x-auto pb-6 -mx-10 px-10 gap-6 snap-x hide-scrollbar">
                  {section.videos.map((video, videoIdx) => (
                    <motion.div
                      key={video.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.1 + videoIdx * 0.05 }}
                      onClick={() => handleVideoClick(video)}
                      className="bg-zinc-900/50 hover:bg-zinc-800/80 p-4 rounded-3xl border border-white/5 transition-colors duration-300 group cursor-pointer shrink-0 w-72 snap-start"
                    >
                      <div className="relative aspect-video mb-4 shadow-lg rounded-2xl overflow-hidden border border-white/10">
                        <img src={video.thumbnail} alt={video.title} referrerPolicy="no-referrer" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        <div className="absolute bottom-2 right-2 bg-black/80 px-2 py-1 rounded text-[10px] font-mono font-bold">{video.duration}</div>
                        <button className="absolute inset-0 m-auto w-12 h-12 bg-orange-500 text-black rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110 shadow-xl">
                          <Play className="w-6 h-6 ml-1" fill="currentColor" />
                        </button>
                      </div>
                      <h3 className="font-bold text-[#F5F5F5] line-clamp-2 text-sm leading-tight mb-2">{video.title}</h3>
                      <p className="text-[10px] uppercase font-bold tracking-widest opacity-40">{video.author}</p>
                    </motion.div>
                  ))}
                </div>
              </section>
            ))}
            
            {hasMore && !movieResults && (
              <div ref={lastElementRef} className="w-full flex justify-center py-10">
                 {isLoadingMore && <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />}
              </div>
            )}
          </div>
        ) : homeData.length > 0 && mode === 'music' ? (
          <div className="space-y-12 pb-20">
            {homeData.map((section, idx) => (
              <section key={idx}>
                <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-500 mb-6">{section.category}</h2>
                <div className="flex overflow-x-auto pb-6 -mx-10 px-10 gap-6 snap-x hide-scrollbar">
                  {section.tracks.map((track, trackIdx) => (
                    <motion.div
                      key={track.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.1 + trackIdx * 0.05 }}
                      onClick={() => onPlayTrack(track)}
                      className="bg-zinc-900/50 hover:bg-zinc-800/80 p-5 rounded-3xl border border-white/5 transition-colors duration-300 group cursor-pointer shrink-0 w-48 snap-start"
                    >
                      <div className="relative aspect-square mb-5 shadow-lg rounded-2xl overflow-hidden border border-white/10">
                        <img src={track.coverUrl} alt={track.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        <button className="absolute bottom-3 right-3 w-12 h-12 bg-orange-500 text-black rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110 transform translate-y-4 group-hover:translate-y-0 shadow-xl">
                          <Play className="w-6 h-6 ml-1" fill="currentColor" />
                        </button>
                      </div>
                      <h3 className="font-black uppercase tracking-tighter text-[#F5F5F5] truncate text-sm">{track.title}</h3>
                      <p className="text-[10px] uppercase font-bold tracking-widest opacity-40 mt-1 truncate">{track.artist}</p>
                    </motion.div>
                  ))}
                </div>
              </section>
            ))}
            
            {hasMore && !searchResults && (
              <div ref={lastElementRef} className="w-full flex justify-center py-10">
                 {isLoadingMore && <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center opacity-50">
            <Loader2 className="w-12 h-12 mb-4 text-orange-500 animate-spin" />
            <span className="text-xs font-bold uppercase tracking-widest">Loading...</span>
          </div>
        )}
      </div>
    </div>
  );
}
