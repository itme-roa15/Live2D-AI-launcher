import type { SpeechToTextProvider, ChatProvider, TextToSpeechProvider } from '@ai-companion/core'

/** Mock STT that returns a fixed transcript */
export function createMockStt(fixedText = 'hello world'): SpeechToTextProvider {
  return {
    name: 'mock-stt',
    async transcribe(): Promise<{ text: string, confidence: number, durationMs: number, isFinal: boolean }> {
      return { text: fixedText, confidence: 0.95, durationMs: 1000, isFinal: true }
    },
    async dispose(): Promise<void> {},
  }
}

/** Mock LLM that returns a fixed response, token by token */
export function createMockLlm(fixedResponse = 'I am a mock response.'): ChatProvider {
  return {
    name: 'mock-llm',
    async generateStream(_messages: any, token: any, onToken: (t: string) => void): Promise<string> {
      const words = fixedResponse.split(' ')
      for (const word of words) {
        token.throwIfCancelled()
        onToken(word + ' ')
        await new Promise(r => setTimeout(r, 10))
      }
      return fixedResponse
    },
    async dispose(): Promise<void> {},
  }
}

/** Mock TTS that returns a silent audio buffer */
export function createMockTts(): TextToSpeechProvider {
  return {
    name: 'mock-tts',
    async synthesize(text: string): Promise<{ audioData: ArrayBuffer, sampleRate: number, durationMs: number }> {
      const sampleRate = 24000
      const durationMs = text.length * 50 // rough estimate
      const samples = Math.floor(sampleRate * (durationMs / 1000))
      return {
        audioData: new ArrayBuffer(samples * 2),
        sampleRate,
        durationMs,
      }
    },
    async dispose(): Promise<void> {},
  }
}
