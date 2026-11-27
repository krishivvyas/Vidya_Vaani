# Deployment

## Docker (judges / any server)

```bash
docker compose up --build        # http://localhost:3000
```
- Multi-stage `node:22-alpine` image, Next.js standalone output, runs as a non-root user, with a health check on `/api/health`.
- No `.env` needed. To add keys, put them in a `.env` file next to `docker-compose.yml` or export them in the shell.

## Vercel (live link)

1. Push the repo to GitHub.
2. Go to vercel.com/new, import the repo, and keep the defaults (Next.js preset; build `next build`).
3. Optional env vars, under Settings → Environment Variables: `SESSION_SECRET` (recommended), `LLM_API_KEY`, `SARVAM_API_KEY` …
4. Deploy, then open the URL. The microphone works because Vercel serves HTTPS.

CLI alternative:
```bash
npx vercel login
npx vercel --prod
```

Why it works on serverless:
- Sessions are **stateless sealed tokens**, so no in-memory state is shared between invocations.
- Route `maxDuration` is set (ingest 60 s for OCR, others 30 s).
- OCR caches language data in `/tmp`. Tesseract worker files are force-included with `outputFileTracingIncludes`.
- Audio uploads are capped at 60 s of 16 kHz mono (about 2.6 MB base64), below Vercel's 4.5 MB body limit.

## Plain Node

```bash
npm ci && npm run build && npm start   # PORT=3000 by default
```
