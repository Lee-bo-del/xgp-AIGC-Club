import React, { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { useStore } from '../store/useStore';
import { apiService } from '../services/apiService';

export const AnnouncementModal: React.FC = () => {
  const { settings, setLastReadAnnouncementId } = useStore();
  const [announcement, setAnnouncement] = useState<{ id: string; content: string } | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const checkAnnouncement = async () => {
      const data = await apiService.getAnnouncement();
      if (!isMounted) return;
      
      if (data && data.id && data.content) {
        if (data.id !== settings.lastReadAnnouncementId) {
          setAnnouncement(data);
          // Add a slight delay for better UX
          setTimeout(() => {
            if (isMounted) setIsVisible(true);
          }, 800);
        }
      }
    };
    
    checkAnnouncement();
    return () => { isMounted = false; };
  }, [settings.lastReadAnnouncementId]);

  const handleDismiss = () => {
    setIsVisible(false);
    if (announcement) {
      setTimeout(() => {
        setLastReadAnnouncementId(announcement.id);
      }, 300); // Wait for exit animation
    }
  };

  if (!announcement || !isVisible) return null;

  return (
    <div className="fixed inset-0 z-[4000] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300" 
        onClick={handleDismiss} 
      />
      
      {/* Content */}
      <div className="relative w-full max-w-sm sm:max-w-md bg-banana-sidebar border border-banana-border rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-300">
        <div className="flex items-center gap-3 mb-6 text-banana-primary">
          <Megaphone size={24} className="animate-pulse" />
          <h2 className="text-lg sm:text-xl font-bold tracking-wider">系统公告</h2>
        </div>
        
        <div className="prose prose-sm prose-invert max-w-none mb-8 text-banana-text/90 whitespace-pre-wrap leading-relaxed">
          {announcement.content}
        </div>

        <button 
          onClick={handleDismiss}
          className="w-full py-3.5 bg-banana-primary text-black font-bold rounded-xl hover:bg-opacity-90 active:scale-[0.98] transition-all shadow-[0_0_15px_rgba(255,214,0,0.3)] hover:shadow-[0_0_20px_rgba(255,214,0,0.5)]"
        >
          我已了解
        </button>
      </div>
    </div>
  );
};
