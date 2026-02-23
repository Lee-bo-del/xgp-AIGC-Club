import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Info, Image as ImageIcon, Download, Loader2, X } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { apiService } from '../../services/apiService';
import { Skeleton } from '../ui/Skeleton';

const ImageViewport: React.FC = () => {
  const { history, currentViewId, setPendingRefImage } = useStore();
  const [isZoomed, setIsZoomed] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  
  const currentItem = history.find(item => item.id === currentViewId);
  
  const isVideo = currentItem?.url?.endsWith('.mp4') || currentItem?.model?.includes('veo') || currentItem?.url?.includes('video');

  const onDownload = () => {
    if (!currentItem) return;
    const downloadUrl = apiService.getDownloadUrl(currentItem.url);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `banana_${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const onSetAsReference = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentItem) {
      setPendingRefImage(currentItem.url);
      // 可选：在这里可以加个轻提示
    }
  };

  return (
    <div className="flex-1 relative flex items-center justify-center p-6 sm:p-12 overflow-hidden" onClick={() => setShowInfo(false)}>
      {/* Loading State */}
      {currentItem?.status === 'generating' && (
        <div className="relative w-full max-w-[500px] aspect-square flex flex-col items-center justify-center rounded-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300">
          <Skeleton className="absolute inset-0 bg-white/5" />
          <Loader2 className="w-12 h-12 text-banana-primary animate-spin z-10" />
          <p className="text-banana-secondary text-sm font-medium mt-4 z-10">排队制作中...</p>
        </div>
      )}

      {/* Empty State */}
      {!currentItem && (
        <div className="flex flex-col items-center opacity-10 select-none">
          <span className="text-[120px] leading-none mb-4 grayscale">🍌</span>
          <p className="text-2xl font-bold mt-2 uppercase tracking-widest">AIGC-CLUB</p>
        </div>
      )}

      {/* Image Display */}
      {currentItem && currentItem.status !== 'generating' && (
        <div className="absolute inset-4 sm:inset-12 flex items-center justify-center">
          <div className="relative group w-full h-full flex items-center justify-center shadow-2xl shadow-black/40 rounded-2xl overflow-hidden bg-black/5 dark:bg-black/20">
            {isVideo ? (
              <video 
                src={currentItem.url} 
                className="max-w-full max-h-full object-contain rounded-2xl" 
                controls 
                autoPlay 
                loop 
                onClick={(e) => { e.stopPropagation(); setIsZoomed(true); setShowInfo(false); }}
              />
            ) : (
              <img 
                src={currentItem.url} 
                onClick={(e) => { e.stopPropagation(); setIsZoomed(true); setShowInfo(false); }}
                className="max-w-full max-h-full object-contain cursor-zoom-in hover:scale-[1.005] transition-transform duration-500"
              />
            )}

            {/* Actions Overlay (Inside image container, shown on hover) */}
            <div className="absolute top-4 right-4 flex gap-2.5 z-50 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <button 
                onClick={(e) => { e.stopPropagation(); setShowInfo(!showInfo); }} 
                className="w-10 h-10 rounded-full bg-white/90 shadow-[0_4px_12px_rgba(0,0,0,0.15)] flex items-center justify-center text-gray-700 hover:bg-white hover:scale-110 hover:text-black transition-all" 
                title="图片信息"
              >
                <Info size={18} strokeWidth={2.5} />
              </button>
              <button 
                onClick={onSetAsReference} 
                className="w-10 h-10 rounded-full bg-white/90 shadow-[0_4px_12px_rgba(0,0,0,0.15)] flex items-center justify-center text-gray-700 hover:bg-white hover:scale-110 hover:text-black transition-all" 
                title="填入参数"
              >
                <ImageIcon size={18} strokeWidth={2.5} />
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); onDownload(); }} 
                className="w-10 h-10 rounded-full bg-white/90 shadow-[0_4px_12px_rgba(0,0,0,0.15)] flex items-center justify-center text-gray-700 hover:bg-white hover:scale-110 hover:text-black transition-all" 
                title="下载图片"
              >
                <Download size={18} strokeWidth={2.5} />
              </button>
            </div>
          </div>

          {/* Info Panel (HUD Style) */}
          {showInfo && (
            <div 
              className="absolute top-24 right-6 w-80 glass-panel border-neon-blue/30 rounded-xl p-5 text-banana-text shadow-[0_0_30px_rgba(14,165,233,0.15)] animate-in fade-in slide-in-from-top-2 z-60 cursor-default"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-5 border-b border-neon-blue/20 pb-3">
                <span className="font-mono text-neon-blue text-xs uppercase tracking-widest flex items-center gap-1.5 opacity-90">
                  <span className="w-1 h-3 bg-neon-blue rounded-sm"></span>
                  生成数据
                </span>
                <button onClick={() => setShowInfo(false)} className="text-neon-blue/50 hover:text-neon-blue transition-colors p-1"><X size={14} /></button>
              </div>
              <div className="space-y-5 text-sm font-mono">
                <div>
                  <span className="text-neon-blue/60 text-[10px] uppercase tracking-widest block mb-1.5">提示词</span>
                  <p className="text-xs text-banana-text/90 leading-relaxed max-h-40 overflow-y-auto scrollbar-thin scrollbar-thumb-neon-blue/20 select-text pr-2 bg-black/20 p-2 rounded border border-white/5">{currentItem.prompt}</p>
                </div>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="bg-black/20 p-2 rounded border border-white/5">
                    <span className="text-neon-blue/60 text-[10px] uppercase tracking-widest block mb-1.5">模型</span>
                    <span className="truncate block font-semibold text-neon-yellow tracking-wide">{currentItem.model}</span>
                  </div>
                  <div className="bg-black/20 p-2 rounded border border-white/5">
                    <span className="text-neon-blue/60 text-[10px] uppercase tracking-widest block mb-1.5">分辨率</span>
                    <span className="font-semibold text-neon-yellow tracking-wide">{currentItem.size}</span>
                  </div>
                </div>
                <div className="bg-black/20 p-2 rounded border border-white/5">
                  <span className="text-neon-blue/60 text-[10px] uppercase tracking-widest block mb-1.5">时间</span>
                  <span className="text-xs text-banana-text/70 tracking-wider">{new Date(currentItem.timestamp).toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Fullscreen Zoom via Portal to escape parent containers */}
      {isZoomed && currentItem && createPortal(
        <div 
          className="fixed inset-0 z-[2000] bg-banana-dark/98 flex items-center justify-center p-4 cursor-zoom-out animate-in fade-in duration-200"
          onClick={() => setIsZoomed(false)}
        >
          {isVideo ? (
            <video src={currentItem.url} controls autoPlay loop className="max-w-[95%] max-h-[95%] rounded-lg shadow-2xl" />
          ) : (
            <img src={currentItem.url} className="max-w-[95%] max-h-[95%] rounded-lg shadow-2xl" alt="Zoomed" />
          )}
          <button className="absolute top-6 right-6 p-2 bg-black/10 hover:bg-black/20 dark:bg-white/10 dark:hover:bg-white/20 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>,
        document.body
      )}

      <style>{`
        .action-button {
          @apply w-[66px] h-[66px] bg-banana-item/80 backdrop-blur-md border border-neon-blue/30 text-neon-blue rounded-full flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-[0_0_15px_rgba(14,165,233,0.1)];
        }
        .action-button:hover {
          @apply bg-neon-blue/10 border-neon-blue shadow-[0_0_20px_rgba(14,165,233,0.3)];
        }
      `}</style>
    </div>
  );
};

export default ImageViewport;
