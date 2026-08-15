import { useEffect } from 'react';
import type { EventBus } from '@ai-companion/core';
import { useOrchestratorStore } from '../store/orchestratorStore';

export function useOrchestrator(eventBus: EventBus) {
  useEffect(() => {
    const store = useOrchestratorStore.getState();
    store.initOrchestrator(eventBus);
    
    return () => {
      useOrchestratorStore.getState().destroyOrchestrator();
    };
  }, [eventBus]);
}
