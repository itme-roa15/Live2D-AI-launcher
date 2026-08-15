import type { SpeakerId } from '../types/common.js'
import type { BaseEvent } from './types.js'

// --- VAD Events ---
export interface VadSpeechStartEvent extends BaseEvent<'vad:speech:start'> {}
export interface VadSpeechEndEvent extends BaseEvent<'vad:speech:end'> {
  /** The audio segment containing the speech */
  readonly audioSegment: Float32Array
  readonly sampleRate: number
}

// --- ASR Events ---
export interface AsrPartialTranscriptEvent extends BaseEvent<'asr:transcript:partial'> {
  readonly text: string
  readonly confidence: number
}
export interface AsrFinalTranscriptEvent extends BaseEvent<'asr:transcript:final'> {
  readonly text: string
  readonly confidence: number
  readonly durationMs: number
}

// --- Speaker Recognition Events ---
export interface SpeakerIdentifiedEvent extends BaseEvent<'speaker:identified'> {
  readonly speakerId: SpeakerId
  readonly confidence: number
  readonly isKnown: boolean
}

// --- TTS Events ---
export interface TtsChunkReadyEvent extends BaseEvent<'tts:chunk:ready'> {
  /** PCM audio data for this clause/sentence */
  readonly audioData: ArrayBuffer
  readonly text: string
  readonly sampleRate: number
}
export interface TtsGenerationCompleteEvent extends BaseEvent<'tts:generation:complete'> {}
export interface TtsGenerationCancelledEvent extends BaseEvent<'tts:generation:cancelled'> {}

export type SpeechEvent =
  | VadSpeechStartEvent
  | VadSpeechEndEvent
  | AsrPartialTranscriptEvent
  | AsrFinalTranscriptEvent
  | SpeakerIdentifiedEvent
  | TtsChunkReadyEvent
  | TtsGenerationCompleteEvent
  | TtsGenerationCancelledEvent
