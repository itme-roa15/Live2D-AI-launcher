import { CancellationSource } from '@ai-companion/core';

const HAPPY_KEYWORDS = ['happy', 'glad', 'great', 'joy'];
const SAD_KEYWORDS = ['sad', 'cry', 'down', 'depressed'];
const ANGRY_KEYWORDS = ['angry', 'mad', 'annoyed', 'hate'];
const FEAR_KEYWORDS = ['scared', 'fear', 'terrified'];
const SURPRISE_KEYWORDS = ['wow', 'surprise', 'shock'];

export interface EmotionClassificationResult {
  emotion: 'happy' | 'sad' | 'angry' | 'neutral' | 'fear' | 'surprise';
  confidence: number;
  intensity: number;
}

export class EmotionClassifierProvider {
  async classify(text: string, cancelToken?: CancellationSource['token']): Promise<EmotionClassificationResult> {
    // Stub implementation for local API call (e.g., Ollama / local ONNX)
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        if (cancelToken?.isCancelled) {
          reject(new Error('Cancelled'));
          return;
        }
        
        // Simple heuristic stub for testing
        const lowerText = text.toLowerCase();
        let emotion: EmotionClassificationResult['emotion'] = 'neutral';
        if (HAPPY_KEYWORDS.some(k => lowerText.includes(k))) {
          emotion = 'happy';
        } else if (SAD_KEYWORDS.some(k => lowerText.includes(k))) {
          emotion = 'sad';
        } else if (ANGRY_KEYWORDS.some(k => lowerText.includes(k))) {
          emotion = 'angry';
        } else if (FEAR_KEYWORDS.some(k => lowerText.includes(k))) {
          emotion = 'fear';
        } else if (SURPRISE_KEYWORDS.some(k => lowerText.includes(k))) {
          emotion = 'surprise';
        }

        resolve({
          emotion,
          confidence: 0.85,
          intensity: 0.75,
        });
      }, 50); // Simulate local inference latency

      if (cancelToken) {
        cancelToken.onCancelled(() => {
          clearTimeout(timeout);
          reject(new Error('Cancelled'));
        });
      }
    });
  }
}
