import React from 'react';
import { Settings, Sun, Moon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useStore } from '../store/useStore';
import { cn } from '../utils/cn';

interface HeaderProps {
  onOpenSettings: () => void;
}

const Header: React.FC<HeaderProps> = ({ onOpenSettings }) => {
  const { settings } = useStore();
  const needsApiKey = !settings.apiKey;
  const { theme, setTheme } = useTheme();

  return (
    <header className="absolute top-2 sm:top-4 left-2 sm:left-4 right-2 sm:right-4 z-100 h-[60px] px-3 sm:px-6 flex items-center justify-between rounded-xl sm:rounded-2xl glass-panel">
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-3xl sm:text-4xl select-none" style={{ filter: 'drop-shadow(0 0 8px rgba(250,204,21,0.4))' }}>🍌</span>
          <div className="flex flex-col leading-none justify-center mt-1">
            <span className="text-[15px] sm:text-[18px] font-bold tracking-tight text-banana-text mb-0.5 sm:mb-1">Nano Banana Pro</span>
            <div className="flex items-center gap-1 sm:gap-1.5">
              <span className="text-[9px] sm:text-[10px] font-medium text-banana-secondary">by</span>
              <span className="text-[9px] sm:text-[10px] font-bold text-black/90 bg-gradient-to-r from-[#fef08a] to-neon-yellow rounded-full px-1.5 sm:px-2 py-[1px] sm:py-0.5 shadow-[0_0_10px_rgba(250,204,21,0.2)] border border-[#fef08a]">AIGC-Club</span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-banana-item border border-banana-border hover:border-banana-primary flex items-center justify-center transition-all group"
        >
          <Sun size={18} className="text-banana-secondary group-hover:text-white dark:hidden sm:w-5 sm:h-5" />
          <Moon size={18} className="text-banana-secondary group-hover:text-white hidden dark:block sm:w-5 sm:h-5" />
        </button>
        
        <button 
          onClick={onOpenSettings}
          className={cn(
            "w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-banana-item border flex items-center justify-center transition-all group",
            needsApiKey 
              ? "border-banana-primary shadow-[0_0_15px_rgba(255,214,0,0.4)] animate-pulse" 
              : "border-banana-border hover:border-banana-primary"
          )}
        >
          <Settings size={18} className={cn(
            "transition-colors sm:w-5 sm:h-5",
            needsApiKey ? "text-banana-primary" : "text-banana-secondary group-hover:text-white"
          )} />
        </button>
      </div>
    </header>
  );
};

export default Header;
