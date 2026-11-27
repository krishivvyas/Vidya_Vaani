# Test report (final clean run · 27 Nov 2026)

| # | Check | Result |
|---|---|---|
| 1 | `npm ci` | PASS (0 vulnerabilities) |
| 2 | `npm run typecheck` (strict, noUncheckedIndexedAccess) | PASS, 0 errors |
| 3 | `npm run lint` (`--max-warnings=0`, ≤180 lines/file, ≤40 lines/function) | PASS, 0 errors / 0 warnings |
| 4 | `npm run build` | PASS |
| 5 | `npm run test:coverage`: 9 files, 103 tests | PASS |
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
| All | 97.47 % | 90.52 % | 97.18 % | 98.04 % |
| utils | 99.59 % | 93.86 % | 100 % | 99.74 % |
| services | 93.63 % | 85.52 % | 92.5 % | 95.14 % |
| services/providers | 99.19 % | 90.76 % | 97.91 % | 99.05 % |

## Test layers

| Layer | Tests |
|---|---|
| Pure logic (scoring, thresholds, VAD, WAV, phonetic, language, glossary) | 58 |
| Sanitizers and validators | 11 |
| Service contract (timeouts, 429, fallback, providers, tokens, extraction) | 25 |
| End-to-end journey with mocked providers | 9 |
