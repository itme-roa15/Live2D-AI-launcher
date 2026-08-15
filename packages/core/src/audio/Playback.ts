export class Playback {
  private audioContext: AudioContext | null = null;
  private nextStartTime: number = 0;

  constructor() {}

  init(sampleRate: number = 24000) {
    if (!this.audioContext) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioContextClass({ sampleRate });
      this.nextStartTime = this.audioContext.currentTime;
    }
  }

  playChunk(buffer: Float32Array, sampleRate: number) {
    if (!this.audioContext) {
      this.init(sampleRate);
    }
    
    if (this.audioContext!.state === 'suspended') {
      this.audioContext!.resume();
    }

    const audioBuffer = this.audioContext!.createBuffer(1, buffer.length, sampleRate);
    audioBuffer.getChannelData(0).set(buffer);

    const source = this.audioContext!.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.audioContext!.destination);

    const currentTime = this.audioContext!.currentTime;
    // Ensure we don't schedule in the past
    if (this.nextStartTime < currentTime) {
      this.nextStartTime = currentTime;
    }

    source.start(this.nextStartTime);
    this.nextStartTime += audioBuffer.duration;
  }

  stop() {
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
      this.nextStartTime = 0;
    }
  }

  flush() {
    // Reset next start time to immediately override ongoing playback queue if needed,
    // though closing context is cleaner to actually stop ongoing nodes.
    this.stop();
  }
}
