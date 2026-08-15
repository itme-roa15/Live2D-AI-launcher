import type { CancellationToken, TextToSpeechProvider, TtsResult } from '@ai-companion/core';

export class QwenTtsProvider implements TextToSpeechProvider {
  readonly name = 'qwen-tts';
  private readonly serverUrl: string;

  constructor(serverUrl: string = 'http://127.0.0.1:8000/tts') {
    this.serverUrl = serverUrl;
  }

  async synthesize(text: string, token: CancellationToken): Promise<TtsResult> {
    token.throwIfCancelled();

    const controller = new AbortController();
    const unsubscribe = token.onCancelled(() => {
      controller.abort();
    });

    try {
      const response = await fetch(this.serverUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
        signal: controller.signal,
      });

      token.throwIfCancelled();

      if (!response.ok) {
        throw new Error(`TTS server error: ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      token.throwIfCancelled();

      const float32Array = new Float32Array(arrayBuffer);
      const sampleRate = 24000;
      
      return {
        audioData: float32Array.buffer,
        sampleRate,
        durationMs: (float32Array.length / sampleRate) * 1000
      };

    } finally {
      unsubscribe();
    }
  }

  async dispose(): Promise<void> {
    // No specific cleanup needed for this provider
  }
}
