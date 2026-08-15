import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { EventBus } from '@ai-companion/core';
import { ConversationOrchestrator } from '../core/ConversationOrchestrator';
import { useSettingsStore } from '../../settings/store/settingsStore';

type ConversationState =
  | 'IDLE'
  | 'LISTENING'
  | 'USER_SPEAKING'
  | 'THINKING'
  | 'AI_SPEAKING'
  | 'INTERRUPTED';

export interface OrchestratorState {
  orchestrator: ConversationOrchestrator | null;
  turnId: string | null;
  conversationState: ConversationState;
  lastTranscript: string;
  setTurnId: (id: string | null) => void;
  setConversationState: (state: ConversationState) => void;
  setLastTranscript: (transcript: string) => void;
  reset: () => void;
  initOrchestrator: (eventBus: EventBus) => void;
  destroyOrchestrator: () => void;
}

export const useOrchestratorStore = create<OrchestratorState>()(
  devtools(
    (set, get) => ({
      orchestrator: null,
      turnId: null,
      conversationState: 'IDLE',
      lastTranscript: '',
      setTurnId: (id) => set({ turnId: id }),
      setConversationState: (state) => set({ conversationState: state }),
      setLastTranscript: (transcript) => set({ lastTranscript: transcript }),
      reset: () =>
        set({ turnId: null, conversationState: 'IDLE', lastTranscript: '' }),
      initOrchestrator: (eventBus: EventBus) => {
        if (get().orchestrator) return;
        const orchestrator = new ConversationOrchestrator(eventBus, () => {
          const { llmEndpoint, llmModel, ttsEndpoint } = useSettingsStore.getState();
          return { llmEndpoint, llmModel, ttsEndpoint };
        });
        orchestrator.start();
        set({ orchestrator });
      },
      destroyOrchestrator: () => {
        const { orchestrator } = get();
        if (orchestrator) {
          orchestrator.destroy();
          set({ orchestrator: null });
        }
      },
    }),
    { name: 'orchestratorStore' }
  )
);
