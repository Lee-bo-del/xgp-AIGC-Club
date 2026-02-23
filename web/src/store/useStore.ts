import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { get, set, del } from 'idb-keyval';
import type { HistoryItem, AppSettings } from '../types';

const idbStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return (await get(name)) || null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await set(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await del(name);
  },
};

export interface GenerationDraft {
  model: string;
  prompt: string;
  res: string;
  size: string;
  num: number;
  optMode: 'lossless' | 'clarity';
  refImages: { preview: string; url?: string; file?: File }[];
}

interface AppState {
  settings: AppSettings;
  history: HistoryItem[];
  currentViewId: string | null;
  isGenerating: boolean;
  pendingRefImage: string | null;
  generationDraft: GenerationDraft;
  
  setSettings: (settings: Partial<AppSettings>) => void;
  addToHistory: (item: HistoryItem) => void;
  updateHistoryItem: (id: string, updates: Partial<HistoryItem>) => void;
  setCurrentViewId: (id: string | null) => void;
  setGenerating: (val: boolean) => void; // Keeping for global locks if ever absolutely needed, but avoiding for main flow
  setPendingRefImage: (url: string | null) => void;
  clearHistory: () => void;
  setLastReadAnnouncementId: (id: string) => void;
  setGenerationDraft: (draft: Partial<GenerationDraft>) => void;
}

export const useStore = create<AppState>()(
  persist<AppState>(
    (set) => ({
      settings: {
        apiKey: '',
        apiUrl: 'https://api.aittco.com',
        pythonServerUrl: 'https://x.aittco.com',
      },
      history: [],
      currentViewId: null,
      isGenerating: false,
      pendingRefImage: null,
      generationDraft: {
        model: 'nanobananapro',
        prompt: '',
        res: '1K',
        size: '1024x1024',
        num: 1,
        optMode: 'lossless',
        refImages: []
      },
      
      setSettings: (newSettings) => set((state) => ({ 
        settings: { ...state.settings, ...newSettings } 
      })),
      
      addToHistory: (item) => set((state) => {
        // Find if it already exists (to prevent dupes during hydration/re-renders)
        const exists = state.history.some(h => h.id === item.id);
        if (exists) return state;
        const newHistory = [item, ...state.history].slice(0, 50);
        return { history: newHistory, currentViewId: item.id };
      }),
      
      updateHistoryItem: (id, updates) => set((state) => ({
        history: state.history.map(item => 
          item.id === id ? { ...item, ...updates } : item
        )
      })),
      
      setCurrentViewId: (id) => set({ currentViewId: id }),
      
      setGenerating: (val) => set({ isGenerating: val }),

      setPendingRefImage: (url) => set({ pendingRefImage: url }),

      clearHistory: () => set({ history: [], currentViewId: null }),

      setLastReadAnnouncementId: (id) => set((state) => ({
        settings: { ...state.settings, lastReadAnnouncementId: id }
      })),

      setGenerationDraft: (draft) => set((state) => ({
        generationDraft: { ...state.generationDraft, ...draft }
      })),
    }),
    {
      name: 'banana-storage',
      storage: createJSONStorage(() => idbStorage),
      partialize: (state) => ({ 
        settings: state.settings, 
        history: state.history,
        generationDraft: {
          ...state.generationDraft,
          // Remove non-serializable File objects from refImages before persisting, but keep preview (base64)
          refImages: state.generationDraft.refImages
            .map(img => ({
              preview: img.preview,
              url: img.url
            }))
        }
      }) as AppState,
    }
  )
);
