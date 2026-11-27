# VidyaVaani: Pitch Deck (text version)

PDF: [VidyaVaani-Pitch-Deck.pdf](VidyaVaani-Pitch-Deck.pdf) · Source: [deck/pitch-deck.html](deck/pitch-deck.html)
(regenerate with Edge or Chrome: `msedge --headless --no-pdf-header-footer --print-to-pdf=out.pdf docs/deck/pitch-deck.html`).

## 1. Problem and solution
**Problem.** First-generation students in tier-2/3 engineering colleges, polytechnics and ITIs studied in Gujarati, Hindi,
Marathi or Tamil up to Class 12. They understand concepts but lose marks in English oral vivas because they freeze or
cannot explain fluently. They think in their mother tongue mixed with English technical terms. Professors with 60–100
students cannot give individual oral practice.

**Solution.** VidyaVaani is a voice-first AI external examiner. Upload a chapter (PDF or photo). It builds a glossary and 3
conceptual questions with hidden rubrics, asks them aloud in code-mixed speech, listens to spoken answers in any
language mix (live captions, voice-activity detection), grades against the chapter, gives warm spoken feedback with
missing points in simple mother-tongue phrasing, asks one follow-up, and ends with a scorecard (Conceptual Accuracy,
Technical Vocabulary, Clarity) and a "Practice Weak Topic" loop.

## 2. Who it is for (approximate, to be verified)
- B.E./B.Tech: about 37 lakh enrolled students (AISHE 2021-22).
- Polytechnic diploma: 10+ lakh students in 3,000+ institutes.
- ITIs: 14,000+ institutes, about 25 lakh seats (DGT).
- Buyers: students (freemium), colleges and polytechnics (per-student licence plus faculty dashboard), state skill missions and placement cells.

## 3. What it depends on, and the fallback plan
| Layer | Primary | Fallback if costly or down |
|---|---|---|
| STT | Whisper-compatible API (Groq) with glossary prompt; Sarvam Saarika | Browser speech recognition (free); self-hosted Whisper |
| LLM | Any OpenAI-compatible model (Groq Llama 3.1 8B free tier, OpenAI, Gemini, Ollama) | Deterministic rubric grader and template questions |
| TTS | Sarvam Bulbul Indic voices | Browser speech synthesis and a WAV earcon |
| Docs | unpdf, tesseract.js (local, open source) | none needed |

Swappable interfaces, plus automatic fall-through on timeout or HTTP 429, mean a vendor change is a config change. The product runs end-to-end with zero keys.

## 4. Launch plan
- **Months 0–3:** pilots in 3–5 polytechnics and engineering colleges (Gujarat and Maharashtra) via faculty and T&P officers; student ambassadors run "viva weeks" before practical exams; a WhatsApp-shareable link that works on low-end Android Chrome.
- **Months 3–12:** syllabus packs (GTU, MSBTE, Anna University, AKTU); faculty dashboard of class weak topics; partnerships with state skill missions and ITIs; extend to placement-interview practice.
