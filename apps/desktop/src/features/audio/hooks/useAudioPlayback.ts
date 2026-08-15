import { useCallback, useRef, useEffect } from 'react';
import { useAudioStore } from '../store/audioStore';
import type { EventBus } from '@ai-companion/core';
import { now, createCorrelationId, createLogger } from '@ai-companion/core';

const logger = createLogger('useAudioPlayback');

export function useAudioPlayback(eventBus: EventBus) {
  const audioContextRef = useRef<AudioContext | null>(null);
  const startTimeRef = useRef<number>(0);
  const setIsPlaying = useAudioStore((s) => s.setIsPlaying);

  const initContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new window.AudioContext({ sampleRate: 24000 });
      startTimeRef.current = audioContextRef.current.currentTime;

      eventBus.emit({
        type: 'audio:playback:started',
        metadata: { timestamp: now(), correlationId: createCorrelationId() },
      });
      setIsPlaying(true);
    }
  }, [eventBus, setIsPlaying]);

  const playPCM = useCallback(
    (samples: Float32Array, sampleRate: number) => {
      initContext();
      const audioCtx = audioContextRef.current;
      if (!audioCtx) return;

      const buffer = audioCtx.createBuffer(1, samples.length, sampleRate);
      buffer.getChannelData(0).set(samples);

      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(audioCtx.destination);

      const startAt = Math.max(audioCtx.currentTime, startTimeRef.current);
      source.start(startAt);

      startTimeRef.current = startAt + buffer.duration;

      source.onended = () => {
        if (audioCtx.currentTime >= startTimeRef.current) {
          eventBus.emit({
            type: 'audio:playback:queue_empty',
            metadata: { timestamp: now(), correlationId: createCorrelationId() },
          });
          setIsPlaying(false);
        }
      };
    },
    [initContext, eventBus, setIsPlaying]
  );

  const stopPlayback = useCallback(() => {
    if (audioContextRef.current) {
      audioContextRef.current.close().catch((err) => logger.error('Failed to close audio context', { error: err }));
      audioContextRef.current = null;
      startTimeRef.current = 0;

      eventBus.emit({
        type: 'audio:playback:stopped',
        metadata: { timestamp: now(), correlationId: createCorrelationId() },
      });
      setIsPlaying(false);
    }
  }, [eventBus, setIsPlaying]);

  // Acceptable use of useEffect for subscription here because:
  // 1. AudioContext is tied to the hook's lifecycle and cannot be serialized to the store.
  // 2. The stopPlayback callback relies on the local audioContextRef.
  // 3. Proper cleanup is implemented on unmount.
  useEffect(() => {
    const unsub = eventBus.on('audio:playback:interrupt', () => {
      stopPlayback();
    });
    return () => {
      unsub();
      stopPlayback();
    };
  }, [eventBus, stopPlayback]);

  return { playPCM, stopPlayback };
}
