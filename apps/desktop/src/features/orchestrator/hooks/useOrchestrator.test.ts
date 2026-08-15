import { renderHook, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { useOrchestrator } from './useOrchestrator';
import { useOrchestratorStore } from '../store/orchestratorStore';
import type { EventBus } from '@ai-companion/core';

describe('useOrchestrator', () => {
  let mockEventBus: { on: Mock; emit: Mock } & EventBus;
  let listeners: Record<string, (...args: unknown[]) => void>;

  beforeEach(() => {
    listeners = {};
    mockEventBus = {
      on: vi.fn((event, callback) => {
        listeners[event] = callback;
        return vi.fn(); // unsubscribe function
      }),
      emit: vi.fn(),
    } as unknown as { on: Mock; emit: Mock } & EventBus;

    useOrchestratorStore.getState().destroyOrchestrator();
    useOrchestratorStore.setState({
      conversationState: 'IDLE',
      lastTranscript: '',
      turnId: null,
      orchestrator: null,
    });
  });

  it('should subscribe to events and return a cleanup function', () => {
    const { unmount } = renderHook(() => useOrchestrator(mockEventBus));
    
    expect(mockEventBus.on).toHaveBeenCalledWith('vad:speech:start', expect.any(Function));
    expect(mockEventBus.on).toHaveBeenCalledWith('vad:speech:end', expect.any(Function));
    expect(mockEventBus.on).toHaveBeenCalledWith('asr:transcript:final', expect.any(Function));
    expect(mockEventBus.on).toHaveBeenCalledWith('audio:playback:started', expect.any(Function));
    expect(mockEventBus.on).toHaveBeenCalledWith('audio:playback:queue_empty', expect.any(Function));

    unmount();
  });

  it('updates state on vad:speech:start', () => {
    renderHook(() => useOrchestrator(mockEventBus));
    act(() => {
      listeners['vad:speech:start']();
    });
    expect(useOrchestratorStore.getState().conversationState).toBe('USER_SPEAKING');
  });

  it('updates state and emits system:ready on vad:speech:end', () => {
    renderHook(() => useOrchestrator(mockEventBus));
    act(() => {
      listeners['vad:speech:end']({ audioSegment: new Float32Array(10) });
    });
    expect(useOrchestratorStore.getState().conversationState).toBe('THINKING');
    expect(mockEventBus.emit).toHaveBeenCalledWith(expect.objectContaining({
      type: 'system:ready'
    }));
  });

  it('updates lastTranscript on asr:transcript:final', () => {
    renderHook(() => useOrchestrator(mockEventBus));
    act(() => {
      listeners['asr:transcript:final']({ text: 'hello test' });
    });
    expect(useOrchestratorStore.getState().lastTranscript).toBe('hello test');
  });

  it('updates state to AI_SPEAKING on audio:playback:started', () => {
    renderHook(() => useOrchestrator(mockEventBus));
    act(() => {
      listeners['audio:playback:started']();
    });
    expect(useOrchestratorStore.getState().conversationState).toBe('AI_SPEAKING');
  });

  it('updates state to LISTENING on audio:playback:queue_empty', () => {
    renderHook(() => useOrchestrator(mockEventBus));
    act(() => {
      listeners['audio:playback:queue_empty']();
    });
    expect(useOrchestratorStore.getState().conversationState).toBe('LISTENING');
  });

  describe('Emotion Orchestration', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('emits emotion:user:detected event on final transcript', async () => {
      renderHook(() => useOrchestrator(mockEventBus));

      // End speech turn to initialize cancel token and increment turn ID
      act(() => {
        listeners['vad:speech:end']({ audioSegment: new Float32Array(10) });
      });

      // Emit final transcript
      act(() => {
        listeners['asr:transcript:final']({ text: 'I am so happy today!' });
      });

      // Advance timers for EmotionClassifierProvider inference (50ms delay)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });

      expect(mockEventBus.emit).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'emotion:user:detected',
          turn_id: 'turn-1',
          speaker_id: 'user',
          emotion: 'happy',
          confidence: 0.85,
          intensity: 0.75,
        })
      );
    });

    it('cancels emotion emission on barge-in (vad:speech:start)', async () => {
      renderHook(() => useOrchestrator(mockEventBus));

      act(() => {
        listeners['vad:speech:end']({ audioSegment: new Float32Array(10) });
      });

      act(() => {
        listeners['asr:transcript:final']({ text: 'I feel great' });
      });

      // User interrupts before classification completes
      act(() => {
        listeners['vad:speech:start']();
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });

      expect(mockEventBus.emit).not.toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'emotion:user:detected',
        })
      );
    });
  });
});
