import type { CancellationToken } from '../cancellation/token.js'

export interface TtsResult {
  readonly audioData: ArrayBuffer
  readonly sampleRate: number
  readonly durationMs: number
}

export interface TextToSpeechProvider {
  readonly name: string
  synthesize(
    text: string,
    token: CancellationToken,
  ): Promise<TtsResult>
  dispose(): Promise<void>
}
