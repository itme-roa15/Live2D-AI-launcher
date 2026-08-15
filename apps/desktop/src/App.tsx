import { useMemo, useState, useEffect, useCallback } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { invoke } from "@tauri-apps/api/core";
import { createEventBus } from "@ai-companion/core";
import { useAudioCapture } from "./features/audio/hooks/useAudioCapture";
import { useAudioPlayback } from "./features/audio/hooks/useAudioPlayback";
import { useOrchestrator } from "./features/orchestrator/hooks/useOrchestrator";
import { useOrchestratorStore } from "./features/orchestrator/store/orchestratorStore";
import { useSettingsStore } from "./features/settings/store/settingsStore";
import { Live2dAvatar } from "./features/avatar/components/Live2dAvatar";
import { ChatStreamView } from "./features/intelligence/components/ChatStreamView";
import { AudioDebugger } from "./features/audio/components/AudioDebugger";
import { SettingsDialog } from "./features/settings/components/SettingsDialog";
import "./App.css";

function App() {
  const eventBus = useMemo(() => createEventBus(), []);
  
  // Wire up the main interaction hooks
  useOrchestrator(eventBus);
  const { startCapture, stopCapture } = useAudioCapture(eventBus);
  useAudioPlayback(eventBus);

  const conversationState = useOrchestratorStore((s) => s.conversationState);
  const lastTranscript = useOrchestratorStore((s) => s.lastTranscript);
  const live2dModelUrl = useSettingsStore((s) => s.live2dModelUrl);
  
  const [showDebugger, setShowDebugger] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isClickThrough, setIsClickThrough] = useState(false);

  // Consider it "active" if the system is either listening or the user is actively speaking
  const isActive = conversationState === 'LISTENING' || conversationState === 'USER_SPEAKING' || conversationState === 'THINKING' || conversationState === 'AI_SPEAKING';
  const isListening = conversationState === 'LISTENING' || conversationState === 'USER_SPEAKING';

  const handleToggleInteraction = () => {
    if (isListening) {
      stopCapture();
    } else {
      startCapture();
    }
  };

  const handleToggleClickThrough = useCallback(async (forcedValue?: boolean) => {
    const nextState = typeof forcedValue === "boolean" ? forcedValue : !isClickThrough;
    try {
      await invoke("set_click_through", { ignore: nextState });
      setIsClickThrough(nextState);
      console.log(`Click-through set to: ${nextState}`);
    } catch (err) {
      console.error("Failed to set click-through:", err);
    }
  }, [isClickThrough]);

  // Global key listener to easily exit Click-Through mode via Esc or Alt+C
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || (e.altKey && e.key.toLowerCase() === "c")) {
        if (isClickThrough) {
          handleToggleClickThrough(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isClickThrough, handleToggleClickThrough]);

  return (
    <main className="app-layout">
      {isClickThrough && (
        <div className="click-through-banner">
          🛡️ Click-Through Mode Active • Press <strong>Esc</strong> or <strong>Alt+C</strong> to exit
        </div>
      )}

      <div className="avatar-section">
        {/* We mount the avatar container, though without a model it remains transparent */}
        <ErrorBoundary fallback={<div className="avatar-error">Avatar failed to load</div>}>
          <Live2dAvatar modelUrl={live2dModelUrl} eventBus={eventBus} />
        </ErrorBoundary>
        
        <div className={`status-badge ${conversationState.toLowerCase()}`}>
          {conversationState}
        </div>
      </div>

      <div className="interaction-section">
        <div className="chat-container">
          {lastTranscript && (
            <div className="message user-message">
              <span className="speaker-label">You</span>
              <p>{lastTranscript}</p>
            </div>
          )}
          <div className={`message ai-message ${isActive ? 'active' : ''}`}>
            <span className="speaker-label">AI Companion</span>
            <ErrorBoundary fallback={<div className="chat-error">Chat unavailable</div>}>
              <ChatStreamView eventBus={eventBus} />
            </ErrorBoundary>
            {!isActive && !lastTranscript && (
              <p className="placeholder-text">Click "Start Conversation" to begin...</p>
            )}
          </div>
        </div>
      </div>

      <div className="controls-pill">
        <button 
          className={`action-button ${isListening ? 'stop' : 'start'}`}
          onClick={handleToggleInteraction}
        >
          {isListening ? 'Stop' : 'Start'}
        </button>
        
        <button 
          className="secondary-button"
          onClick={() => {
            setShowSettings((prev) => !prev);
            setShowDebugger(false);
          }}
        >
          Settings
        </button>
        
        <button 
          className="secondary-button"
          onClick={() => {
            setShowDebugger((prev) => !prev);
            setShowSettings(false);
          }}
        >
          Audio Debugger
        </button>

        <button 
          className={isClickThrough ? "active-pill-button" : "danger-button"}
          onClick={() => handleToggleClickThrough()}
          title={isClickThrough ? "Click or press Esc/Alt+C to disable Click-Through" : "Click to enable Click-Through mode"}
        >
          {isClickThrough ? 'Exit Click-Through' : 'Click-Through'}
        </button>
      </div>

      {showDebugger && (
        <AudioDebugger eventBus={eventBus} onClose={() => setShowDebugger(false)} />
      )}

      {showSettings && (
        <SettingsDialog onClose={() => setShowSettings(false)} />
      )}
    </main>
  );
}

export default function AppWrapper() {
  return (
    <ErrorBoundary fallback={<div className="error-boundary">Something went wrong starting the app.</div>}>
      <App />
    </ErrorBoundary>
  );
}
