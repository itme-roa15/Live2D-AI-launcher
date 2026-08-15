# AI Companion

<p align="center">
  <img alt="Tauri" src="https://img.shields.io/badge/Tauri-v2-24C8DB?logo=tauri&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-green" />
</p>

A local-first, real-time AI companion desktop app inspired by Neuro-sama and Project AIRI. Features natural voice conversations with a Live2D avatar — complete with STT, LLM, TTS pipeline, natural turn-taking, barge-in, emotion recognition, and long-term memory.

## Features ✨
- **🗣️ Natural Voice Conversations**: Talk naturally with real-time speech-to-text (Whisper Large V3 Turbo) and text-to-speech (Qwen3-TTS).
- **🧠 Local LLM Intelligence**: Powered by Ollama and Qwen3.5 4B for low latency and high quality.
- **🎨 Interactive Avatar**: Live2D integration for expressive, animated responses.
- **⚡ Advanced Interactivity**: Supports natural turn-taking, barge-in (interruption), and emotion recognition.
- **💾 Long-Term Memory**: Remembers past conversations using Qdrant vector database.
- **🔒 Local First**: Your data stays on your machine.

## Architecture & Process Flow

### System Architecture

```mermaid
flowchart LR
    %% Subgraphs
    subgraph Input ["🎙️ Audio Input Layer"]
        MIC["Audio Input (Microphone)"]
        VAD["Voice Activity Detection (Silero VAD)"]
        STT["STT / ASR (Whisper Large V3 Turbo)"]
    end

    subgraph Core ["⚙️ Orchestration Layer"]
        ORCH["Conversation Orchestrator<br/>(State Machine / Turn Manager)"]
    end

    subgraph Intelligence ["🧠 Intelligence & Memory Layer"]
        LLM["LLM Service (Ollama / Qwen3.5 4B)"]
        MEM[("Memory & RAG (Qdrant)")]
    end

    subgraph Output ["🔊 Speech & Expression Layer"]
        TTS["TTS System (Qwen3-TTS)"]
        EMO["Emotion / Expression Engine"]
        SPK["Audio Output (Speaker Playback)"]
        AVATAR["Live2D Avatar (LipSync & Expressions)"]
    end

    %% Flow Connections
    MIC -->|Raw Audio Stream| VAD
    VAD -->|Speech Segments| STT
    STT -->|Transcribed Text| ORCH

    ORCH -->|Context & Prompt| LLM
    LLM <-->|Recall / Store Context| MEM
    
    LLM -->|Streaming Response Chunks| ORCH
    
    ORCH -->|Text Chunks| TTS
    ORCH -->|Emotion Tags / State| EMO

    TTS -->|Audio Buffer & Timestamps| SPK
    TTS -->|LipSync Visemes| AVATAR
    EMO -->|Expression / Motion State| AVATAR
```

### Conversation & Barge-in Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Audio as Audio / VAD
    participant ASR as ASR (Whisper)
    participant Orch as Orchestrator
    participant LLM as LLM (Ollama)
    participant Mem as Memory (Qdrant)
    participant TTS as TTS Service
    participant Output as Speaker & Live2D Avatar

    %% User Input Flow
    User->>Audio: Speaks phrase
    Audio->>Audio: Detect speech boundaries (VAD)
    Audio->>ASR: Stream audio buffer
    ASR-->>Orch: Final Transcript

    %% Context & Intelligence
    activate Orch
    Orch->>Mem: Query relevant context & persona
    Mem-->>Orch: Contextual memories
    Orch->>LLM: Stream prompt with context
    activate LLM
    
    %% Streaming & Output
    loop Streaming Text Chunks
        LLM-->>Orch: Stream tokens / sentences
        Orch->>TTS: Queue text chunk
        TTS-->>Output: Play audio & animate LipSync
    end
    deactivate LLM
    deactivate Orch

    %% Barge-in Interruption Scenario
    opt User Interrupts (Barge-in)
        User->>Audio: Starts speaking while AI responds
        Audio->>Orch: USER_SPEECH_STARTED (VAD)
        activate Orch
        Orch->>TTS: Cancel TTS generation
        Orch->>Output: Flush audio playback & reset expression
        Orch->>LLM: Abort active generation
        deactivate Orch
    end
