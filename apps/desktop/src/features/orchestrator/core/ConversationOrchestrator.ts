import type { EventBus, AsrFinalTranscriptEvent, LlmTokenEvent, VadSpeechEndEvent } from '@ai-companion/core';
import { now, createCorrelationId, CancellationSource, createLogger } from '@ai-companion/core';
import { useOrchestratorStore } from '../store/orchestratorStore';
import { SentenceChunker } from '../../intelligence/tts/SentenceChunker';
import { QwenTtsProvider } from '../../intelligence/tts/QwenTtsProvider';
import { SpeakerRecognitionProvider } from '../../intelligence/speaker/SpeakerRecognitionProvider';
import { EmotionClassifierProvider } from '../../intelligence/emotion/EmotionClassifierProvider';
import { OllamaChatProvider } from '../../intelligence/llm/OllamaChatProvider';

const logger = createLogger('ConversationOrchestrator');

export class ConversationOrchestrator {
  private eventBus: EventBus;
  private getSettings: () => { llmEndpoint: string; llmModel: string; ttsEndpoint: string };
  
  private ttsProvider: QwenTtsProvider | null = null;
  private speakerRecognition = new SpeakerRecognitionProvider();
  private emotionClassifier = new EmotionClassifierProvider();
  private llmProvider: OllamaChatProvider | null = null;
  private chunker: SentenceChunker | null = null;

  private ttsCancelSource: CancellationSource | null = null;
  private llmCancelSource: CancellationSource | null = null;
  private turnId = 0;
  private unsubs: Array<() => void> = [];

  private currentSettings = { llmEndpoint: '', llmModel: '', ttsEndpoint: '' };

  constructor(
    eventBus: EventBus,
    getSettings: () => { llmEndpoint: string; llmModel: string; ttsEndpoint: string }
  ) {
    this.eventBus = eventBus;
    this.getSettings = getSettings;
  }

  private refreshProviders() {
    const settings = this.getSettings();
    if (
      !this.llmProvider ||
      settings.llmEndpoint !== this.currentSettings.llmEndpoint ||
      settings.llmModel !== this.currentSettings.llmModel
    ) {
      this.llmProvider = new OllamaChatProvider(settings.llmEndpoint, settings.llmModel);
    }
    
    if (
      !this.ttsProvider ||
      settings.ttsEndpoint !== this.currentSettings.ttsEndpoint
    ) {
      this.ttsProvider = new QwenTtsProvider(settings.ttsEndpoint);
    }
    
    this.currentSettings = settings;
  }

  public start() {
    this.chunker = new SentenceChunker(async (sentence) => {
      this.refreshProviders();
      if (!this.ttsCancelSource) {
        this.ttsCancelSource = new CancellationSource();
      }
      const token = this.ttsCancelSource.token;

      try {
        const result = await this.ttsProvider!.synthesize(sentence, token);
        if (token.isCancelled) return;

        this.eventBus.emit({
          type: 'audio:playback:started',
          metadata: { timestamp: now(), correlationId: createCorrelationId() },
        });

        this.eventBus.emit({
          type: 'audio:playback:chunk',
          audio: result.audioData,
          metadata: { timestamp: now(), correlationId: createCorrelationId() },
        });
      } catch (error) {
        if (!token.isCancelled) {
          logger.error('TTS error:', { error: String(error) });
        }
      }
    });

    this.unsubs.push(this.eventBus.on('llm:token', (event) => {
      const e = event as LlmTokenEvent;
      this.chunker?.push(e.token);
    }));

    this.unsubs.push(this.eventBus.on('llm:generation:complete', () => {
      this.chunker?.flush();
    }));

    this.unsubs.push(this.eventBus.on('vad:speech:start', () => {
      useOrchestratorStore.getState().setConversationState('USER_SPEAKING');
      if (this.ttsCancelSource) {
        this.ttsCancelSource.cancel('barge-in');
        this.ttsCancelSource = null;
      }
      if (this.llmCancelSource) {
        this.llmCancelSource.cancel('barge-in');
        this.llmCancelSource = null;
      }
      this.eventBus.emit({
        type: 'audio:playback:interrupt',
        metadata: { timestamp: now(), correlationId: createCorrelationId() },
      });
    }));

    this.unsubs.push(this.eventBus.on('vad:speech:end', (event) => {
      const e = event as VadSpeechEndEvent;
      this.turnId += 1;
      this.llmCancelSource = new CancellationSource();
      const currentCancelToken = this.llmCancelSource.token;
      
      this.speakerRecognition.identify(e.audioSegment, currentCancelToken).then(result => {
        if (currentCancelToken.isCancelled) return;
        this.eventBus.emit({
          type: 'speaker:identified',
          speakerId: result.speakerId || 'unknown',
          confidence: result.confidence,
          isKnown: result.isKnown,
          metadata: {
            timestamp: now(),
            correlationId: createCorrelationId(),
          }
        });
      }).catch(err => {
        if (!currentCancelToken.isCancelled) {
          logger.error('Speaker recognition error:', { error: String(err) });
        }
      });

      useOrchestratorStore.getState().setConversationState('THINKING');
      this.eventBus.emit({
        type: 'system:ready',
        metadata: {
          timestamp: now(),
          correlationId: createCorrelationId(),
        },
      });
    }));

    this.unsubs.push(this.eventBus.on('asr:transcript:final', (event) => {
      const e = event as AsrFinalTranscriptEvent;
      useOrchestratorStore.getState().setLastTranscript(e.text);

      const currentCancelToken = this.llmCancelSource?.token;
      this.emotionClassifier.classify(e.text, currentCancelToken).then((result) => {
        if (currentCancelToken?.isCancelled) return;
        this.eventBus.emit({
          type: 'emotion:user:detected',
          turn_id: `turn-${this.turnId}`,
          speaker_id: 'user',
          emotion: result.emotion,
          confidence: result.confidence,
          intensity: result.intensity,
          metadata: {
            timestamp: now(),
            correlationId: createCorrelationId(),
          }
        });
      }).catch(err => {
        if (!currentCancelToken?.isCancelled && err.message !== 'Cancelled') {
          logger.error('Emotion classification error:', { error: String(err) });
        }
      });

      if (!currentCancelToken) return;

      this.refreshProviders();
      const messages: { role: 'user'; content: string }[] = [{ role: 'user', content: e.text }];
      this.llmProvider!.generateStream(messages, currentCancelToken, (tokenStr) => {
        this.eventBus.emit({
          type: 'llm:token',
          token: tokenStr,
          metadata: { timestamp: now(), correlationId: createCorrelationId() }
        });
      }).then((fullText) => {
        this.eventBus.emit({
          type: 'llm:generation:complete',
          text: fullText,
          metadata: { timestamp: now(), correlationId: createCorrelationId() }
        });
      }).catch(err => {
        if (!currentCancelToken.isCancelled && err.message !== 'Cancelled') {
          logger.error('LLM generation error:', { error: String(err) });
        }
      });
    }));

    this.unsubs.push(this.eventBus.on('audio:playback:started', () => {
      useOrchestratorStore.getState().setConversationState('AI_SPEAKING');
    }));

    this.unsubs.push(this.eventBus.on('audio:playback:queue_empty', () => {
      useOrchestratorStore.getState().setConversationState('LISTENING');
      this.ttsCancelSource = null;
    }));
  }

  public destroy() {
    this.unsubs.forEach(unsub => unsub());
    this.unsubs = [];
    if (this.ttsCancelSource) {
      this.ttsCancelSource.cancel('destroyed');
    }
    if (this.llmCancelSource) {
      this.llmCancelSource.cancel('destroyed');
    }
  }
}
