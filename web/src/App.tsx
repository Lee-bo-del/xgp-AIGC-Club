import React, { useState } from 'react';
import Header from './components/Header';
import ParameterSidebar from './components/Sidebar/ParameterSidebar';
import ImageViewport from './components/Workspace/ImageViewport';
import HistoryGallery from './components/Workspace/HistoryGallery';
import SettingsModal from './components/Settings/SettingsModal';
import { AnnouncementModal } from './components/AnnouncementModal';
import { ChevronLeft, ChevronRight, Wand2, ImageIcon } from 'lucide-react';
import { Toaster } from 'sonner';
import { cn } from './utils/cn';

const App: React.FC = () => {
  const [showSettings, setShowSettings] = useState(false);
  const [isLeftOpen, setIsLeftOpen] = useState(true);
  const [mobileTab, setMobileTab] = useState<'create' | 'gallery'>('create');

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-banana-dark select-none">
      <Header onOpenSettings={() => setShowSettings(true)} />
      <main className="flex-1 flex overflow-hidden relative pt-[72px] sm:pt-[76px] px-2 sm:px-4 pb-2 sm:pb-4 gap-2 sm:gap-4">
        {/* Desktop Sidebar (30%) */}
        <div 
          className={cn(
            "hidden lg:block border-r border-banana-border overflow-y-auto glass-panel rounded-2xl scrollbar-hide transition-[width,min-width] duration-300",
            isLeftOpen ? "w-[30%] min-w-[300px]" : "w-0 min-w-0 border-r-0 overflow-hidden"
          )}
        >
          <div className="w-[30vw] min-w-[300px] h-full">
            <ParameterSidebar />
          </div>
        </div>
        
        {/* Mobile Create Tab (shows ParameterSidebar instead of drawer) */}
        <div className={cn(
          "lg:hidden flex-1 overflow-y-auto glass-panel rounded-2xl scrollbar-hide",
          mobileTab === 'create' ? "block" : "hidden"
        )}>
          <ParameterSidebar />
        </div>

        {/* Workspace (70% on desktop, full on mobile gallery tab) */}
        <div className={cn(
          "flex-1 flex-col min-w-0 bg-black/5 dark:bg-[#090a0c]/50 relative rounded-2xl overflow-hidden glass-panel border-none",
          mobileTab === 'gallery' ? "flex" : "hidden lg:flex"
        )}>
          {/* Desktop Left Sidebar Toggle Button */}
          <button 
            onClick={() => setIsLeftOpen(!isLeftOpen)}
            className="hidden lg:flex absolute left-0 top-1/2 -translate-y-1/2 z-50 w-6 h-12 bg-banana-item border border-l-0 border-banana-border rounded-r-xl items-center justify-center text-banana-text-muted hover:text-banana-text transition-colors"
          >
            {isLeftOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>



          <ImageViewport />
          <HistoryGallery />
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <div className="lg:hidden flex items-center justify-around h-[60px] bg-banana-dark border-t border-banana-border pb-safe">
        <button
          onClick={() => setMobileTab('create')}
          className={cn(
            "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-colors",
            mobileTab === 'create' ? "text-banana-primary" : "text-banana-secondary hover:text-banana-text"
          )}
        >
          <Wand2 size={20} />
          <span className="text-[10px] font-medium">创作</span>
        </button>
        <button
          onClick={() => setMobileTab('gallery')}
          className={cn(
            "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-colors",
            mobileTab === 'gallery' ? "text-banana-primary" : "text-banana-secondary hover:text-banana-text"
          )}
        >
          <ImageIcon size={20} />
          <span className="text-[10px] font-medium">画廊</span>
        </button>
      </div>

      {/* Settings Modal */}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}

      {/* Global Announcement Modal */}
      <AnnouncementModal />

      <Toaster position="top-center" theme="dark" richColors />

      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

export default App;
