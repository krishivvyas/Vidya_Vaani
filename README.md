# VidyaVaani · Vernacular Voice Viva Coach

> **Bolo, samjhao, score karo.** A voice-first viva (oral exam) coach for first-generation, regional-medium
> engineering, polytechnic and ITI students in India. Students answer in **Gujarati, Hindi, Marathi or Tamil mixed
> with English technical terms**, or in plain **English**, exactly the way they think, and an AI examiner listens,
> grades, explains and probes like a real external examiner.

[![CI](https://github.com/krishivvyas/Vidya_Vaani/actions/workflows/ci.yml/badge.svg)](https://github.com/krishivvyas/Vidya_Vaani/actions/workflows/ci.yml)

**Works with zero API keys.** Clone it, run one command, and the full loop works: browser speech recognition for
live captions, the browser's built-in voice, and a deterministic rubric grader. Add keys later to upgrade to Whisper/Sarvam
STT, an LLM examiner and Indic neural voices.

---

## Contents

- [The problem](#the-problem)
- [What it does](#what-it-does)
- [Quick start](#quick-start) (Docker · local · Vercel)
- [Configuration](#configuration)
- [How to use it](#how-to-use-it)
- [Architecture](#architecture)
- [API](#api)
- [Testing](#testing)
- [Edge cases handled](#edge-cases-handled)
- [Project structure](#project-structure)
- [Known limitations](#known-limitations)
- [Docs](#docs)

## The problem

Millions of students in tier-2/3 colleges, polytechnics and ITIs studied in their mother tongue until Class 12.
They **understand** "deadlock" or "debit balance", but freeze in an **English oral viva** and lose marks. A professor
with 60–100 students cannot give each one personal oral practice.

## What it does

1. **Setup.** Pick a language mode (English, Gujarati-English, Hinglish, Marathi-English, Tamil-English) and upload a chapter
   (PDF, photo with OCR, or .txt), or pick a built-in sample. VidyaVaani extracts the text, builds a technical
   glossary and creates **3 conceptual viva questions with hidden grading rubrics**.
2. **Live Viva Studio.** One screen, a reactive waveform, a big mic button and **no text boxes**. The examiner
   asks Question 1 aloud in code-mixed speech: *"Operating system ma deadlock su che, ane teni char conditions samjhavo?"*
3. **Spoken answer.** Tap the mic, or let **voice-activity detection** listen automatically. Live captions stream as you speak.
4. **Evaluate and probe.** After 2.5 s of silence (4 s if you have only just started), the answer is graded against
   the chapter. The examiner confirms what was right, explains what was missing in simple mother-tongue phrasing,
   and asks **one follow-up question**.
5. **Scorecard.** After 3 questions: **Conceptual Accuracy, Technical Vocabulary, Clarity**, a spoken readiness
   summary, and a **Practice Weak Topic** button (or just *say* "practice").

## Quick start

### Option A: Docker (one command)

```bash
git clone https://github.com/krishivvyas/Vidya_Vaani.git
cd Vidya_Vaani
docker compose up --build
```

Open **http://localhost:3000**. No `.env` file or keys are needed.

### Option B: Local Node.js (v20.9+; v22 recommended)

```bash
npm install
npm run dev          # http://localhost:3000
# or production:
npm run build && npm start
```

> Use **Chrome or Edge** for live captions (Web Speech API). The mic needs `localhost` or HTTPS.

### Option C: Vercel (live link)

The app is serverless-ready: sessions are **stateless encrypted tokens**, so there is no server memory to lose between invocations.

1. Push this repo to GitHub (public).
2. On [vercel.com/new](https://vercel.com/new), import the repo. Framework: **Next.js** (auto-detected). No build settings to change.
3. *(Optional)* Add environment variables from `.env.example`. Set `SESSION_SECRET` to any long random string.
4. Deploy. The main screen works immediately, with no keys.

Or from a terminal: `npx vercel login`, then `npx vercel --prod`.

## Configuration

Every variable is **optional** (see [`.env.example`](.env.example)). Placeholder values such as `your-...` are treated as "not set".

| Variable | Purpose | Without it |
|---|---|---|
| `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` | Any **OpenAI-compatible** chat API (Groq free tier by default, OpenAI, Ollama, vLLM, Gemini-compat) for grading and question generation | Offline rubric grader and template questions |
| `STT_API_KEY`, `STT_BASE_URL`, `STT_MODEL` | Whisper-compatible speech-to-text with the **glossary as vocabulary prompt**. Defaults to the LLM key and base URL | Browser live captions are used as the transcript |
| `SARVAM_API_KEY` | Sarvam **Saaras v4** Indic STT and **Bulbul** Indic TTS voices (most natural for Indian languages) | Next TTS option below, else the best browser voice |
| `TTS_API_KEY`, `TTS_BASE_URL`, `TTS_MODEL`, `TTS_VOICE` | Natural neural voice from any OpenAI-compatible `/audio/speech` API (default `gpt-4o-mini-tts`, voice `coral`, styled as a warm Indian examiner) | Best available browser voice plus a soft WAV chime |
| `SESSION_SECRET` | Encrypts the session token that carries the hidden rubric | Uses the Vercel deployment URL, or a per-process random secret in Docker |
| `OCR_LANGS` | Tesseract languages for photo uploads, e.g. `eng+hin+guj` | `eng` |

The **AI services status** panel on the setup screen shows `key set` or `key not set` for each service.

## How to use it

1. Choose your language mode.
2. Upload a chapter PDF or photo, or click **Operating Systems: Deadlocks** or **OOP: Polymorphism**.
3. Allow microphone access. The examiner speaks. When the waveform turns green, answer naturally, mixing languages freely.
4. Stop talking: after a short pause your answer is graded automatically (or tap the mic to submit).
5. Say **"skip"** (or tap *Skip question*) if you are stuck. After 8 s of silence the examiner nudges:
   *"Jitna yaad hai utna bolo, ya 'skip' kaho."*
6. Review the scorecard, then tap **Practice Weak Topic** or say **"practice"**.

## Architecture

```
Browser (Next.js client)                                  Server (Next.js route handlers, Node runtime)
┌──────────────────────────────────────┐                 ┌─────────────────────────────────────────────────┐
│ VivaController (state machine)       │  POST /ingest   │ extract: unpdf ─► OCR (tesseract.js) fallback    │
│  ├ AudioEngine (Web Audio)           │ ──────────────► │ glossary ─► questions + hidden rubrics           │
│  │   mic (noiseSuppression, AEC)     │                 │   (sample bank │ LLM │ offline templates)        │
│  │   AudioWorklet ─► 16 kHz PCM WAV  │                 │ seal session (AES-256-GCM token)                 │
│  │   VAD state machine (utils/vad)   │  POST /viva/turn│                                                  │
│  │   playback ─► analyser ─► wave    │ ──────────────► │ open token ─► STT chain ─► phonetic correction   │
│  ├ Captioner (Web Speech, live)      │                 │ ─► retry gate (conf < 65 %) ─► skip detection    │
│  └ browser voice (offline TTS)       │ ◄────────────── │ ─► LLM grade (context-grounded) │ offline grader │
│ React UI (no free-text in studio)    │  JSON + WAV     │ ─► follow-up / next / scorecard ─► TTS chain     │
└──────────────────────────────────────┘                 │ ─► WAV + 100 ms leading silence ─► new token     │
                                                         └─────────────────────────────────────────────────┘
```

**Provider abstraction** (`src/services/providers`). STT, LLM and TTS each sit behind an interface. The registry
builds a chain from configured providers and **always appends a free fallback**. `runChain` tries each in order, so
a timeout, a 429 or an outage silently falls through: Whisper → Sarvam → browser captions; LLM → offline grader;
Sarvam TTS → offline WAV and browser voice.

**Stateless sessions.** The full session (questions, hidden rubrics, results) is deflated and sealed with AES-256-GCM.
The client holds only an opaque token and sends it back each turn. The design works on any number of serverless
instances and leaks no rubric to the browser.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## API

| Method | Route | Body | Returns |
|---|---|---|---|
| `GET` | `/api/health` | none | provider status (`keySet` per service) |
| `POST` | `/api/ingest` | multipart `file` + `language`, or JSON `{sampleId \| text, language}` | `sessionToken`, glossary, questions (no rubrics), intro audio |
| `POST` | `/api/viva/turn` | `{sessionToken, audioBase64 (16 kHz mono WAV), clientTranscript, clientConfidence, command}` | `{transcript, feedback_speech, missing_concepts, next_question, scores, status, scorecard, audio, session_token}` |
| `POST` | `/api/viva/practice` | `{sessionToken}` | a new mini-viva on the weakest topic |
| `POST` | `/api/tts` | `{text, language}` | WAV audio payload |

`status` is one of `graded`, `follow_up`, `retry`, `skipped` or `complete`. All audio is a valid WAV that starts with
**100 ms of silence** to prevent first-syllable clipping. Errors return `{error, code, retry}` with a friendly message.

## Testing

```bash
npm run typecheck      # tsc --noEmit (strict + noUncheckedIndexedAccess)
npm run lint           # eslint, max-warnings=0, max 180 lines/file, max 40 lines/function
npm run test           # vitest
npm run test:coverage  # coverage thresholds enforced on src/utils and src/services
npm run build
npm run smoke -- http://localhost:3000   # live API checks against a running server (no keys)
```

The four test layers (113 tests):

| Layer | Files | What it proves |
|---|---|---|
| Pure logic | `tests/unit/scoring`, `audio`, `phonetic`, `content` | scoring and threshold math incl. boundaries and empty input, VAD timing, WAV encoding, phonetic matching, transliteration |
| Sanitizers and validators | `tests/unit/sanitize` | prompt injection, `System:` delimiters, script tags, control chars, invalid ranges |
| Service contract | `tests/services/*` | timeout aborts, 429 retry and RateLimitError, offline fallback, provider parsing, sealed tokens, OCR timeout |
| End-to-end journey | `tests/e2e/journey` | setup → clean answer → noisy retry → follow-up → skip → scorecard → practice, with mocked providers, every response schema-validated |

GitHub Actions runs all of this, then starts the app **with no keys** and runs `docker compose up --build` plus the live smoke test.

## Edge cases handled

- **Noise.** WebRTC `noiseSuppression`, `echoCancellation` and `autoGainControl` are on. STT confidence below 65 % is never graded: the examiner says *"Awaaz clear nathi aavti, please mic najik rakhine fari bolo"* and listens again.
- **Accents.** The glossary is passed as a Whisper vocabulary prompt. Phonetic fuzzy matching maps *dedlok → deadlock* and *polimorfijam → polymorphism*. Devanagari and Gujarati script is transliterated, so `ડેડલોક` matches too.
- **Code-switching.** Per-utterance language detection (script plus romanized markers) means mid-sentence switching never fails.
- **Hesitation.** There is a 4 s thinking pause for short answers and 2.5 s end-of-turn once fluent. After 8 s of silence the examiner nudges. Saying "skip" moves on.
- **Unheard answers.** The app waits for the recognizer's final words before submitting. Empty answers are handled in the browser without a request, audio is uploaded only when a server STT key exists, and after 2 unheard attempts auto-listen pauses until the student taps the mic (request loop guard).
- **Broken input.** Empty audio, scanned PDFs, failed OCR, expired sessions and API failures show a friendly banner with **Retry** and **Start over**, never a blank screen.
- **Missing keys.** The app starts and works fully. The status panel shows `key not set`.
- **Prompt safety.** All text is sanitized before entering prompts: control chars, markdown, `System:` and `[INST]` delimiters, `<script>` and "ignore previous instructions" are stripped. LLM output is schema-validated and sanitized again.

## Project structure

```
src/
  app/                 layout (skip link, lang, meta), page, API routes
  components/          small presentational components (Setup, Studio, Scorecard…)
  hooks/               useVivaController, useAudioStudio (waveform)
  lib/                 browser: AudioEngine, Captioner, VivaController, API client
  services/            server: ingest, viva turn, practice, http, chain, session token, OCR
    providers/         STT / LLM / TTS implementations and registry
  utils/               pure logic: scoring, VAD, WAV, phonetic, language, sanitize, schemas
  data/                phrases (4 languages), sample chapters, lexicon
  types/               shared TypeScript types
  constants.ts         endpoints, thresholds, timeouts, storage keys
tests/                 unit · services · e2e
scripts/api-smoke.mjs  live API smoke test
```

## Known limitations

- Without keys, transcription relies on the browser's Web Speech API (Chrome/Edge). Firefox and Safari need an STT key.
- The offline grader is keyword/rubric based. It recognises concepts but cannot judge reasoning the way an LLM can.
- Scanned PDFs have no text layer. Upload a photo of the page instead, which goes through OCR.
- Marathi and Hindi share Devanagari, so script-only detection labels Marathi as `hi`. Romanized markers still separate them.
- **Voice languages:** the examiner's voice speaks native script (ગુજરાતી / हिंदी / मराठी with English technical terms) while the screen shows romanized text. Sarvam Bulbul v3 voices Gujarati, Hindi, Marathi and Indian English natively. Without a key, the browser uses a native voice if the device has one (Edge has natural Gujarati, Hindi and Marathi voices; Chrome has Hindi, which also reads Marathi) and otherwise falls back to romanized text with an Indian-English voice. Tamil is spoken romanized for now.
- Without a TTS key, voice quality depends on the browser. VidyaVaani waits for voices to load, then picks the most natural one (Edge "Online (Natural)" voices, Google voices, Indian English first) and speaks phrase by phrase. Microsoft Edge gives the best free voices. For a truly human voice, set `SARVAM_API_KEY` or `TTS_API_KEY`.
- OCR downloads Tesseract language data on first use, which needs internet.

## Docs

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): design decisions and data flow
- [docs/PITCH_DECK.md](docs/PITCH_DECK.md) and [docs/VidyaVaani-Pitch-Deck.pdf](docs/VidyaVaani-Pitch-Deck.pdf): pitch deck
- [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md): 3-minute demo video script
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): Docker, Vercel and self-hosting
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md): latest verification results

## License

MIT, see [LICENSE](LICENSE).
