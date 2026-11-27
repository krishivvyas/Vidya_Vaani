# Architecture

## Goals that shaped the design

1. **Voice-only studio.** The student never types. Everything is mic → captions → spoken feedback.
2. **Never dead.** No key, a rate limit or an outage must degrade quality, never break the demo.
3. **Serverless-safe.** Must run on Vercel (many short-lived instances) and in a single Docker container.
4. **Small, testable units.** Pure logic in `src/utils`, I/O in `src/services`, UI in `src/components`.
   ESLint enforces ≤180 lines per file and ≤40 lines per function.

## Request flow

### 1. Ingest (`POST /api/ingest`)
```
upload ─► detectKind (magic bytes / mime / extension)
        ├─ pdf   ─► unpdf text layer ─(empty)─► "scanned_pdf" friendly error
        ├─ image ─► tesseract.js OCR (45 s timeout, /tmp cache)
        └─ text  ─► UTF-8 decode
     ─► sanitizeForPrompt ─► extractGlossary (seed lexicon + Title-Case names + frequent bigrams)
     ─► questions: sample bank │ LLM (JSON, zod-validated) │ offline templates
     ─► Session { questions + hidden rubrics, chunks, results } ─► sealSession (deflate + AES-256-GCM)
     ─► intro speech ─► TTS chain ─► WAV + 100 ms silence
```

### 2. Viva turn (`POST /api/viva/turn`)
```
openSession(token) ─(invalid/expired)─► 404 "session expired, start again"
  command=skip ───────────────────────► record 0, give hint, next question
  hear(): WAV valid? ─► STT chain [whisper(prompt=glossary) → sarvam → browser captions]
          ─► sanitize ─► correctTranscript (phonetic snap to glossary)
  "skip" utterance? ─► skip flow
  shouldRetry (empty or confidence < 0.65) ─► retry speech, state unchanged (no penalty)
  activeQuestion (follow-up uses only the missed rubric points)
  grade(): retrieveContext(chunks, question+rubric) ─► LLM chain [LLM → offline grader]
  applyGrade(): first answer + accuracy < 75 + missing ─► ONE follow-up
                else advance ─► next question │ complete ─► scorecard + summary speech
  ─► TTS ─► WAV + 100 ms silence ─► sealSession ─► response
```

## Key modules

| Module | Responsibility |
|---|---|
| `utils/scoring.ts` | accuracy = rubric coverage; vocabulary = expected-term usage (target ≤4); clarity = length, fillers, STT confidence; readiness thresholds 75/50 |
| `utils/vad.ts` | pure VAD reducer: speech start, end-of-turn (2.5 s, or 4 s while the answer is still short), 8 s nudge, 60 s cap |
| `utils/phonetic.ts` | normalisation, phonetic keys, Levenshtein similarity ≥0.8, transcript correction |
| `utils/transliterate.ts` | Devanagari and Gujarati to Latin with schwa deletion |
| `utils/language.ts` | per-utterance script + romanized-marker detection, English ratio, code-mix flag |
| `utils/sanitize.ts` | prompt sanitizer pipeline |
| `utils/wav.ts` | WAV encode/parse (RIFF chunk walk), silence prepend, resample, chime |
| `services/http.ts` | `AbortController` timeouts, one capped retry on 429, typed errors |
| `services/chain.ts` | ordered provider fallback with user-visible notices |
| `services/sessionToken.ts` | stateless sealed sessions |
| `lib/audioEngine.ts` | browser: getUserMedia with WebRTC noise suppression, AudioWorklet PCM capture, analyser, playback |
| `lib/vivaController.ts` | browser: the voice loop state machine, with a flow counter that cancels stale async flows |

## Why these choices

- **OpenAI-compatible LLM interface.** One adapter covers Groq (free tier), OpenAI, Together, local Ollama and vLLM.
  Switching vendor is an env change, not a code change.
- **Browser speech as the free tier.** Chrome's on-device and online recognition gives live captions at zero cost.
  When a server STT key exists, the server transcript wins and the captions remain the live display.
- **Sealed tokens over a database.** A prototype needs no DB, and the token keeps rubrics hidden while staying horizontally scalable.
- **Deterministic offline grader.** It makes tests reproducible and guarantees a working demo for judges without keys.

## Security notes

- No secrets in code. All keys come from env, and placeholders are ignored.
- Every user-derived string is sanitized before prompts. LLM output is zod-validated, clamped and sanitized again.
- Uploads are limited to 8 MB and restricted to an allow-list of types. The token is authenticated (GCM tag), so tampering is rejected.
- Security headers: `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy: microphone=(self)`.
