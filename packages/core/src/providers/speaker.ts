import type { CancellationToken } from '../cancellation/token.js'
import type { SpeakerId } from '../types/common.js'

export interface SpeakerRecognitionResult {
  readonly speakerId: SpeakerId
  readonly confidence: number
  readonly isKnown: boolean
}

export interface SpeakerRecognitionProvider {
  readonly name: string
  identify(audio: Float32Array, token: CancellationToken): Promise<SpeakerRecognitionResult>
  enroll(audio: Float32Array, name: string): Promise<SpeakerId>
  dispose(): Promise<void>
}
