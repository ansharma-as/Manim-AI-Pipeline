import 'dotenv/config';
import { join } from 'path';
import { GeminiService } from './services/GeminiService.js';
import { ManimRunner } from './services/ManimRunner.js';
import { Pipeline } from './pipeline/Pipeline.js';
import type { PipelineConfig } from './types.js';

function getEnv(name: string, def?: string): string {
  const v = process.env[name] ?? def;
  if (v === undefined) throw new Error(`Missing env ${name}`);
  return v;
}

async function main() {
  const prompt = process.argv.slice(2).join(' ').trim();
  if (!prompt) {
    console.error('Usage: npm start -- "A circle that morphs into a square"');
    process.exit(1);
  }

  const apiKey = getEnv('GEMINI_API_KEY');
  const modelName = getEnv('MODEL_NAME', 'gemini-1.5-pro');
  const outputDir = getEnv('OUTPUT_DIR', 'runtime');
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

  const gemini = new GeminiService(apiKey, config.modelName);
  const runner = new ManimRunner({ quality: manimQuality, workDir: join(process.cwd(), outputDir), timeoutMs: config.timeoutMs });
  const pipeline = new Pipeline(config, gemini, runner);

  console.log('Running pipeline...');
  const res = await pipeline.run(prompt);
  console.log(res.success ? 'Pipeline succeeded.' : 'Pipeline failed after max iterations.');
  if (!res.success) process.exit(2);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
