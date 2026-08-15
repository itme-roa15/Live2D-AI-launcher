import type { BaseEvent } from './types.js'

export interface AudioCaptureStartedEvent extends BaseEvent<'audio:capture:started'> {
  readonly sampleRate: number
  readonly channelCount: number
}

export interface AudioCaptureStoppedEvent extends BaseEvent<'audio:capture:stopped'> {}

export interface AudioFrameEvent extends BaseEvent<'audio:frame'> {
  /** Raw PCM audio data */
  readonly samples: Float32Array
  readonly sampleRate: number
}

export interface AudioPlaybackStartedEvent extends BaseEvent<'audio:playback:started'> {}
export interface AudioPlaybackStoppedEvent extends BaseEvent<'audio:playback:stopped'> {}
export interface AudioPlaybackQueueEmptyEvent extends BaseEvent<'audio:playback:queue_empty'> {}
export interface AudioPlaybackChunkEvent extends BaseEvent<'audio:playback:chunk'> {
  readonly audio: ArrayBuffer | Float32Array;
}

export interface AudioPlaybackInterruptEvent extends BaseEvent<'audio:playback:interrupt'> {}

export interface AudioAmplitudeEvent extends BaseEvent<'audio:amplitude'> {
  readonly rms?: number
  readonly amplitude?: number
}

export type AudioEvent =
  | AudioCaptureStartedEvent
  | AudioCaptureStoppedEvent
  | AudioFrameEvent
  | AudioPlaybackStartedEvent
  | AudioPlaybackStoppedEvent
  | AudioPlaybackQueueEmptyEvent
  | AudioPlaybackChunkEvent
  | AudioPlaybackInterruptEvent
  | AudioAmplitudeEvent
