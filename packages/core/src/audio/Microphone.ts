export class Microphone {
  private stream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private onDataCallback: ((data: Float32Array) => void) | null = null;

  constructor(private deviceId?: string) {}

  onData(callback: (data: Float32Array) => void) {
    this.onDataCallback = callback;
  }

  async start(sampleRate: number = 16000) {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices) {
      throw new Error('MediaDevices API not available');
    }

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: this.deviceId
        ? {
            deviceId: { exact: this.deviceId },
            echoCancellation: true,
            noiseSuppression: true,
          }
        : {
            echoCancellation: true,
            noiseSuppression: true,
          },
    });

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.audioContext = new AudioContextClass({ sampleRate });

    this.source = this.audioContext.createMediaStreamSource(this.stream);
    // Use 4096 frames per buffer.
    this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);

    this.processor.onaudioprocess = (e) => {
      if (this.onDataCallback) {
        const inputData = e.inputBuffer.getChannelData(0);
        // Copy to a new Float32Array
        this.onDataCallback(new Float32Array(inputData));
      }
    };

    this.source.connect(this.processor);
    // Connect processor to destination so it actually processes audio
    // We connect to destination but we typically don't want to hear the mic echo
    // The processor node intercepts it. Wait, if we connect to destination we might hear it.
    // Instead, we can create a gain node with 0 volume.
    const gainNode = this.audioContext.createGain();
    gainNode.gain.value = 0;
    this.processor.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
  }

  stop() {
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
  }
}
