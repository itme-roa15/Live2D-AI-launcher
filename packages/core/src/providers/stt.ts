import type { CancellationToken } from '../cancellation/token.js'

export interface TranscriptResult {
  readonly text: string
  readonly confidence: number
  readonly durationMs: number
  readonly isFinal: boolean
}

export interface SpeechToTextProvider {
  readonly name: string
  transcribe(
    audio: Float32Array,
    sampleRate: number,
    token: CancellationToken,
  ): Promise<TranscriptResult>
  dispose(): Promise<void>
}
