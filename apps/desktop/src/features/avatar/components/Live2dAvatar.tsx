import { useEffect, useRef } from 'react';
import type { EventBus, AvatarExpressionChangedEvent, AvatarMouthValueEvent, AvatarLoadedEvent } from '@ai-companion/core';
import { createLogger, now, createCorrelationId } from '@ai-companion/core';
import { AvatarRenderer } from '../core/AvatarRenderer';
import { useSettingsStore } from '../../settings/store/settingsStore';

const logger = createLogger('Live2dAvatar');

export interface Live2dAvatarProps {
  modelUrl: string;
  eventBus: EventBus;
}

export function Live2dAvatar({ modelUrl, eventBus }: Live2dAvatarProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<AvatarRenderer | null>(null);
  const modelScale = useSettingsStore(s => s.modelScale);

  useEffect(() => {
    let ignore = false;
    if (!containerRef.current) return;
    
    const renderer = new AvatarRenderer(containerRef.current);
    rendererRef.current = renderer;
    renderer.setScale(modelScale);
    
    // Initialize the renderer
    renderer.initialize(modelUrl).then(() => {
      if (!ignore) {
        const loadedEvent: AvatarLoadedEvent = {
          type: 'avatar:loaded',
          modelId: modelUrl,
          metadata: { timestamp: now(), correlationId: createCorrelationId() }
        };
        eventBus.emit(loadedEvent);
      }
    }).catch((err) => {
      if (!ignore) {
        logger.error('Failed to initialize Live2D model:', err);
      }
    });

    // Listen to AI emotions
    const unsubEmotion = eventBus.on('avatar:expression:changed', (e: unknown) => {
        const event = e as AvatarExpressionChangedEvent;
        if (event.expression) {
            renderer.setExpression(event.expression);
        }
    });

    // Listen for audio amplitude for lip sync
    const unsubAudio = eventBus.on('avatar:mouth:value', (e: unknown) => {
        const event = e as AvatarMouthValueEvent;
        if (event.value !== undefined) {
            renderer.setLipSync(event.value);
        }
    });

    return () => {
      ignore = true;
      unsubEmotion();
      unsubAudio();
      renderer.destroy();
      rendererRef.current = null;
    };
  }, [modelUrl, eventBus]);

  // Sync scale dynamically without re-initializing the whole model
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setScale(modelScale);
    }
  }, [modelScale]);

  // The DOM container never re-renders after initial mount
  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}
