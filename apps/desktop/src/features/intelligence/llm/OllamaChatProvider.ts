import type { ChatProvider, ChatMessage, CancellationToken } from '@ai-companion/core';
import { createLogger } from '@ai-companion/core';

const logger = createLogger('OllamaChatProvider');

export class OllamaChatProvider implements ChatProvider {
  public readonly name = 'ollama';

  constructor(
    private readonly baseUrl = 'http://127.0.0.1:11434',
    private readonly model = 'llama3'
  ) {}

  async generateStream(
    messages: ChatMessage[],
    token: CancellationToken,
    onToken: (token: string) => void
  ): Promise<string> {
    const abortController = new AbortController();
    const removeCancelListener = token.onCancelled(() => abortController.abort());

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          messages,
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
      }

      if (!response.body) {
        throw new Error('No response body returned from Ollama');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';
      let buffer = '';

      while (true) {
        token.throwIfCancelled();

        const { done, value } = await reader.read();
        if (done) {
          if (buffer.trim()) {
            try {
              const parsed = JSON.parse(buffer) as { message?: { content?: string } };
              if (parsed.message?.content) {
                const content = parsed.message.content;
                fullResponse += content;
                onToken(content);
              }
            } catch (e: unknown) {
              logger.warn('Failed to parse trailing Ollama chunk:', { error: e as Error, detail: buffer });
            }
          }
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? ''; // The last element is either empty (if line ended with \n) or an incomplete JSON string

        for (const line of lines) {
          if (!line.trim()) continue;

          try {
            const parsed = JSON.parse(line) as { message?: { content?: string } };
            if (parsed.message?.content) {
              const content = parsed.message.content;
              fullResponse += content;
              onToken(content);
            }
          } catch (e: unknown) {
            logger.warn('Failed to parse Ollama chunk:', { error: e as Error, detail: line });
          }
        }
      }

      return fullResponse;
    } catch (err: unknown) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CancellationError')) {
        token.throwIfCancelled();
      }
      throw err;
    } finally {
      removeCancelListener();
    }
  }

  async dispose(): Promise<void> {
    // No specific resources to dispose
  }
}
