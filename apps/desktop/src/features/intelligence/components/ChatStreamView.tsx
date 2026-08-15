import { useEffect, useRef } from 'react';
import type { EventBus, LlmTokenEvent, LlmGenerationCompleteEvent } from '@ai-companion/core';

export interface ChatStreamViewProps {
  eventBus: EventBus;
}

export function ChatStreamView({ eventBus }: ChatStreamViewProps) {
  const textContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubToken = eventBus.on('llm:token', (event: unknown) => {
      const e = event as LlmTokenEvent;
      if (textContainerRef.current && e.token) {
        textContainerRef.current.textContent += e.token;
      }
    });

    const unsubComplete = eventBus.on('llm:generation:complete', (event: unknown) => {
      const e = event as LlmGenerationCompleteEvent;
      if (textContainerRef.current) {
        textContainerRef.current.textContent = e.fullText || '';
      }
    });

    const unsubCancelled = eventBus.on('llm:generation:cancelled', () => {
      if (textContainerRef.current) {
        textContainerRef.current.textContent += '\n[Generation Cancelled]';
      }
    });

    const unsubError = eventBus.on('llm:error', (event: unknown) => {
      const e = event as any;
      if (textContainerRef.current) {
        textContainerRef.current.textContent += `\n[Error: ${e.error}]`;
      }
    });

    return () => {
      unsubToken();
      unsubComplete();
      unsubCancelled();
      unsubError();
    };
  }, [eventBus]);

  return (
    <div 
      ref={textContainerRef} 
      className="chat-stream-view" 
      style={{ whiteSpace: 'pre-wrap' }}
      aria-live="polite"
      role="log"
      aria-atomic="false"
    />
  );
}
