import { SpeechToTextProvider, TranscriptResult, CancellationToken } from '@ai-companion/core';
import { createLogger } from '@ai-companion/core';

const logger = createLogger('HttpAsrProvider');

export class HttpAsrProvider implements SpeechToTextProvider {
  public readonly name = 'HttpAsrProvider';

  public async transcribe(
    audio: Float32Array,
    sampleRate: number,
    token: CancellationToken,
  ): Promise<TranscriptResult> {
    const abortController = new AbortController();
    
    const tokenSubscription = token.onCancelled(() => {
      abortController.abort();
    });

    try {
      const startTime = performance.now();
      const wavBlob = this.encodeWav(audio, sampleRate);
      
      const formData = new FormData();
      formData.append('file', wavBlob, 'audio.wav');
      // If the endpoint needs other fields, add them here. Wait, requirements just say "Send the WAV file via an HTTP POST request".
      // Usually Whisper API expects a multipart/form-data with 'file'.

      const response = await fetch('http://localhost:8080/inference', {
        method: 'POST',
        body: formData,
        signal: abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`ASR request failed with status: ${response.status}`);
      }

      let data;
      try {
        data = await response.json();
      } catch (e) {
        logger.error('Failed to parse JSON response', { error: String(e) });
        throw e;
      }
      
      // We assume the response has a `text` field. 
      // Whisper.cpp returns `{ "text": "..." }`.
      return {
        text: data.text || '',
        confidence: data.confidence ?? 1.0,
        durationMs: performance.now() - startTime,
        isFinal: true,
      };
    } finally {
      tokenSubscription();
    }
  }

  public async dispose(): Promise<void> {
    // Nothing to clean up
  }

  private encodeWav(samples: Float32Array, sampleRate: number): Blob {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);

    // RIFF chunk descriptor
    this.writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + samples.length * 2, true);
    this.writeString(view, 8, 'WAVE');

    // FMT sub-chunk
    this.writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
    view.setUint16(22, 1, true); // NumChannels
    view.setUint32(24, sampleRate, true); // SampleRate
    view.setUint32(28, sampleRate * 2, true); // ByteRate
    view.setUint16(32, 2, true); // BlockAlign
    view.setUint16(34, 16, true); // BitsPerSample

    // Data sub-chunk
    this.writeString(view, 36, 'data');
    view.setUint32(40, samples.length * 2, true);

    // Write PCM samples
    let offset = 44;
    for (let i = 0; i < samples.length; i++, offset += 2) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  private writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }
}
