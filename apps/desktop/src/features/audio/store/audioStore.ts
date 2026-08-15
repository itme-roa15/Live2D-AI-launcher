import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export interface AudioSlice {
  devices: MediaDeviceInfo[];
  selectedDeviceId: string | null;
  isRecording: boolean;
  isPlaying: boolean;
  inputEnergy: number;
  setDevices: (devices: MediaDeviceInfo[]) => void;
  setSelectedDeviceId: (id: string | null) => void;
  setIsRecording: (isRecording: boolean) => void;
  setIsPlaying: (isPlaying: boolean) => void;
  setEnergy: (energy: number) => void;
}

export const useAudioStore = create<AudioSlice>()(
  devtools(
    (set) => ({
      devices: [],
      selectedDeviceId: null,
      isRecording: false,
      isPlaying: false,
      inputEnergy: 0,
      setDevices: (devices: MediaDeviceInfo[]) => set({ devices }),
      setSelectedDeviceId: (selectedDeviceId: string | null) => set({ selectedDeviceId }),
      setIsRecording: (isRecording: boolean) => set({ isRecording }),
      setIsPlaying: (isPlaying: boolean) => set({ isPlaying }),
      setEnergy: (inputEnergy: number) => set({ inputEnergy }),
    }),
    { name: 'audioStore' }
  )
);
