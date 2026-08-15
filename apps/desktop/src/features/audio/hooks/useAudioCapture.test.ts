import { renderHook, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { useAudioCapture } from './useAudioCapture';
import { useAudioStore } from '../store/audioStore';
import type { EventBus } from '@ai-companion/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

describe('useAudioCapture', () => {
  let mockEventBus: { on: Mock; emit: Mock } & EventBus;

  beforeEach(() => {
    mockEventBus = {
      on: vi.fn(),
      emit: vi.fn(),
    } as unknown as { on: Mock; emit: Mock } & EventBus;

    useAudioStore.setState({
      devices: [],
      selectedDeviceId: null,
      isRecording: false,
      isPlaying: false,
      inputEnergy: 0,
    });

    Object.defineProperty(global, 'navigator', {
      value: {
        mediaDevices: {
          enumerateDevices: vi.fn().mockResolvedValue([]),
          getUserMedia: vi.fn().mockResolvedValue({
            getTracks: vi.fn().mockReturnValue([]),
          }),
        },
      },
      writable: true,
    });

    const mockAudioContext = vi.fn().mockImplementation(() => ({
      createMediaStreamSource: vi.fn().mockReturnValue({
        connect: vi.fn(),
      }),
      createScriptProcessor: vi.fn().mockReturnValue({
        connect: vi.fn(),
        disconnect: vi.fn(),
      }),
      close: vi.fn().mockResolvedValue(undefined),
      sampleRate: 16000,
    })) as Mock;
    vi.stubGlobal('AudioContext', mockAudioContext);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const createTestQueryClient = () => new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  it('enumerates devices on mount', async () => {
    const queryClient = createTestQueryClient();
    renderHook(() => useAudioCapture(mockEventBus), {
      wrapper: ({ children }: any) => {
        const React = require('react');
        return React.createElement(QueryClientProvider, { client: queryClient }, children);
      },
    });
    expect(navigator.mediaDevices.enumerateDevices).toHaveBeenCalled();
  });

  it('starts and stops capture', async () => {
    const queryClient = createTestQueryClient();
    const { result } = renderHook(() => useAudioCapture(mockEventBus), {
      wrapper: ({ children }: any) => {
        const React = require('react');
        return React.createElement(QueryClientProvider, { client: queryClient }, children);
      },
    });
    
    await act(async () => {
      await result.current.startCapture();
    });

    expect(useAudioStore.getState().isRecording).toBe(true);
    expect(mockEventBus.emit).toHaveBeenCalledWith(expect.objectContaining({
      type: 'audio:capture:started'
    }));

    act(() => {
      result.current.stopCapture();
    });

    expect(useAudioStore.getState().isRecording).toBe(false);
    expect(mockEventBus.emit).toHaveBeenCalledWith(expect.objectContaining({
      type: 'audio:capture:stopped'
    }));
  });
});
