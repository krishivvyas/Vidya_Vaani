# VidyaVaani · Vernacular Voice Viva Coach

> **Bolo, samjhao, score karo.** A voice-first viva (oral exam) coach for first-generation, regional-medium
> engineering, polytechnic and ITI students in India. Students answer in **Gujarati, Hindi, Marathi or Tamil mixed
> with English technical terms**, or in plain **English**, exactly the way they think, and an AI examiner listens,
> grades, explains and probes like a real external examiner.

[![CI](https://github.com/krishivvyas/Vidya_Vaani/actions/workflows/ci.yml/badge.svg)](https://github.com/krishivvyas/Vidya_Vaani/actions/workflows/ci.yml)

**Works with zero API keys.** Clone it, run one command, and the full loop works: browser speech recognition for
live captions, the browser's built-in voice, and an offline rubric grader that understands mother-tongue answers.
Add keys later to upgrade to Whisper/Sarvam STT, an LLM examiner and Indic neural voices.

---

## Contents

- [The problem](#the-problem)
- [What it does](#what-it-does)
- [Quick start](#quick-start)
- [How to use it](#how-to-use-it)
- [Configuration](#configuration)
- [Architecture](#architecture)
- [API](#api)
- [Testing](#testing)
- [Edge cases handled](#edge-cases-handled)
- [Project structure](#project-structure)
- [Known limitations](#known-limitations)

## The problem

Millions of students in tier-2/3 colleges, polytechnics and ITIs studied in their mother tongue until Class 12.
They **understand** "deadlock" or "debit balance", but freeze in an **English oral viva** and lose marks. A professor
with 60–100 students cannot give each one personal oral practice.

## What it does

1. **Setup.** Pick a language mode (English, Gujarati-English, Hinglish, Marathi-English, Tamil-English) and upload a
   chapter (PDF, photo with OCR, or .txt), or pick a built-in sample. VidyaVaani extracts the text, builds a technical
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

### Docker (one command)

```bash
git clone https://github.com/krishivvyas/Vidya_Vaani.git
cd Vidya_Vaani
docker compose up --build
```

Open **http://localhost:3000**. No `.env` file or keys are needed.

### Node.js (v20.9+; v22 recommended)

```bash
npm install
npm run dev          # http://localhost:3000
# or production:
npm run build && npm start
```

> Use **Chrome or Edge**: live captions use the browser's Web Speech API, and Edge has the most natural free voices.
> The microphone needs `localhost` or HTTPS.

## How to use it

1. Choose your language mode.
2. Upload a chapter PDF or photo, or click **Operating Systems: Deadlocks** or **OOP: Polymorphism**.
3. Allow microphone access. The examiner speaks. When the waveform turns green, answer naturally, mixing languages freely.
4. Stop talking: after a short pause your answer is graded automatically (or tap the mic to submit).
5. Say **"skip"** (or tap *Skip question*) if you are stuck. After 8 s of silence the examiner nudges:
   *"Jitna yaad hai utna bolo, ya 'skip' kaho."*
6. Review the scorecard, then tap **Practice Weak Topic** or say **"practice"**.

## Configuration

Every variable is **optional** (see [`.env.example`](.env.example)). Placeholder values such as `your-...` are treated as "not set".

| Variable | Purpose | Without it |
|---|---|---|
| `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` | Any **OpenAI-compatible** chat API (Groq free tier by default, OpenAI, Ollama, vLLM, Gemini-compat) for grading and question generation | Offline rubric grader with a mother-tongue concept dictionary, and template questions |
| `STT_API_KEY`, `STT_BASE_URL`, `STT_MODEL` | Whisper-compatible speech-to-text with the **glossary as vocabulary prompt**. Defaults to the LLM key and base URL | Browser live captions are used as the transcript |
| `SARVAM_API_KEY` (+ `SARVAM_TTS_MODEL`, `SARVAM_TTS_SPEAKER`) | Sarvam **Saaras v4** Indic STT (code-mix mode, glossary key terms) and **Bulbul v3** Indic voices | Next TTS option below, else the best browser voice |
| `TTS_API_KEY`, `TTS_BASE_URL`, `TTS_MODEL`, `TTS_VOICE` | Natural neural voice from any OpenAI-compatible `/audio/speech` API (default `gpt-4o-mini-tts`, voice `coral`) | Best available browser voice plus a soft WAV chime |
| `SESSION_SECRET` | Encrypts the session token that carries the hidden rubric | A per-process random secret |
| `OCR_LANGS` | Tesseract languages for photo uploads, e.g. `eng+hin+guj` | `eng` |

The **AI services status** panel on the setup screen shows `key set` or `key not set` for each service.

## Architecture

```
Browser (Next.js client)                                  Server (Next.js route handlers, Node runtime)
┌──────────────────────────────────────┐                 ┌─────────────────────────────────────────────────┐
│ VivaController (state machine)       │  POST /ingest   │ extract: unpdf ─► OCR (tesseract.js) fallback    │
│  ├ Listener: mic + VAD + captions    │ ──────────────► │ glossary ─► questions + hidden rubrics           │
│  │   AudioEngine (Web Audio, WebRTC  │                 │   (sample bank │ LLM │ offline templates)        │
│  │   noise suppression, 16 kHz WAV)  │                 │ seal session (AES-256-GCM token)                 │
│  │   VAD state machine (utils/vad)   │  POST /viva/turn│                                                  │
│  ├ Captioner (Web Speech, live)      │ ──────────────► │ open token ─► STT chain ─► phonetic correction   │
│  ├ turn guard (no empty requests)    │                 │ ─► retry gate (conf < 65 %) ─► skip detection    │
│  └ browser voice (native-script      │ ◄────────────── │ ─► LLM grade │ offline grader + concept glossing │
│     speech, best natural voice)      │  JSON + WAV     │ ─► follow-up / next / scorecard ─► TTS chain     │
│ React UI (no free-text in studio)    │                 │ ─► WAV + 100 ms leading silence ─► new token     │
└──────────────────────────────────────┘                 └─────────────────────────────────────────────────┘
```

**Provider abstraction** (`src/services/providers`). STT, LLM and TTS each sit behind an interface. The registry
builds a chain from configured providers and **always appends a free fallback**. `runChain` tries each in order, so
a timeout, a 429 or an outage silently falls through: Whisper → Sarvam → browser captions; LLM → offline grader;
Sarvam / OpenAI-compatible TTS → offline WAV and browser voice.

**Display vs. voice text.** The screen shows romanized code-mix (*"Saras! … barabar che"*), while the voice speaks
native script with English terms kept in English (*"સરસ! … બરાબર છે"*), so Indic voices pronounce it naturally.

**Mother-tongue grading.** Without an LLM, answers are transliterated to Latin, mother-tongue words are glossed to
English concepts (*અલગ / अलग / वेगळा → "different"*, with Indic suffixes allowed), and matched phonetically and
order-independently against the hidden rubric.

**Stateless sessions.** The full session (questions, hidden rubrics, results) is deflated and sealed with AES-256-GCM.
The client holds only an opaque token and sends it back each turn, so no rubric ever reaches the browser.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## API

| Method | Route | Body | Returns |
|---|---|---|---|
| `GET` | `/api/health` | none | provider status (`keySet` per service) |
| `POST` | `/api/ingest` | multipart `file` + `language`, or JSON `{sampleId \| text, language}` | `sessionToken`, glossary, questions (no rubrics), intro audio |
| `POST` | `/api/viva/turn` | `{sessionToken, audioBase64 (16 kHz mono WAV), clientTranscript, clientConfidence, command}` | `{transcript, feedback_speech, missing_concepts, next_question, scores, status, scorecard, audio, session_token}` |
| `POST` | `/api/viva/practice` | `{sessionToken}` | a new mini-viva on the weakest topic |
| `POST` | `/api/tts` | `{text, language}` | WAV audio payload |

`language` is one of `en`, `gu-en`, `hi-en`, `mr-en`, `ta-en`. `status` is one of `graded`, `follow_up`, `retry`,
`skipped` or `complete`. All audio is a valid WAV that starts with **100 ms of silence** to prevent first-syllable
clipping. Errors return `{error, code, retry}` with a friendly message.

## Testing

```bash
npm run typecheck      # tsc --noEmit (strict + noUncheckedIndexedAccess)
npm run lint           # eslint, max-warnings=0, max 180 lines/file, max 40 lines/function
npm run test           # vitest
npm run test:coverage  # 90 % coverage thresholds enforced on src/utils and src/services
npm run build
npm run smoke -- http://localhost:3000   # live API checks against a running server (no keys)
```

The four test layers (133 tests):

| Layer | Files | What it proves |
|---|---|---|
| Pure logic | `tests/unit/*` | scoring and threshold math incl. boundaries and empty input, VAD timing, WAV encoding, phonetic matching, transliteration, mother-tongue concept matching, voice selection, turn guard |
| Sanitizers and validators | `tests/unit/sanitize` | prompt injection, `System:` delimiters, script tags, control chars, invalid ranges |
| Service contract | `tests/services/*` | timeout aborts, 429 retry and RateLimitError, offline fallback, exact Sarvam/Whisper/OpenAI request contracts, sealed tokens, OCR timeout |
| End-to-end journey | `tests/e2e/journey` | setup → clean answer → noisy retry → follow-up → skip → scorecard → practice (plus an English-mode run), with mocked providers, every response schema-validated |

GitHub Actions runs all of this, then starts the app **with no keys** and runs `docker compose up --build` plus the live smoke test.

## Edge cases handled

- **Noise.** WebRTC `noiseSuppression`, `echoCancellation` and `autoGainControl` are on. STT confidence below 65 % is never graded: the examiner says *"Awaaz clear nathi aavti, please mic najik rakhine fari bolo"* and listens again.
- **Accents.** The glossary is passed as an STT vocabulary prompt. Phonetic fuzzy matching maps *dedlok → deadlock* and *polimarfijham → polymorphism*. Devanagari and Gujarati script is transliterated, so `ડેડલોક` matches too.
- **Mother-tongue answers.** A concept dictionary credits ideas expressed in Gujarati, Hindi or Marathi (*સરખું* = same, *વધારે* = more, *अलग* = different) even with no AI key.
- **Code-switching.** Per-utterance language detection (script plus romanized markers) means mid-sentence switching never fails.
- **Hesitation.** There is a 4 s thinking pause for short answers and 2.5 s end-of-turn once fluent. After 8 s of silence the examiner nudges (the mic is muted while it speaks). Saying "skip" moves on.
- **Unheard answers.** The app waits for the recognizer's final words before submitting. Empty answers are handled in the browser without a request, audio is uploaded only when a server STT key exists, and after 2 unheard attempts auto-listen pauses until the student taps the mic.
- **Broken input.** Empty audio, scanned PDFs, failed OCR, expired sessions and API failures show a friendly banner with **Retry** and **Start over**, never a blank screen.
- **Missing keys.** The app starts and works fully. The status panel shows `key not set`.
- **Prompt safety.** All text is sanitized before entering prompts: control chars, markdown, `System:` and `[INST]` delimiters, `<script>` and "ignore previous instructions" are stripped. LLM output is schema-validated and sanitized again.

## Project structure

```
src/
  app/                 layout (skip link, lang, meta), page, API routes
  components/          small presentational components (Setup, Studio, Scorecard…)
  hooks/               useVivaController, useAudioStudio (waveform)
  lib/                 browser: AudioEngine, Listener, Captioner, VivaController, voice, API client
  services/            server: ingest, viva turn, practice, http, chain, session token, OCR
    providers/         STT / LLM / TTS implementations and registry
  utils/               pure logic: scoring, VAD, WAV, phonetic, gloss, language, voice, sanitize, schemas
  data/                phrases (5 languages, display + native-script speech), sample chapters, lexicons
  types/               shared TypeScript types
  constants.ts         endpoints, thresholds, timeouts, storage keys
tests/                 unit · services · e2e
scripts/api-smoke.mjs  live API smoke test
```

## Known limitations

- Without keys, transcription relies on the browser's Web Speech API (Chrome/Edge). Firefox and Safari need an STT key.
- Each language mode recognises one language: in Gujarati mode, a mostly-English answer may be misheard. Pick **English** mode for English answers.
- The offline grader matches concepts through a dictionary and phonetics. It cannot follow reasoning the way an LLM can.
- Without a voice key, voice quality depends on the device: Edge has natural Gujarati, Hindi and Marathi voices; Chrome has Hindi (also used for Marathi, and for Gujarati via script conversion). Tamil is spoken romanized.
- Scanned PDFs have no text layer. Upload a photo of the page instead, which goes through OCR.
- OCR downloads Tesseract language data on first use, which needs internet.

## License

MIT, see [LICENSE](LICENSE).
