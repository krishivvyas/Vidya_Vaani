# Test report (final clean run · 27 Nov 2026)

| # | Check | Result |
|---|---|---|
| 1 | `npm ci` | PASS (0 vulnerabilities) |
| 2 | `npm run typecheck` (strict, noUncheckedIndexedAccess) | PASS, 0 errors |
| 3 | `npm run lint` (`--max-warnings=0`, ≤180 lines/file, ≤40 lines/function) | PASS, 0 errors / 0 warnings |
| 4 | `npm run build` | PASS |
| 5 | `npm run test:coverage`: 11 files, 113 tests (coverage thresholds 90 % on all four metrics) | PASS |
| 6 | Startup with **no keys and no .env**: main screen loads | PASS |
| 7 | API (a) clean Hinglish answer → valid JSON, positive feedback | PASS |
| 8 | API (b) noisy answer, confidence 0.30 → retry prompt, `scores: null` (no penalty) | PASS |
| 9 | API (c) incomplete answer → exactly one follow-up question | PASS |
| 10 | Schema: every turn response validated (zod + smoke script) | PASS |
| 11 | Audio: non-empty, RIFF/WAVE header, exactly 100 ms leading silence | PASS |
| 12 | Real PDF upload (unpdf) and photo upload (tesseract OCR, about 3.8 s) | PASS |
| 13 | Browser journey (headless Edge, fake mic): setup → examiner speaks → auto-listen → retry → skip → scorecard → practice → end | PASS |
| 14 | Browser console errors/warnings during the journey | 0 |
| 15 | Server log unhandled exceptions | 0 |
| 16 | Hygiene: `console.log`, `debugger`, `any`, secret patterns in `src/` | none found |
| 17 | `docker compose up --build` + main screen + smoke test | run in GitHub Actions (`docker` job) |

## Coverage (src/utils + src/services)

| Scope | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| All | 98.47 % | 92.75 % | 98.81 % | 98.5 % |
| utils | 99.62 % | 93.94 % | 100 % | 99.76 % |
| services | 96.36 % | 91.4 % | 97.5 % | 96.26 % |
| services/providers | 99.21 % | 91.04 % | 98 % | 99.09 % |

## Test layers

| Layer | Tests |
|---|---|
| Pure logic (scoring, thresholds, VAD, WAV, phonetic, language, glossary, voice choice) | 61 |
| Sanitizers and validators | 11 |
| Service contract (timeouts, 429, fallback, providers, tokens, extraction, branches) | 32 |
| End-to-end journey with mocked providers | 9 |
