import { useState } from 'react';
import Sidebar from './components/Sidebar';
import MainContent from './components/MainContent';
import BottomPlayer from './components/BottomPlayer';
import { Track, YoutubeVideo } from './types';

export default function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [mode, setMode] = useState<'music' | 'movies'>('music');
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [currentVideo, setCurrentVideo] = useState<YoutubeVideo | null>(null);
  
  return (
    <div className="h-screen w-full bg-[#050505] text-[#F5F5F5] flex flex-col font-sans overflow-hidden">
      <div className="flex-1 flex overflow-hidden">
        <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} currentMode={mode} setMode={setMode} />
        <MainContent 
          mode={mode}
          onPlayTrack={(track) => { setCurrentTrack(track); setCurrentVideo(null); }} 
          onPlayVideo={(video) => { setCurrentVideo(video); setCurrentTrack(null); }} 
          currentVideo={currentVideo}
          isSidebarOpen={isSidebarOpen}
          setSidebarOpen={setIsSidebarOpen}
        />
      </div>
      <BottomPlayer currentTrack={currentTrack} />
    </div>
  );
}