```

### Orchestrator State Lifecycle

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> LISTENING: Start session
    
    LISTENING --> USER_SPEAKING: Speech detected (VAD)
    USER_SPEAKING --> PROCESSING: Speech ended (ASR transcribing)
    
    PROCESSING --> THINKING: Text transcribed / Prompt built
    THINKING --> AI_SPEAKING: First TTS chunk ready & playing
    
    AI_SPEAKING --> WAITING: TTS playback completed
    WAITING --> LISTENING: Timeout / Ready for input

    %% Barge-in Transition
    AI_SPEAKING --> INTERRUPTED: User speech detected (Barge-in)
    INTERRUPTED --> USER_SPEAKING: Flush playback & cancel tasks

    %% Error Handling
    PROCESSING --> ERROR: Transcription error
    THINKING --> ERROR: LLM error
    ERROR --> IDLE: Reset state
```

## Screenshots
<!-- TODO: Add screenshots -->

## Prerequisites
- Node.js >= 20.0.0
- pnpm >= 10.0.0
- Rust stable toolchain
- System dependencies for Tauri (varies by OS: macOS, Windows, Linux)

## Quick Start
1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/ai-companion.git
   cd ai-companion
   ```

2. **Install dependencies:**
   ```bash
   pnpm install
   ```

3. **Install Rust and Tauri CLI prerequisites.** Refer to the [Tauri prerequisites guide](https://v2.tauri.app/start/prerequisites/).

4. **Start external services:**
   - **Ollama**: Ensure Ollama is running and has Qwen3.5 4B pulled.
   - **Whisper Server**: Start your local whisper server.
   - **TTS Server**: Start the local TTS service.
   - **Qdrant**: Run Qdrant locally for vector memory.

5. **Run in Development Mode:**
   ```bash
   # Starts the React frontend and Tauri desktop window
   pnpm dev
   # Or directly run tauri dev
   pnpm tauri dev
   ```

## Project Structure
```text
ai-proj/
├── apps/desktop/          # Tauri + React desktop app
│   ├── src/               # React source (audio, avatar, intelligence, orchestrator)
│   ├── src-tauri/         # Rust/Tauri backend
├── packages/core/         # Shared core logic
├── packages/test-utils/   # Test helpers and mocks
```

## Available Scripts
| Command        | Description                            |
|----------------|----------------------------------------|
| `pnpm install` | Install monorepo dependencies          |
| `pnpm dev`     | Start development server and Tauri app |
| `pnpm build`   | Build the app for production           |
| `pnpm test`    | Run test suites                        |
| `pnpm format`  | Format code using Prettier             |
| `pnpm lint`    | Run ESLint                             |

## Configuration
Configure the application via the settings dialog in the UI or by adjusting environment variables.
- Copy `.env.example` to `.env` (if applicable) and fill in necessary service URLs.

[//]: # (## Documentation Links)

[//]: # (- [Architecture]&#40;docs/architecture.md&#41;)

[//]: # (- [Requirements]&#40;docs/requirements.md&#41;)

[//]: # (- [Milestones]&#40;docs/milestone.md&#41;)

[//]: # (- [Decisions / ADRs]&#40;docs/decisions.md&#41;)

## Tech Stack
| Category       | Technology                                    |
|----------------|-----------------------------------------------|
| Framework      | Tauri v2, React 19, Vite 7                    |
| Language       | TypeScript 5, Rust                            |
| AI Models      | Qwen3.5 4B, Whisper Large V3 Turbo, Qwen3-TTS |
| Rendering      | PixiJS v8, Live2D                             |
| State/Fetching | Zustand, TanStack Query                       |
| DB / Memory    | Qdrant                                        |


## Acknowledgments
- Inspired by Neuro-sama and Project AIRI.

## License
MIT License. See [LICENSE](LICENSE) for more details.
