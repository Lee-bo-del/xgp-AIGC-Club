import React, { useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Trash2, Clock } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { cn } from '../../utils/cn';

const HistoryGallery: React.FC = () => {
  const { history, currentViewId, setCurrentViewId, clearHistory } = useStore();
  const [isOpen, setIsOpen] = useState(true);

  if (history.length === 0) return null;

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="absolute -top-6 left-1/2 -translate-x-1/2 z-10 px-6 py-1 glass-panel border-b-0 rounded-t-xl flex items-center justify-center text-neon-blue/60 hover:text-neon-blue transition-colors"
      >
        {isOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </button>
      <div 
        className={cn(
          "border-t border-neon-blue/20 glass-panel rounded-none border-l-0 border-r-0 border-b-0 flex items-center px-6 gap-4 overflow-x-auto overflow-y-hidden transition-[height] duration-300",
          isOpen ? "h-[140px]" : "h-0 border-none"
        )}
      >
        {history.map((item) => (
          <button
            key={item.id}
            onClick={() => setCurrentViewId(item.id)}
            className={cn(
              "w-[84px] h-[84px] rounded-xl overflow-hidden border-2 transition-all shrink-0 group relative",
              currentViewId === item.id 
                ? "border-neon-yellow scale-[1.05] shadow-[0_0_15px_rgba(250,204,21,0.4)] z-10" 
                : "border-transparent hover:border-neon-blue/40"
            )}
          >
        {item.status === 'generating' ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-black/40 text-neon-blue/80 border border-dashed border-neon-blue/40 rounded-xl relative overflow-hidden group-hover:border-neon-blue/80 transition-colors">
            <div className="absolute inset-0 bg-neon-blue/5 animate-pulse" />
            <Clock size={20} className="mb-1.5 animate-[spin_3s_linear_infinite]" />
            <span className="text-[10px] tracking-widest font-bold">排队中</span>
          </div>
        ) : item.error || item.status === 'failed' ? (
          <div className="w-full h-full flex items-center justify-center bg-banana-item text-red-500 rounded-xl border border-red-500/20" title={item.errorMsg}>
            <AlertCircle size={20} />
          </div>
        ) : (item.url?.endsWith('.mp4') || item.model?.includes('veo') || item.url?.includes('video')) ? (
              <div className="relative w-full h-full overflow-hidden">
                <video 
                  src={item.url} 
                  autoPlay 
                  loop 
                  muted 
                  playsInline
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
              </div>
            ) : (
              <img 
                src={item.url} 
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" 
                alt="缩略图" 
              />
            )}
          </button>
        ))}
        {history.length > 0 && isOpen && (
          <button
            onClick={() => {
              if (window.confirm('确定要清除所有历史记录吗？此操作不可恢复。')) {
                clearHistory();
              }
            }}
            className="w-[84px] h-[84px] rounded-xl border border-red-500/30 text-red-500/60 hover:text-red-500 hover:bg-red-500/10 transition-all shrink-0 flex flex-col items-center justify-center gap-2 group"
            title="清空历史记录"
          >
            <Trash2 size={24} className="group-hover:scale-110 transition-transform" />
            <span className="text-[10px] opacity-80 font-medium">清空所有</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default HistoryGallery;
