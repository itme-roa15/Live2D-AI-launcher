import { renderHook, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAudioPlayback } from './useAudioPlayback';
import { useAudioStore } from '../store/audioStore';
// import type { EventBus } from '@ai-companion/core';

describe('useAudioPlayback', () => {
  let mockEventBus: any;

  beforeEach(() => {
    mockEventBus = {
      on: vi.fn(),
      emit: vi.fn(),
    };

    useAudioStore.setState({
      devices: [],
      selectedDeviceId: null,
      isRecording: false,
      isPlaying: false,
      inputEnergy: 0,
    });

    const mockAudioContext = vi.fn().mockImplementation(() => ({
      createBuffer: vi.fn().mockReturnValue({
        getChannelData: vi.fn().mockReturnValue({ set: vi.fn() }),
        duration: 1,
      }),
      createBufferSource: vi.fn().mockReturnValue({
        connect: vi.fn(),
        start: vi.fn(),
      }),
      close: vi.fn().mockResolvedValue(undefined),
      currentTime: 0,
      destination: {},
    }));
    vi.stubGlobal('AudioContext', mockAudioContext);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('starts playback and emits events', () => {
    const { result } = renderHook(() => useAudioPlayback(mockEventBus));
    
    act(() => {
      result.current.playPCM(new Float32Array(10), 16000);
    });

    expect(useAudioStore.getState().isPlaying).toBe(true);
    expect(mockEventBus.emit).toHaveBeenCalledWith(expect.objectContaining({
      type: 'audio:playback:started'
    }));

    act(() => {
      result.current.stopPlayback();
    });

    expect(useAudioStore.getState().isPlaying).toBe(false);
    expect(mockEventBus.emit).toHaveBeenCalledWith(expect.objectContaining({
      type: 'audio:playback:stopped'
    }));
  });
});
