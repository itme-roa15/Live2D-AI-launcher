import { VoiceActivityProvider, EventBus, AudioFrameEvent } from '@ai-companion/core';
import { MicVAD } from '@ricky0123/vad-web';
import { createLogger } from '@ai-companion/core';

const logger = createLogger('SileroVadProvider');

export class SileroVadProvider implements VoiceActivityProvider {
  readonly name = 'silero';
  private vad: MicVAD | null = null;
  private eventBus: EventBus;
  private unsubscribe?: () => void;
  private buffer: Float32Array = new Float32Array(0);
  private readonly frameSamples = 1536; // 96ms at 16000Hz (default for legacy model)

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
  }

  async start(
    onSpeechStart: () => void,
    onSpeechEnd: (audio: Float32Array) => void
  ): Promise<void> {
    try {
      this.vad = await MicVAD.new({
        onSpeechStart,
        onSpeechEnd,
        startOnLoad: false,
        // Since we serve from desktop, we just use the default asset paths.
        // If ONNX files aren't found, you may need to copy them to the public folder
        // and set baseAssetPath: '/'
      });

      this.unsubscribe = this.eventBus.on('audio:frame', (event: unknown) => {
        const frameEvent = event as AudioFrameEvent;
        this.processAudioFrame(frameEvent.samples);
      });
    } catch (err) {
      logger.error('Failed to initialize Silero VAD', { err });
      throw err;
    }
  }

  private async processAudioFrame(samples: Float32Array): Promise<void> {
    if (!this.vad) return;

    const newBuffer = new Float32Array(this.buffer.length + samples.length);
    newBuffer.set(this.buffer);
    newBuffer.set(samples, this.buffer.length);
    this.buffer = newBuffer;

    while (this.buffer.length >= this.frameSamples) {
      const frame = this.buffer.slice(0, this.frameSamples);
      this.buffer = this.buffer.slice(this.frameSamples);

      try {
        await this.vad.processFrame(frame);
      } catch (err) {
        logger.error('Silero VAD frame processing error', { err });
      }
    }
  }

  async stop(): Promise<void> {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = undefined;
    }
    // We can also clear the buffer on stop if we want
    this.buffer = new Float32Array(0);
  }

  async dispose(): Promise<void> {
    await this.stop();
    if (this.vad) {
      await this.vad.destroy();
      this.vad = null;
    }
  }
}
