import { Home, Search, Library, Plus, Heart, ChevronLeft, ChevronRight, Film } from 'lucide-react';
import { motion } from 'motion/react';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  currentMode?: 'music' | 'movies';
  setMode?: (mode: 'music' | 'movies') => void;
}

export default function Sidebar({ isOpen, setIsOpen, currentMode = 'music', setMode }: SidebarProps) {
  return (
    <motion.div 
      initial={false}
      animate={{ width: isOpen ? 256 : 96 }}
      className="border-r border-white/10 flex flex-col p-6 gap-8 h-full bg-[#050505] text-[#F5F5F5] overflow-hidden whitespace-nowrap"
    >
      <div 
        className="flex items-center gap-4 px-2 cursor-pointer group" 
        onClick={() => setIsOpen(!isOpen)}
        title="Toggle Sidebar"
      >
        <div className="text-orange-500 min-w-[32px]">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
        </div>
        {isOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col">
            <span className="text-2xl font-black tracking-tighter uppercase italic group-hover:text-orange-500 transition-colors">SongX</span>
            <span className="text-[10px] tracking-[0.2em] opacity-40 uppercase font-bold">by The Honored Clan</span>
          </motion.div>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <button 
          onClick={() => setMode && setMode('music')}
          className={`flex items-center ${isOpen ? 'gap-4' : 'justify-center'} ${currentMode === 'music' ? 'opacity-100 text-orange-500' : 'opacity-60'} hover:opacity-100 transition-colors py-2 font-black uppercase tracking-widest text-xs group`}
        >
          <Home className={`w-6 h-6 ${currentMode === 'music' ? 'text-orange-500' : 'group-hover:text-orange-500'} transition-colors min-w-[24px]`} />
          {isOpen && <span>Music</span>}
        </button>
        <button 
          onClick={() => setMode && setMode('movies')}
          className={`flex items-center ${isOpen ? 'gap-4' : 'justify-center'} ${currentMode === 'movies' ? 'opacity-100 text-orange-500' : 'opacity-60'} hover:opacity-100 transition-colors py-2 font-black uppercase tracking-widest text-xs group`}
        >
          <Film className={`w-6 h-6 ${currentMode === 'movies' ? 'text-orange-500' : 'group-hover:text-orange-500'} transition-colors min-w-[24px]`} />
          {isOpen && <span>Movies</span>}
        </button>
        <button className={`flex items-center ${isOpen ? 'gap-4' : 'justify-center'} opacity-60 hover:opacity-100 transition-colors py-2 font-black uppercase tracking-widest text-xs group`}>
          <Search className="w-6 h-6 group-hover:text-orange-500 transition-colors min-w-[24px]" />
          {isOpen && <span>Search</span>}
        </button>
      </div>

      <div className="flex flex-col gap-4 flex-1 overflow-y-auto overflow-x-hidden">
        <div className={`flex items-center ${isOpen ? 'justify-between' : 'justify-center'} opacity-60 mb-2`}>
          <button className={`flex items-center ${isOpen ? 'gap-4' : 'justify-center'} hover:opacity-100 transition-colors font-black uppercase tracking-widest text-xs group`}>
            <Library className="w-6 h-6 group-hover:text-orange-500 transition-colors min-w-[24px]" />
            {isOpen && <span>Your Library</span>}
          </button>
          {isOpen && (
            <button className="hover:text-white hover:bg-white/10 p-1 rounded-full transition-colors">
              <Plus className="w-5 h-5" />
            </button>
          )}
        </div>
        
        <div className="mt-2 flex flex-col gap-4">
        </div>
      </div>
    </motion.div>
  );
}
