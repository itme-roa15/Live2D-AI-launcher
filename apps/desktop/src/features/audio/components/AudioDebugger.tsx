import { useEffect, useRef } from 'react';
import { useAudioStore } from '../store/audioStore';
import { useAudioCapture } from '../hooks/useAudioCapture';
import { useAudioPlayback } from '../hooks/useAudioPlayback';
import type { EventBus } from '@ai-companion/core';
import './AudioDebugger.css';

export interface AudioDebuggerProps {
  eventBus: EventBus;
  onClose: () => void;
}

export function AudioDebugger({ eventBus, onClose }: AudioDebuggerProps) {
  const devices = useAudioStore((s) => s.devices);
  const selectedDeviceId = useAudioStore((s) => s.selectedDeviceId);
  const setSelectedDeviceId = useAudioStore((s) => s.setSelectedDeviceId);
  const isRecording = useAudioStore((s) => s.isRecording);
  const isPlaying = useAudioStore((s) => s.isPlaying);

  const { startCapture, stopCapture } = useAudioCapture(eventBus);
  const { playPCM, stopPlayback } = useAudioPlayback(eventBus);

  const meterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frameId: number;
    const update = () => {
      const energy = useAudioStore.getState().inputEnergy;
      if (meterRef.current) {
        const width = Math.min(100, energy * 500);
        meterRef.current.style.width = `${width}%`;
      }
      frameId = requestAnimationFrame(update);
    };
    frameId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frameId);
  }, []);

  return (
    <div className="audio-debugger-overlay" onClick={onClose}>
      <div className="audio-debugger-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ margin: 0 }}>Audio Debugger</h2>
          <button className="secondary-button" onClick={onClose} style={{ padding: '6px 12px' }}>Close</button>
        </div>

        <div className="debugger-section">
          <label htmlFor="device-select">Input Device</label>
          <select
            id="device-select"
            value={selectedDeviceId || ''}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-input)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-glass)',
              fontFamily: 'var(--font-family-base)',
              fontSize: '13px',
              outline: 'none',
            }}
          >
            <option value="">Default</option>
            {devices.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || d.deviceId}
              </option>
            ))}
          </select>
        </div>

        <div className="debugger-section">
          <label>Microphone Capture</label>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button
              className={isRecording ? 'action-button stop' : 'action-button start'}
              onClick={isRecording ? stopCapture : startCapture}
              style={{ padding: '8px 16px', fontSize: '13px' }}
            >
              {isRecording ? 'Stop Recording' : 'Start Recording'}
            </button>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Status: <strong style={{ color: isRecording ? 'var(--warning)' : 'var(--text-tertiary)' }}>{isRecording ? 'Recording' : 'Idle'}</strong>
            </span>
          </div>
        </div>

        <div className="debugger-section">
          <label>Audio Input Energy</label>
          <div className="debugger-meter-container">
            <div ref={meterRef} className="debugger-meter-fill" />
          </div>
        </div>

        <div className="debugger-section">
          <label>Playback Diagnostics</label>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button
              className="secondary-button"
              onClick={
                isPlaying
                  ? stopPlayback
                  : () => {
                      const sr = 24000;
                      const samples = new Float32Array(sr);
                      for (let i = 0; i < sr; i++) {
                        samples[i] = Math.sin((2 * Math.PI * 440 * i) / sr);
                      }
                      playPCM(samples, sr);
                    }
              }
              style={{ padding: '8px 16px', fontSize: '13px' }}
            >
              {isPlaying ? 'Stop Playback' : 'Test Tone (440Hz)'}
            </button>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Status: <strong style={{ color: isPlaying ? 'var(--success)' : 'var(--text-tertiary)' }}>{isPlaying ? 'Playing' : 'Idle'}</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
