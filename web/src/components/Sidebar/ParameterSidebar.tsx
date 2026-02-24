import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Plus, Sparkles, X } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { apiService } from '../../services/apiService';
import { cn } from '../../utils/cn';
import { CoinIcon } from '../CoinIcon';
import { toast } from 'sonner';

const ParameterSidebar: React.FC = () => {
  const { history, addToHistory, updateHistoryItem, pendingRefImage, setPendingRefImage, generationDraft, setGenerationDraft } = useStore();
  
  // Connect directly to Zustand persisted state
  const { model, prompt, res, size, num, optMode, refImages } = generationDraft || { 
    model: 'nanobananapro', prompt: '', res: '1K', size: '1024x1024', num: 1, optMode: 'lossless', refImages: [] 
  };

  const setModel = (v: string) => setGenerationDraft({ model: v });
  const setPrompt = (v: string) => setGenerationDraft({ prompt: v });
  const setRes = (v: string) => setGenerationDraft({ res: v });
  const setSize = (v: string) => setGenerationDraft({ size: v });
  const setNum = (v: number) => setGenerationDraft({ num: v });
  const setOptMode = (v: 'lossless' | 'clarity') => setGenerationDraft({ optMode: v });
  const setRefImages = (newImages: typeof refImages) => setGenerationDraft({ refImages: newImages });
  
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [isRatioDropdownOpen, setIsRatioDropdownOpen] = useState(false);
  const [isResDropdownOpen, setIsResDropdownOpen] = useState(false);
  const modelOptions = [
    { value: 'nanobananapro', label: 'Nano Banana Pro', cost: 5 },
    { value: 'nanobananapro-2k', label: 'Nano Banana Pro 2K', cost: 7 },
    { value: 'nanobananapro-4k', label: 'Nano Banana Pro 4K', cost: 8 },
    { value: 'image-optimization', label: 'Magic Image', cost: 2 }
  ];

  const ratioOptions = [
    { value: '1024x1024', label: '1:1', w: 12, h: 12 },
    { value: '832x1216', label: '2:3', w: 10, h: 14 },
    { value: '1216x832', label: '3:2', w: 14, h: 10 },
    { value: '896x1152', label: '3:4', w: 10, h: 13 },
    { value: '1152x896', label: '4:3', w: 13, h: 10 },
    { value: '1024x1280', label: '4:5', w: 11, h: 14 },
    { value: '1280x1024', label: '5:4', w: 14, h: 11 },
    { value: '720x1280', label: '9:16', w: 9, h: 16 },
    { value: '1280x720', label: '16:9', w: 16, h: 9 },
    { value: '1536x640', label: '21:9', w: 18, h: 8 },
  ];

  const currentModel = modelOptions.find(o => o.value === model) || modelOptions[0];
  const currentCost = currentModel.cost * num;
  const currentRatio = ratioOptions.find(o => o.value === size) || ratioOptions[0];

  useEffect(() => {
    const handleClickOutside = () => {
      setIsModelDropdownOpen(false);
      setIsRatioDropdownOpen(false);
      setIsResDropdownOpen(false);
    };
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  // 多图管理
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const isOptimization = model === 'image-optimization';

  // 监听并应用待添加的参考图
  useEffect(() => {
    if (pendingRefImage) {
      if (isOptimization) {
        setRefImages([{ preview: pendingRefImage, url: pendingRefImage }]);
      } else if (refImages.length < 5) {
        setRefImages([...refImages, { preview: pendingRefImage, url: pendingRefImage }]);
      }
      setPendingRefImage(null);
    }
  }, [pendingRefImage, refImages, setPendingRefImage, isOptimization]);

  // 处理文件添加
  const handleFiles = useCallback((files: FileList | File[]) => {
    const maxFiles = isOptimization ? 1 : 5;
    const validFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
    
    if (isOptimization) {
      if (validFiles.length > 0) {
        const file = validFiles[0];
        const reader = new FileReader();
        reader.onload = (e) => {
          setRefImages([{ file, preview: e.target?.result as string }]);
        };
        reader.readAsDataURL(file);
      }
    } else {
      const remainingSlots = maxFiles - refImages.length;
      const filesToAdd = validFiles.slice(0, remainingSlots);
      
      const filePromises = filesToAdd.map(file => {
        return new Promise<{file: File, preview: string, url: string}>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            resolve({ file, preview: e.target?.result as string, url: '' });
          };
          reader.readAsDataURL(file);
        });
      });

      Promise.all(filePromises).then(newImages => {
        setRefImages([...refImages, ...newImages].slice(0, maxFiles));
      });
    }
  }, [refImages, isOptimization]);

  // 全局粘贴监听
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      
      const files: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) files.push(file);
        }
      }
      if (files.length > 0) handleFiles(files);
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleFiles]);

  const removeImage = (index: number) => {
    setRefImages(refImages.filter((_, i) => i !== index));
  };

  // 排序逻辑
  const handleDragStart = (index: number) => {
    setDragIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index) return;
    
    // 实时预览排序结果
    const newItems = [...refImages];
    const draggedItem = newItems[dragIndex];
    newItems.splice(dragIndex, 1);
    newItems.splice(index, 0, draggedItem);
    setRefImages(newItems);
    setDragIndex(index);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
  };

  const pendingCount = history.filter(h => h.status === 'generating').length;

  const onGenerate = async () => {
    // Check if there are already too many pending tasks (optional safety limit)
    if (pendingCount >= 3) {
      toast.error('当前排队任务过多，请稍后再试');
      return;
    }

    if ((!isOptimization && !prompt) || (isOptimization && refImages.length === 0)) return;
    
    // Check balance logic (if it was added previously, or just proceed)
    const taskIds = Array.from({ length: num }).map(() => Math.random().toString(36).substring(7));
    
    // Add placeholder items immediately
    taskIds.forEach(id => {
       addToHistory({
        id,
        url: '', // Empty initially
        prompt: isOptimization ? `[图像优化 - ${optMode === 'lossless' ? '无损放大' : '清晰度增强'}]` : prompt,
        model,
        size,
        timestamp: Date.now(),
        status: 'generating'
      });
    });

    toast.success('任务已加入队列');

    // Run async in background without blocking
    (async () => {
      try {
        // 批量上传图片 (包括恢复的 Base64 预热)
        // 每次都重新上传参考图，避免服务器清理后 URL 失效（404）
        const uploadPromises = refImages.map(async (img) => {
          if (img.file) {
            return await apiService.uploadFile(img.file);
          }
          if (img.preview && img.preview.startsWith('data:image')) {
            const res = await fetch(img.preview);
            const blob = await res.blob();
            const file = new File([blob], `restored_${Date.now()}.png`, { type: blob.type });
            return await apiService.uploadFile(file);
          }
          // 无源数据时回退到缓存 URL（兜底）
          if (img.url) return img.url;
          return '';
        });
        
        const uploadedUrls = await Promise.all(uploadPromises);
        const filteredUrls = uploadedUrls.filter(u => u !== '');

        // Update the store with the resolved URLs so we don't re-upload them later
        const newRefImages = refImages.map((img, idx) => ({
          ...img,
          url: uploadedUrls[idx] || img.url
        }));
        setGenerationDraft({ refImages: newRefImages });

        const urls = await apiService.generateImage({
          prompt: isOptimization ? '' : prompt,
          model,
          size,
          num,
          imageUrls: filteredUrls,
          optMode: isOptimization ? optMode : undefined
        });

        // Update successful tasks
        urls.forEach((url, i) => {
          if (taskIds[i]) {
            updateHistoryItem(taskIds[i], { url, status: 'success' });
          }
        });

        // If returned fewer URLs than requested, mark others as failed
        if (urls.length < num) {
             for (let i = urls.length; i < num; i++) {
                updateHistoryItem(taskIds[i], { error: true, errorMsg: '上游返回结果缺失', status: 'failed' });
             }
        }
        toast.success(`成功生成 ${urls.length} 张图片！`);

      } catch (e: unknown) {
        const error = e as Error;
        const msg = error.message || '生成失败，请重试';
        taskIds.forEach(id => {
           updateHistoryItem(id, { error: true, errorMsg: msg, status: 'failed' });
        });
        toast.error(msg);
      }
    })();
  };

  return (
    <div className="p-6 flex flex-col gap-6 h-full overflow-y-auto scrollbar-thin scrollbar-thumb-black/10 dark:scrollbar-thumb-white/10">
      <section>
        <p className="text-[15px] font-bold text-banana-secondary tracking-wider mb-3 flex items-center gap-2">
          <span className="w-1 h-4 bg-white/20 rounded-sm"></span>
          模型
        </p>
        <div className="relative">
          <button 
            onClick={(e) => { e.stopPropagation(); setIsModelDropdownOpen(!isModelDropdownOpen); setIsRatioDropdownOpen(false); setIsResDropdownOpen(false); }}
            className="w-full flex items-center justify-between glass-panel text-banana-text p-3 rounded-xl hover:border-neon-blue transition-colors focus:outline-none"
          >
            <span>{currentModel.label}</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 font-medium">{currentCost} <CoinIcon size={14} /></span>
              <span className="opacity-40 text-xs text-banana-secondary">▼</span>
            </div>
          </button>
          
          {isModelDropdownOpen && (
            <div className="absolute top-full left-0 right-0 mt-2 py-1 glass-panel rounded-xl shadow-[0_0_15px_rgba(14,165,233,0.15)] overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-100">
              {modelOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => {
                    setModel(opt.value);
                    if (opt.value === 'nanobananapro') setRes('1K');
                    else if (opt.value === 'nanobananapro-2k') setRes('2K');
                    else if (opt.value === 'nanobananapro-4k') setRes('4K');
                    setIsModelDropdownOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2.5 hover:bg-black/5 dark:hover:bg-white/10 transition-colors text-sm",
                    model === opt.value ? "bg-black/5 dark:bg-white/5 text-banana-primary" : "text-banana-text"
                  )}
                >
                  <span>{opt.label}</span>
                  <span className={cn(
                    "flex items-center gap-1",
                    model === opt.value ? "text-banana-primary" : "text-banana-text-muted"
                  )}>{opt.cost} <CoinIcon size={14} /></span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section>
        <div className="flex justify-between items-center mb-3">
          <p className="text-[15px] font-bold text-banana-secondary tracking-wider flex items-center gap-2">
            <span className="w-1 h-4 bg-white/20 rounded-sm"></span>
            {isOptimization ? '上传待优化图片' : '上传参考图'} <span className="text-xs opacity-70 font-normal">({refImages.length}/{isOptimization ? 1 : 5})</span>
          </p>
        </div>
        
        <div 
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFiles(e.dataTransfer.files); }}
          className={cn(
            "grid grid-cols-5 gap-2 p-3 min-h-[100px] glass-panel rounded-2xl transition-all",
            isDragging ? "border-neon-blue bg-neon-blue/5 shadow-[0_0_15px_rgba(14,165,233,0.2)]" : "border-banana-border"
          )}
        >
          {refImages.map((img, i) => (
            <div 
              key={i} 
              draggable 
              tabIndex={0}
              onDragStart={() => handleDragStart(i)}
              onDragOver={(e) => handleDragOver(e, i)}
              onDragEnd={handleDragEnd}
              onKeyDown={(e) => {
                if (e.key === 'Delete' || e.key === 'Backspace') {
                  e.preventDefault();
                  removeImage(i);
                }
              }}
              className={cn(
                "relative aspect-square rounded-lg overflow-hidden group cursor-move transition-transform focus:outline-none focus:ring-2 focus:ring-neon-blue",
                dragIndex === i ? "opacity-40 scale-90" : "opacity-100"
              )}
            >
              <img src={img.preview} className="w-full h-full object-cover pointer-events-none" />
              <button 
                onClick={(e) => { e.stopPropagation(); removeImage(i); }}
                className="absolute top-1 right-1 p-1 bg-black/60 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X size={12} />
              </button>
            </div>
          ))}
          
          {refImages.length < (isOptimization ? 1 : 5) && (
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="aspect-square border border-dashed border-banana-border rounded-lg flex flex-col items-center justify-center gap-1 hover:border-banana-primary hover:bg-white/5 transition-all"
            >
              <Plus size={20} className="opacity-30" />
              <span className="text-[9px] opacity-30">上传</span>
            </button>
          )}
        </div>
        
        <input 
          type="file" 
          ref={fileInputRef}
          className="hidden" 
          accept="image/*" 
          multiple
          onChange={(e) => e.target.files && handleFiles(e.target.files)} 
        />
        <p className="text-[10px] text-banana-secondary mt-2 px-1 text-center opacity-60">
          拖拽图片到此区域，按 Ctrl+V 粘贴，或选中按 Del 删除
        </p>
      </section>

      {!isOptimization && (
        <>
          <section className="relative group">
            <p className="text-[15px] font-bold text-banana-secondary tracking-wider mb-3 flex items-center gap-2">
              <span className="w-1 h-4 bg-white/20 rounded-sm"></span>
              提示词
            </p>
            <textarea 
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="描述你想要生成的内容..."
              className="w-full min-h-[160px] glass-panel rounded-xl p-4 text-sm text-banana-text focus:border-neon-blue focus:shadow-[0_0_15px_rgba(14,165,233,0.1)] outline-none resize-none leading-relaxed transition-all"
            />
          </section>

          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-2 relative">
              <p className="text-xs font-bold text-banana-secondary opacity-90 px-1 tracking-wider">分辨率</p>
              <button 
                onClick={(e) => { e.stopPropagation(); setIsResDropdownOpen(!isResDropdownOpen); setIsModelDropdownOpen(false); setIsRatioDropdownOpen(false); }}
                className="w-full flex items-center justify-between glass-panel text-banana-text text-xs p-2.5 rounded-xl hover:border-neon-blue transition-colors focus:outline-none focus:shadow-[0_0_10px_rgba(14,165,233,0.1)]"
              >
                <span>{res}</span>
                <span className="opacity-40 text-[10px] text-banana-secondary">▼</span>
              </button>

              {isResDropdownOpen && (
                <div className="absolute bottom-[110%] left-0 w-full py-1 glass-panel bg-banana-sidebar/95 backdrop-blur-xl border border-banana-border rounded-xl shadow-[0_-4px_20px_rgba(0,0,0,0.5)] overflow-hidden z-50 animate-in fade-in slide-in-from-bottom-2 duration-100 max-h-[240px] overflow-y-auto scrollbar-thin">
                  {['1K', '2K', '4K'].map((opt) => (
                    <button
                      key={opt}
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setRes(opt);
                        if (opt === '1K') setModel('nanobananapro');
                        else if (opt === '2K') setModel('nanobananapro-2k');
                        else if (opt === '4K') setModel('nanobananapro-4k');
                        setIsResDropdownOpen(false); 
                      }}
                      className={cn(
                        "w-full flex justify-start px-3 py-2 hover:bg-black/20 dark:hover:bg-white/10 transition-colors text-sm",
                        res === opt ? "bg-black/10 dark:bg-white/5 text-banana-primary" : "text-banana-text"
                      )}
                    >
                      <span>{opt}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2 relative">
              <p className="text-xs font-bold text-banana-secondary opacity-90 px-1 tracking-wider">宽高比</p>
              <button 
                onClick={(e) => { e.stopPropagation(); setIsRatioDropdownOpen(!isRatioDropdownOpen); setIsModelDropdownOpen(false); setIsResDropdownOpen(false); }}
                className="w-full flex items-center justify-between glass-panel text-banana-text text-xs p-2.5 rounded-xl hover:border-neon-blue transition-colors focus:outline-none focus:shadow-[0_0_10px_rgba(14,165,233,0.1)]"
              >
                <div className="flex items-center gap-2">
                  <div className="w-[18px] h-[18px] flex items-center justify-center border border-current rounded-[2px] opacity-70" style={{ width: currentRatio.w, height: currentRatio.h }}></div>
                  <span>{currentRatio.label}</span>
                </div>
                <span className="opacity-40 text-[10px] text-banana-secondary">▼</span>
              </button>

              {isRatioDropdownOpen && (
                <div className="absolute bottom-[110%] left-0 w-[140%] py-1 glass-panel bg-banana-sidebar/95 backdrop-blur-xl border border-banana-border rounded-xl shadow-[0_-4px_20px_rgba(0,0,0,0.5)] overflow-hidden z-50 animate-in fade-in slide-in-from-bottom-2 duration-100 max-h-[240px] overflow-y-auto scrollbar-thin">
                  {ratioOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={(e) => { e.stopPropagation(); setSize(opt.value); setIsRatioDropdownOpen(false); }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2 hover:bg-black/20 dark:hover:bg-white/10 transition-colors text-sm",
                        size === opt.value ? "bg-black/10 dark:bg-white/5 text-banana-primary" : "text-banana-text"
                      )}
                    >
                      <div className="w-5 flex justify-center">
                        <div className="border border-current rounded-[2px]" style={{ width: opt.w, height: opt.h }}></div>
                      </div>
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold text-banana-secondary opacity-90 px-1 tracking-wider">数量</p>
              <select 
                value={num}
                onChange={(e) => setNum(Number(e.target.value))}
                className="glass-panel text-banana-text text-xs p-2.5 rounded-xl focus:border-neon-blue focus:shadow-[0_0_10px_rgba(14,165,233,0.1)] outline-none transition-all"
              >
                {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>
        </>
      )}

      {isOptimization && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <p className="section-title">模式</p>
            <div className="flex bg-banana-item rounded-lg p-1 border border-banana-border">
              <button
                onClick={() => setOptMode('lossless')}
                className={cn(
                  "px-4 py-1.5 rounded-md text-xs font-medium transition-colors",
                  optMode === 'lossless' ? "bg-black/10 dark:bg-white/10 text-banana-text" : "text-banana-secondary hover:text-banana-text"
                )}
              >
                无损放大
              </button>
              <button
                onClick={() => setOptMode('clarity')}
                className={cn(
                  "px-4 py-1.5 rounded-md text-xs font-medium transition-colors",
                  optMode === 'clarity' ? "bg-black/10 dark:bg-white/10 text-banana-text" : "text-banana-secondary hover:text-banana-text"
                )}
              >
                清晰度增强
              </button>
            </div>
          </div>
          <p className="text-xs text-banana-secondary px-1 leading-relaxed">
            {optMode === 'lossless' 
              ? '无损放大模式会尽可能保留原图细节，同时提升分辨率，适合已经很清晰但需要更大尺寸的图片。' 
              : '清晰度增强模式会尝试修复模糊、噪点，提升整体画质和质感，适合有些模糊的老照片或低画质网图。'}
          </p>
        </section>
      )}

      <button 
        disabled={pendingCount >= 3 || (!isOptimization && !prompt) || (isOptimization && refImages.length === 0)}
        onClick={onGenerate}
        className={cn(
          "mt-auto py-4 w-full text-center flex items-center justify-center gap-2 tracking-wide text-[15px]",
          (!isOptimization && prompt && pendingCount < 3) || (isOptimization && refImages.length > 0 && pendingCount < 3)
            ? "neon-button" 
            : "neon-button opacity-30 cursor-not-allowed border-banana-border text-banana-text-muted hover:scale-100 hover:border-banana-border shadow-none"
        )}
      >
        <Sparkles size={18} />
        <span className="flex items-center gap-1">
          {pendingCount >= 3 ? '队列已满...' : '开始生成'}
          <span className="flex items-center gap-0.5 ml-1 opacity-80 text-sm font-medium">({currentCost} <CoinIcon size={14} />)</span>
        </span>
      </button>
    </div>
  );
};

export default ParameterSidebar;
