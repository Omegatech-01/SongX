import { Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Volume2, Mic2, Download, Loader2, ChevronDown, Heart, Clock, ListPlus, ChevronLeft } from 'lucide-react';
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Track } from '../types';

interface BottomPlayerProps {
  currentTrack: Track | null;
}

export default function BottomPlayer({ currentTrack }: BottomPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isLoadingStream, setIsLoadingStream] = useState(false);
  const [streamUrls, setStreamUrls] = useState<{audio: string | null, video: string | null}>({ audio: null, video: null });
  const [isVideoMode, setIsVideoMode] = useState(false);
  
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isRepeating, setIsRepeating] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);

  const mediaRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (mediaRef.current) {
      mediaRef.current.loop = isRepeating;
    }
  }, [isRepeating, streamUrls]);
  const scrubberRef = useRef<HTMLDivElement>(null);
  const fullScrubberRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentTrack) {
      setStreamUrls({ audio: null, video: null });
      setIsPlaying(false);
      setIsLoadingStream(true);
      setCurrentTime(0);
      setDuration(0);
      setIsVideoMode(false);
      
      fetch(`/api/stream/track?query=${encodeURIComponent(currentTrack.title + " " + currentTrack.artist)}`)
        .then(res => res.json())
        .then(data => {
          const mp3 = data.data?.mp3?.url;
          const mp4 = data.data?.mp4?.url;
          if (mp3 || mp4) {
            setStreamUrls({ audio: mp3 || mp4, video: mp4 || null });
          } else {
            console.error("No stream found", data);
          }
        })
        .catch(e => console.error("Stream fetch failed", e))
        .finally(() => setIsLoadingStream(false));
    }
  }, [currentTrack]);

  useEffect(() => {
    const media = mediaRef.current;
    if (media && (streamUrls.audio || streamUrls.video)) {
      const activeUrl = (isVideoMode && streamUrls.video) ? streamUrls.video : (streamUrls.audio || streamUrls.video);
      
      if (media.src !== activeUrl) {
        const wasPlaying = isPlaying;
        media.src = activeUrl || "";
        media.load();
        if (wasPlaying) {
          media.play().catch(e => console.error("Playback failed after switch", e));
        }
      }
      
      const updateTime = () => {
        if (!isDragging) setCurrentTime(media.currentTime);
      };
      const updateDuration = () => {
        if (isFinite(media.duration) && !isNaN(media.duration)) {
          setDuration(media.duration);
        }
      };
      const onEnded = () => setIsPlaying(false);
      const onPlay = () => setIsPlaying(true);
      const onPause = () => setIsPlaying(false);

      media.addEventListener('timeupdate', updateTime);
      media.addEventListener('loadedmetadata', updateDuration);
      media.addEventListener('durationchange', updateDuration);
      media.addEventListener('ended', onEnded);
      media.addEventListener('play', onPlay);
      media.addEventListener('pause', onPause);
      
      return () => {
        media.removeEventListener('timeupdate', updateTime);
        media.removeEventListener('loadedmetadata', updateDuration);
        media.removeEventListener('durationchange', updateDuration);
        media.removeEventListener('ended', onEnded);
        media.removeEventListener('play', onPlay);
        media.removeEventListener('pause', onPause);
      };
    }
  }, [streamUrls, isVideoMode, isDragging]);

  useEffect(() => {
    if (mediaRef.current && (streamUrls.audio || streamUrls.video)) {
      if (isPlaying) {
        mediaRef.current.play().catch(e => console.error("Playback failed", e));
      } else {
        mediaRef.current.pause();
      }
    }
  }, [isPlaying]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!isDragging || !duration || !mediaRef.current) return;
      const ref = isFullscreen ? fullScrubberRef.current : scrubberRef.current;
      if (!ref) return;
      
      const bounds = ref.getBoundingClientRect();
      const percent = Math.max(0, Math.min(1, (e.clientX - bounds.left) / bounds.width));
      mediaRef.current.currentTime = percent * duration;
      setCurrentTime(percent * duration);
    };

    const handlePointerUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
    }
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDragging, duration, isFullscreen]);

  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  const executeDownload = async (type: 'audio' | 'video') => {
    if (!currentTrack) return;
    
    setShowDownloadMenu(false);
    setIsDownloading(true);
    try {
      const query = `${currentTrack.title} ${currentTrack.artist}`;
      const filename = `${currentTrack.title} - ${currentTrack.artist}.${type === 'video' ? 'mp4' : 'mp3'}`;
      
      const res = await fetch(`/api/download/robust?query=${encodeURIComponent(query)}&type=${type}&filename=${encodeURIComponent(filename)}`);
      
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

  const handleDownload = () => {
    setShowDownloadMenu(true);
  };

  const formatTime = (time: number) => {
    if (isNaN(time) || !isFinite(time) || time < 0) return '0:00';
    const m = Math.floor(time / 60);
    const s = Math.floor(time % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!mediaRef.current || !duration) return;
    const ref = isFullscreen ? fullScrubberRef.current : scrubberRef.current;
    if (!ref) return;
    
    setIsDragging(true);
    const bounds = ref.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (e.clientX - bounds.left) / bounds.width));
    mediaRef.current.currentTime = percent * duration;
    setCurrentTime(percent * duration);
  };

  if (!currentTrack) return null;

  return (
    <>
      <video
        ref={mediaRef}
        playsInline
        crossOrigin="anonymous"
        className={`fixed left-1/2 -translate-x-1/2 z-[150] w-full max-w-[95vw] md:max-w-[600px] aspect-video rounded-2xl shadow-2xl object-cover transition-all duration-300 ${
          isFullscreen && isVideoMode ? 'top-24 opacity-100 scale-100' : 'top-24 opacity-0 scale-95 pointer-events-none'
        }`}
      />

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
            className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/90 backdrop-blur-md"
          >
            <Loader2 className="w-16 h-16 text-orange-500 animate-spin mb-6" />
            <h2 className="text-2xl font-black uppercase tracking-widest text-white mb-2">Preparing Download</h2>
            <p className="text-gray-400 font-mono text-sm tracking-widest">Resolving highest quality audio stream...</p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isFullscreen && (
          <motion.div 
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-[100] bg-[#121212] flex flex-col"
          >
            {/* Ambient Background */}
            <div 
              className="absolute inset-0 opacity-30 blur-[100px] pointer-events-none"
              style={{
                backgroundImage: `url(${currentTrack.coverUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            />
            
            {/* Header */}
            <div className="relative z-10 flex items-center justify-between p-6">
              <button onClick={() => setIsFullscreen(false)} className="p-2 text-white hover:bg-white/10 rounded-full transition-colors">
                <ChevronDown className="w-8 h-8" />
              </button>
              <div className="flex flex-col items-center max-w-[60%]">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50 mb-1">Playing from search</span>
                <span className="font-bold text-white text-sm truncate w-full text-center">{currentTrack.artist}</span>
              </div>
              <button className="p-2 text-white hover:bg-white/10 rounded-full transition-colors">
                <ListPlus className="w-6 h-6" />
              </button>
            </div>

            {/* Main Content */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-8 pb-10">
              
              <div className="relative w-full max-w-[320px] aspect-square mb-12 flex items-center justify-center">
                {/* The video element is moved outside AnimatePresence to preserve playback state */}
                
                <div 
                  style={{ 
                    animation: 'spin 20s linear infinite', 
                    animationPlayState: isPlaying ? 'running' : 'paused',
                    opacity: isVideoMode ? 0 : 1,
                    pointerEvents: isVideoMode ? 'none' : 'auto'
                  }}
                  className="w-full aspect-square rounded-full overflow-hidden shadow-2xl relative border-4 border-white/5 transition-opacity duration-300"
                >
                  <div className="absolute inset-0 rounded-full shadow-[inset_0_0_50px_rgba(0,0,0,0.5)] z-10 pointer-events-none" />
                  <img src={currentTrack.coverUrl} alt="Cover" className="w-full h-full object-cover" />
                  {/* Center hole */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-[#121212] rounded-full z-20 border border-white/10" />
                </div>
              </div>

              <div className="w-full max-w-md flex flex-col gap-6">
                <div className="flex items-end justify-between">
                  <div className="flex flex-col overflow-hidden mr-4">
                    <h2 className="text-2xl font-black uppercase italic tracking-tighter text-white truncate">{currentTrack.title}</h2>
                    <div className="flex items-center gap-3">
                      <p className="text-sm uppercase font-bold tracking-widest text-white/60 truncate">{currentTrack.artist}</p>
                      {streamUrls.video && (
                        <button 
                          onClick={() => setIsVideoMode(!isVideoMode)}
                          className={`px-2 py-0.5 rounded text-[9px] uppercase font-bold tracking-wider border ${isVideoMode ? 'bg-orange-500 text-black border-orange-500' : 'bg-transparent text-white/50 border-white/20 hover:text-white hover:border-white/50 transition-colors'}`}
                        >
                          Video
                        </button>
                      )}
                    </div>
                  </div>
                  <button className="text-white hover:text-orange-500 transition-colors pb-1">
                    <Heart className="w-7 h-7" />
                  </button>
                </div>

                {/* Scrubber */}
                <div className="flex flex-col gap-2 mt-4">
                  <div 
                    ref={fullScrubberRef}
                    onPointerDown={handlePointerDown}
                    className="h-6 flex items-center relative group cursor-pointer w-full"
                  >
                    <div className="w-full h-2 bg-white/10 rounded-full relative overflow-visible group-hover:bg-white/20 transition-colors">
                      <div 
                        className="absolute top-0 left-0 h-full bg-orange-500 rounded-full transition-all"
                        style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
                      >
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-4 h-4 bg-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold text-white/50">{formatTime(currentTime)}</span>
                    <span className="text-[11px] font-mono font-bold text-white/50">{formatTime(duration)}</span>
                  </div>
                </div>

                {/* Controls */}
                <div className="flex items-center justify-between mt-4">
                  <button 
                    onClick={() => setIsShuffling(!isShuffling)}
                    className={`${isShuffling ? 'text-orange-500' : 'text-white/70 hover:text-white'} transition-colors`}
                  >
                    <Shuffle className="w-6 h-6" />
                  </button>
                  <button 
                    onClick={() => {
                      if (mediaRef.current) {
                        mediaRef.current.currentTime = Math.max(0, currentTime - 15);
                        setCurrentTime(mediaRef.current.currentTime);
                      }
                    }}
                    className="text-white hover:scale-110 transition-transform"
                  >
                    <SkipBack className="w-10 h-10 fill-current" />
                  </button>
                  <button 
                    onClick={() => { if (streamUrls.audio || streamUrls.video) setIsPlaying(!isPlaying); }}
                    disabled={isLoadingStream}
                    className="w-20 h-20 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-lg disabled:opacity-50"
                  >
                    {isLoadingStream ? (
                      <Loader2 className="w-8 h-8 animate-spin" />
                    ) : isPlaying ? (
                      <Pause className="w-10 h-10 fill-current" />
                    ) : (
                      <Play className="w-10 h-10 fill-current ml-2" />
                    )}
                  </button>
                  <button 
                    onClick={() => {
                      if (mediaRef.current) {
                        mediaRef.current.currentTime = Math.min(duration, currentTime + 15);
                        setCurrentTime(mediaRef.current.currentTime);
                      }
                    }}
                    className="text-white hover:scale-110 transition-transform"
                  >
                    <SkipForward className="w-10 h-10 fill-current" />
                  </button>
                  <button 
                    onClick={() => setIsRepeating(!isRepeating)}
                    className={`${isRepeating ? 'text-orange-500' : 'text-white/70 hover:text-white'} transition-colors`}
                  >
                    <Repeat className="w-6 h-6" />
                  </button>
                </div>
                
                <div className="flex items-center justify-between mt-6 px-4">
                  <button className="flex flex-col items-center gap-1 text-white/50 hover:text-white transition-colors">
                    <Clock className="w-5 h-5" />
                    <span className="text-[9px] uppercase font-bold tracking-widest">Timer</span>
                  </button>
                  <button 
                    onClick={handleDownload}
                    disabled={isDownloading}
                    className="flex flex-col items-center gap-1 text-orange-500 hover:text-orange-400 transition-colors disabled:opacity-50"
                  >
                    {isDownloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                    <span className="text-[9px] uppercase font-bold tracking-widest">Download</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="h-24 bg-black/90 backdrop-blur-xl border-t border-white/5 px-4 md:px-10 flex items-center justify-between z-50 select-none relative">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-white/5">
           {isPlaying && (
             <motion.div 
               className="h-full bg-orange-500"
               style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
               transition={{ duration: 0.1, ease: 'linear' }}
             />
           )}
        </div>

        <div className="flex items-center gap-3 md:gap-4 w-[200px] md:w-[300px]">
          <div 
            onClick={() => setIsFullscreen(true)}
            className="relative group overflow-hidden rounded-lg cursor-pointer shrink-0"
          >
            <img src={currentTrack.coverUrl} alt="Cover" className={`w-12 h-12 md:w-14 md:h-14 object-cover shadow-md transition-transform duration-300 ${isPlaying ? 'scale-105' : ''}`} />
            {isLoadingStream ? (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <Loader2 className="w-5 h-5 text-orange-500 animate-spin" />
              </div>
            ) : (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <ChevronDown className="w-6 h-6 text-white transform rotate-180" />
              </div>
            )}
          </div>
          <div 
            className="flex flex-col justify-center overflow-hidden cursor-pointer group"
            onClick={() => setIsFullscreen(true)}
          >
            <span className="font-black uppercase italic tracking-tighter text-[#F5F5F5] group-hover:underline truncate w-full text-sm md:text-base">{currentTrack.title}</span>
            <span className="text-[10px] md:text-[11px] opacity-50 uppercase font-bold tracking-widest text-[#F5F5F5] group-hover:underline truncate w-full">{currentTrack.artist}</span>
          </div>
        </div>

        <div className="flex flex-col items-center flex-1 max-w-xl gap-2 px-2 md:px-4 hidden sm:flex">
          <div className="flex items-center gap-6 md:gap-8">
            <button 
              onClick={() => setIsShuffling(!isShuffling)}
              className={`${isShuffling ? 'text-orange-500 opacity-100' : 'opacity-50 hover:opacity-100 text-[#F5F5F5]'} transition-opacity hidden md:block`}
            >
              <Shuffle className="w-4 h-4 md:w-5 md:h-5" />
            </button>
            <button 
              onClick={() => {
                if (mediaRef.current) {
                  mediaRef.current.currentTime = Math.max(0, currentTime - 15);
                  setCurrentTime(mediaRef.current.currentTime);
                }
              }}
              className="opacity-100 hover:scale-110 transition-transform text-[#F5F5F5]"
            >
              <SkipBack className="w-5 h-5 md:w-6 md:h-6 fill-current" />
            </button>
            
            <button 
              onClick={() => {
                if (streamUrls.audio || streamUrls.video) setIsPlaying(!isPlaying);
              }}
              disabled={isLoadingStream}
              className="w-10 h-10 md:w-12 md:h-12 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <AnimatePresence mode="wait">
                {isLoadingStream ? (
                  <motion.div key="loading" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.1 }}>
                    <Loader2 className="w-5 h-5 md:w-6 md:h-6 animate-spin" />
                  </motion.div>
                ) : isPlaying ? (
                  <motion.div key="pause" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.1 }}>
                    <Pause className="w-5 h-5 md:w-6 md:h-6 fill-current" />
                  </motion.div>
                ) : (
                  <motion.div key="play" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.1 }}>
                    <Play className="w-5 h-5 md:w-6 md:h-6 fill-current ml-1" />
                  </motion.div>
                )}
              </AnimatePresence>
            </button>
            
            <button 
              onClick={() => {
                if (mediaRef.current) {
                  mediaRef.current.currentTime = Math.min(duration, currentTime + 15);
                  setCurrentTime(mediaRef.current.currentTime);
                }
              }}
              className="opacity-100 hover:scale-110 transition-transform text-[#F5F5F5]"
            >
              <SkipForward className="w-5 h-5 md:w-6 md:h-6 fill-current" />
            </button>
            <button 
              onClick={() => setIsRepeating(!isRepeating)}
              className={`${isRepeating ? 'text-orange-500 opacity-100' : 'opacity-50 hover:opacity-100 text-[#F5F5F5]'} transition-opacity hidden md:block`}
            >
              <Repeat className="w-4 h-4 md:w-5 md:h-5" />
            </button>
          </div>
          
          <div className="w-full flex items-center gap-3 md:gap-4">
            <span className="text-[9px] md:text-[10px] font-mono opacity-40 text-[#F5F5F5]">{formatTime(currentTime)}</span>
            <div 
              ref={scrubberRef}
              onPointerDown={handlePointerDown}
              className="flex-1 h-4 flex items-center relative group cursor-pointer"
            >
              <div className="w-full h-1 md:h-1.5 bg-white/10 rounded-full relative overflow-visible group-hover:bg-white/20 transition-colors">
                <div 
                  className="absolute top-0 left-0 h-full bg-white group-hover:bg-orange-500 rounded-full transition-colors"
                  style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
                >
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-3 h-3 bg-white rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            </div>
            <span className="text-[9px] md:text-[10px] font-mono opacity-40 text-[#F5F5F5]">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Mobile Play Button */}
        <div className="flex items-center sm:hidden mr-2">
           <button 
              onClick={() => {
                if (streamUrls.audio || streamUrls.video) setIsPlaying(!isPlaying);
              }}
              disabled={isLoadingStream}
              className="w-10 h-10 bg-transparent text-white flex items-center justify-center disabled:opacity-50"
            >
              {isLoadingStream ? (
                <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
              ) : isPlaying ? (
                <Pause className="w-8 h-8 fill-current" />
              ) : (
                <Play className="w-8 h-8 fill-current ml-1" />
              )}
            </button>
        </div>

        <div className="hidden sm:flex items-center gap-2 justify-end w-[150px] md:w-[300px] text-[#F5F5F5]">
          <button className="p-2 text-white/50 hover:text-white transition-colors flex items-center gap-2 group mr-2 hidden md:flex">
            <Mic2 className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 w-20 md:w-24">
            <Volume2 className="w-4 h-4 md:w-5 md:h-5 opacity-50 hover:opacity-100 transition-opacity cursor-pointer" />
            <div className="flex-1 h-1 bg-white/10 rounded-full relative group cursor-pointer">
              <div className="absolute top-0 left-0 h-full bg-white group-hover:bg-orange-500 transition-colors rounded-full w-2/3" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

