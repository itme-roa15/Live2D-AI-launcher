import { z } from 'zod'

export const AudioConfigSchema = z.object({
  sampleRate: z.number().default(16000),
  channelCount: z.number().default(1),
  bufferSizeMs: z.number().default(30000),
  frameSize: z.number().default(512),
})

export const VadConfigSchema = z.object({
  positiveSpeechThreshold: z.number().min(0).max(1).default(0.8),
  negativeSpeechThreshold: z.number().min(0).max(1).default(0.3),
  minSpeechDurationMs: z.number().default(250),
  preSpeechPadMs: z.number().default(300),
})

export const AsrConfigSchema = z.object({
  provider: z.enum(['whisper', 'voxtral']).default('whisper'),
  endpoint: z.string().url().default('http://localhost:8080'),
  language: z.string().default('en'),
})

export const LlmConfigSchema = z.object({
  provider: z.enum(['ollama']).default('ollama'),
  endpoint: z.string().url().default('http://localhost:11434'),
  model: z.string().default('qwen3.5:4b-q4_K_M'),
  maxTokens: z.number().default(512),
  temperature: z.number().min(0).max(2).default(0.7),
  systemPrompt: z.string().default(''),
})

export const TtsConfigSchema = z.object({
  provider: z.enum(['qwen3-tts']).default('qwen3-tts'),
  endpoint: z.string().url().default('http://localhost:8090'),
  voice: z.string().default('default'),
  sampleRate: z.number().default(24000),
})

export const MemoryConfigSchema = z.object({
  provider: z.enum(['qdrant']).default('qdrant'),
  endpoint: z.string().url().default('http://localhost:6333'),
  collectionName: z.string().default('conversations'),
  embeddingModel: z.string().default('nomic-embed-text'),
  shortTermMaxTurns: z.number().default(20),
  importanceThreshold: z.number().min(0).max(1).default(0.5),
})

export const AvatarConfigSchema = z.object({
  modelPath: z.string().default(''),
  renderWidth: z.number().default(800),
  renderHeight: z.number().default(600),
  fps: z.number().default(30),
})

export const AppConfigSchema = z.object({
  audio: AudioConfigSchema.default({}),
  vad: VadConfigSchema.default({}),
  asr: AsrConfigSchema.default({}),
  llm: LlmConfigSchema.default({}),
  tts: TtsConfigSchema.default({}),
  memory: MemoryConfigSchema.default({}),
  avatar: AvatarConfigSchema.default({}),
  logging: z.object({
    level: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  }).default({}),
})

export type AppConfig = z.infer<typeof AppConfigSchema>
export type AudioConfig = z.infer<typeof AudioConfigSchema>
export type VadConfig = z.infer<typeof VadConfigSchema>
export type AsrConfig = z.infer<typeof AsrConfigSchema>
export type LlmConfig = z.infer<typeof LlmConfigSchema>
export type TtsConfig = z.infer<typeof TtsConfigSchema>
export type MemoryConfig = z.infer<typeof MemoryConfigSchema>
export type AvatarConfig = z.infer<typeof AvatarConfigSchema>
