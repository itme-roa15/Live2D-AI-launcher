export interface VadResult {
  readonly isSpeech: boolean
  readonly confidence: number
}

export interface VoiceActivityProvider {
  readonly name: string
  start(onSpeechStart: () => void, onSpeechEnd: (audio: Float32Array) => void): Promise<void>
  stop(): Promise<void>
  dispose(): Promise<void>
}
