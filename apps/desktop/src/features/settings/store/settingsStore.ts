import { create } from 'zustand';
import { persist, devtools } from 'zustand/middleware';

export interface AppSettings {
  llmEndpoint: string;
  llmModel: string;
  ttsEndpoint: string;
  live2dModelUrl: string;
  modelScale: number;
  
  setSettings: (settings: Partial<AppSettings>) => void;
}

export const useSettingsStore = create<AppSettings>()(
  devtools(
    persist(
      (set) => ({
        llmEndpoint: 'http://127.0.0.1:11434',
        llmModel: 'qwen2.5:0.5b',
        ttsEndpoint: 'http://127.0.0.1:8000/tts',
        live2dModelUrl: '', // Default empty
        modelScale: 1.0,
        
        setSettings: (newSettings) => set((state) => ({ ...state, ...newSettings })),
      }),
      {
        name: 'ai-companion-settings',
      }
    ),
    { name: 'settingsStore' }
  )
);
