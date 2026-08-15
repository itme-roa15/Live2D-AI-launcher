import type { CancellationToken } from '../cancellation/token.js'

export interface ChatMessage {
  readonly role: 'system' | 'user' | 'assistant'
  readonly content: string
}

export interface ChatProvider {
  readonly name: string
  generateStream(
    messages: ChatMessage[],
    token: CancellationToken,
    onToken: (token: string) => void,
  ): Promise<string>
  dispose(): Promise<void>
}
