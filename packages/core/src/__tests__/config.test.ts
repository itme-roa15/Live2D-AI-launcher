import { describe, it, expect } from 'vitest'
import { createDefaultConfig } from '../config/defaults.js'
import { AppConfigSchema } from '../config/schema.js'

describe('Configuration', () => {
  it('creates valid defaults', () => {
    const config = createDefaultConfig()
    expect(config.audio.sampleRate).toBe(16000)
    expect(config.llm.model).toBe('qwen3.5:4b-q4_K_M')
    expect(config.logging.level).toBe('info')
  })

  it('accepts partial overrides', () => {
    const config = createDefaultConfig({
      llm: { provider: 'ollama', endpoint: 'http://custom:11434',
             model: 'qwen3.5:4b-q4_K_M', maxTokens: 1024,
             temperature: 0.5, systemPrompt: '' },
    })
    expect(config.llm.endpoint).toBe('http://custom:11434')
    expect(config.llm.maxTokens).toBe(1024)
    // Other sections still have defaults
    expect(config.audio.sampleRate).toBe(16000)
  })

  it('rejects invalid values', () => {
    expect(() =>
      AppConfigSchema.parse({
        vad: { positiveSpeechThreshold: 2.0 }, // > 1.0
      })
    ).toThrow()
  })
})
