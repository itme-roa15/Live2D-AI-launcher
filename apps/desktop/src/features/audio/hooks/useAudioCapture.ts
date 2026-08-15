import { useCallback, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MicVAD } from '@ricky0123/vad-web';
import { useAudioStore } from '../store/audioStore';
import type { EventBus } from '@ai-companion/core';
import { now, createCorrelationId, createLogger } from '@ai-companion/core';

const logger = createLogger('useAudioCapture');

export function useAudioCapture(eventBus: EventBus) {
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const vadRef = useRef<MicVAD | null>(null);

  const selectedDeviceId = useAudioStore((s) => s.selectedDeviceId);
  const setIsRecording = useAudioStore((s) => s.setIsRecording);
  const setDevices = useAudioStore((s) => s.setDevices);

  // Request device enumeration using TanStack Query
  const { data: devices } = useQuery({
    queryKey: ['audio', 'devices'],
    queryFn: async () => {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter((d) => d.kind === 'audioinput');
    },
    staleTime: 30_000,
  });

  useEffect(() => {
    if (devices) {
      setDevices(devices);
    }
  }, [devices, setDevices]);

  const startCapture = useCallback(async () => {
    if (useAudioStore.getState().isRecording) {
      logger.warn('Capture is already running');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : {}),
          sampleRate: { ideal: 16000 },
          channelCount: { ideal: 1 },
          echoCancellation: { ideal: true },
          noiseSuppression: { ideal: true },
          autoGainControl: { ideal: true },
        },
      });

      const audioContext = new window.AudioContext({ sampleRate: 16000 });
      audioContextRef.current = audioContext;
      mediaStreamRef.current = stream;

      const source = audioContext.createMediaStreamSource(stream);

      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      scriptProcessorRef.current = processor;

      processor.onaudioprocess = (e) => {
        const inputBuffer = e.inputBuffer;
        const inputData = inputBuffer.getChannelData(0);

        let sum = 0;
        for (let i = 0; i < inputData.length; i++) {
          sum += inputData[i] * inputData[i];
        }
        const rms = Math.sqrt(sum / inputData.length);

        useAudioStore.getState().setEnergy(rms);

        const samples = new Float32Array(inputData);

        eventBus.emit({
          type: 'audio:frame',
          metadata: { timestamp: now(), correlationId: createCorrelationId() },
          samples,
          sampleRate: audioContext.sampleRate,
        });
      };

      source.connect(processor);
      processor.connect(audioContext.destination);

      setIsRecording(true);

      eventBus.emit({
        type: 'audio:capture:started',
        metadata: { timestamp: now(), correlationId: createCorrelationId() },
        sampleRate: audioContext.sampleRate,
        channelCount: 1,
      });

      try {
        vadRef.current = await MicVAD.new({
          onSpeechStart: () => {
            eventBus.emit({
              type: 'vad:speech:start',
              metadata: { timestamp: now(), correlationId: createCorrelationId() },
            });
          },
          onSpeechEnd: (audio: Float32Array) => {
            eventBus.emit({
              type: 'vad:speech:end',
              metadata: { timestamp: now(), correlationId: createCorrelationId() },
              audioSegment: audio,
              sampleRate: 16000,
            });
          },
        });
        vadRef.current.start();
      } catch (vadErr) {
        logger.error('Failed to start VAD', { error: vadErr });
      }
    } catch (err) {
      logger.error('Failed to start audio capture', { error: err });
    }
  }, [selectedDeviceId, setIsRecording, eventBus]);

  const stopCapture = useCallback(() => {
    if (vadRef.current) {
      vadRef.current.pause();
      vadRef.current = null;
    }
    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(console.error);
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    useAudioStore.getState().setEnergy(0);
    setIsRecording(false);

    eventBus.emit({
      type: 'audio:capture:stopped',
      metadata: { timestamp: now(), correlationId: createCorrelationId() },
    });
  }, [setIsRecording, eventBus]);

  useEffect(() => {
    return () => stopCapture();
  }, [stopCapture]);

  return { startCapture, stopCapture };
}
