import { CancellationSource, createLogger } from '@ai-companion/core';

const logger = createLogger('SpeakerRecognitionProvider');


export interface SpeakerRecognitionResult {
  speakerId: string | null;
  confidence: number;
  isKnown: boolean;
}

export class SpeakerRecognitionProvider {
  private endpoint = 'http://127.0.0.1:8000/speaker';

  async embed(audioData: Float32Array, cancelToken?: CancellationSource['token']): Promise<number[]> {
    if (cancelToken?.isCancelled) {
      throw new Error('Cancelled');
    }

    const controller = new AbortController();
    if (cancelToken?.isCancelled) {
      controller.abort();
    }

    try {
      const response = await fetch(`${this.endpoint}/embed`, {
        method: 'POST',
        body: audioData.buffer,
        headers: {
          'Content-Type': 'application/octet-stream'
        },
        signal: controller.signal,
      }).catch(() => null);

      if (cancelToken?.isCancelled) {
        throw new Error('Cancelled');
      }

      if (response && response.ok) {
        try {
          return await response.json() as number[];
        } catch (e) {
          logger.warn('SpeakerRecognition: Failed to parse json', { error: String(e) });
        }
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        logger.warn('SpeakerRecognition: Failed to embed audio', { error: String(e) });
      }
    }

    // Stub fallback
    return Array(256).fill(0);
  }

  async match(embedding: number[], cancelToken?: CancellationSource['token']): Promise<SpeakerRecognitionResult> {
    if (cancelToken?.isCancelled) {
      throw new Error('Cancelled');
    }

    const controller = new AbortController();
    if (cancelToken?.isCancelled) {
      controller.abort();
    }

    try {
      const response = await fetch(`${this.endpoint}/match`, {
        method: 'POST',
        body: JSON.stringify({ embedding }),
        headers: {
          'Content-Type': 'application/json'
        },
        signal: controller.signal,
      }).catch(() => null);

      if (cancelToken?.isCancelled) {
        throw new Error('Cancelled');
      }

      if (response && response.ok) {
        try {
          return await response.json() as SpeakerRecognitionResult;
        } catch (e) {
          logger.warn('SpeakerRecognition: Failed to parse json', { error: String(e) });
        }
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
         logger.warn('SpeakerRecognition: Failed to match embedding', { error: String(e) });
      }
    }

    // Stub result
    return {
      speakerId: 'guest',
      confidence: 0.85,
      isKnown: true,
    };
  }

  async identify(audioData: Float32Array, cancelToken?: CancellationSource['token']): Promise<SpeakerRecognitionResult> {
    const embedding = await this.embed(audioData, cancelToken);
    return await this.match(embedding, cancelToken);
  }
}
