export interface HistoryItem {
  id: string;
  url: string;
  prompt: string;
  model: string;
  size: string;
  timestamp: number;
  status?: 'generating' | 'success' | 'failed';
  error?: boolean;
  errorMsg?: string;
}

export interface AppSettings {
  apiKey: string;
  apiUrl: string;
  pythonServerUrl: string;
  lastReadAnnouncementId?: string;
}

export interface GenerationParams {
  model: string;
  prompt: string;
  size: string;
  num: number;
  imageUrls?: string[]; // 支持最多 5 张参考图
  optMode?: 'lossless' | 'clarity'; // 图像优化模式
}

