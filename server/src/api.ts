import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { join } from 'path';
import { existsSync, readdirSync, readFileSync } from 'fs';
import apiRoutes from './routes/routes.js';
import type { PipelineConfig } from './types.js';

const app = express();
app.use(express.json());
app.use(cors());

const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const outputDir = process.env.OUTPUT_DIR || 'runtime';

function getEnv(name: string, def?: string): string {
  const v = process.env[name] ?? def;
  if (v === undefined) throw new Error(`Missing env ${name}`);
  return v;
}

const apiKey = getEnv('GEMINI_API_KEY');
const modelName = getEnv('MODEL_NAME', 'gemini-1.5-pro');
const manimQuality = getEnv('MANIM_RENDER_QUALITY', 'pql');
const maxIters = parseInt(getEnv('MAX_ITERS', '5'), 10);
const timeoutMs = parseInt(getEnv('MANIM_TIMEOUT_MS', '60000'), 10);

const config: PipelineConfig = {
  modelName,
  maxIters,
  outputDir: join(process.cwd(), outputDir),
  manimQuality: manimQuality as any,
  timeoutMs,
};

app.locals.config = config;
app.locals.apiKey = apiKey;
app.locals.manimQuality = manimQuality;
app.locals.outputDir = outputDir;
app.locals.timeoutMs = timeoutMs;

app.use('/api', apiRoutes);

app.get('/', (_req, res) => {
  if (!existsSync(outputDir)) return res.send('No runs yet.');
  const entries = readdirSync(outputDir, { withFileTypes: true })
    .filter(d => d.isDirectory() && d.name.startsWith('iter-'))
    .map(d => d.name)
    .sort();
  const items = entries.map(name => {
    const base = join(outputDir, name);
    const stdout = join(base, 'stdout.log');
    const stderr = join(base, 'stderr.log');
    const code = join(base, 'scene.py');
    const stdoutTxt = existsSync(stdout) ? readFileSync(stdout, 'utf8') : '';
    const stderrTxt = existsSync(stderr) ? readFileSync(stderr, 'utf8') : '';
    const codeTxt = existsSync(code) ? readFileSync(code, 'utf8') : '';
    return `<details><summary>${name}</summary>
<h4>scene.py</h4><pre>${escapeHtml(codeTxt)}</pre>
<h4>stdout</h4><pre>${escapeHtml(stdoutTxt)}</pre>
<h4>stderr</h4><pre>${escapeHtml(stderrTxt)}</pre>
</details>`;
  }).join('\n');
  res.send(`<html><body><h1>Manim AI Pipeline Runs</h1>${items}</body></html>`);
});

app.use('/runtime', express.static(outputDir));


function escapeHtml(s: string) {
  return s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));
}

app.listen(port, () => {
  console.log(`listening on port:     http://localhost:${port}/api`);
});
