# Manim Error-Fixing Pipeline with AI

Pipeline that generates Manim CE scenes from a text prompt using Gemini, auto-runs them, captures errors, and retries with fixes until success. Artifacts for each iteration are saved to `runtime/`.

## Tech Stack
- Node.js + TypeScript (ES modules)
- Gemini SDK: `@google/generative-ai`
- Manim Community Edition (via Docker base image)
- Optional Express UI to browse logs

## Quick Start (Docker)
1. Create `.env` from sample and set your `GEMINI_API_KEY`:
   ```
   cp .env.sample .env
   # edit .env
   ```
2. Build the image:
   ```
   docker build -t manim-ai-pipeline .
   ```
3. Run the pipeline (mount runtime for outputs):
   ```
   docker run --rm --env-file .env -v $(pwd)/runtime:/app/runtime manim-ai-pipeline \
     node dist/index.js "A circle morphs into a square"
   ```
4. Optional UI:
   ```
   docker run --rm -p 3000:3000 --env-file .env -v $(pwd)/runtime:/app/runtime manim-ai-pipeline \
     node dist/server.js
   # Open http://localhost:3000
   ```

## Local Development
```
npm install
npm run dev -- "A bouncing red ball"
```

## Structure
- `src/services/GeminiService.ts` — wraps Gemini model calls (generate + fix)
- `src/services/ManimRunner.ts` — runs manim as a subprocess, collects stdout/stderr
- `src/pipeline/Pipeline.ts` — orchestrates iterations and artifact saving
- `src/index.ts` — CLI entry
- `src/server.ts` — minimal UI to browse iterations
- `runtime/` — artifacts per iteration (created at runtime)

## Environment
- `GEMINI_API_KEY` — required
- `MODEL_NAME` — default `gemini-1.5-pro`
- `MAX_ITERS` — default `5`
- `MANIM_RENDER_QUALITY` — default `pql` (preview quick low)
- `OUTPUT_DIR` — default `runtime`
 - `MANIM_CMD` — override manim command (e.g., `python3 -m manim`)

## Notes
- The scene class must be `AI_Scene` for the runner to target it explicitly.
- The pipeline times out each manim run at 60s by default.
- Videos are usually printed by Manim in stdout; path is captured if present; otherwise check `runtime/media/`.

### If you see `spawn manim ENOENT`
- Manim CLI is not in your PATH.
- Options to fix:
  - Install Manim CE locally so `manim` is available.
    - Example (using pipx): `pipx install manim` or via venv `pip install manim` and ensure the venv bin is on PATH.
  - Or set `MANIM_CMD` to use Python module invocation:
    - `MANIM_CMD="python3 -m manim" npm start -- "Your prompt"`
  - Or run inside the provided Docker image which already contains Manim CE.
