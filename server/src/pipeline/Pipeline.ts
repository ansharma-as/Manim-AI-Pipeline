import { join } from 'path';
import { ensureDir, iterDir, writeText } from '../utils/fs.js';
import { GeminiService } from '../services/GeminiService.js';
import { ManimRunner } from '../services/ManimRunner.js';
import type { PipelineConfig, IterationArtifacts } from '../types.js';

export class Pipeline {
  constructor(
    private config: PipelineConfig,
    private gemini: GeminiService,
    private runner: ManimRunner,
  ) {}

  async run(prompt: string): Promise<{ success: boolean; artifacts: IterationArtifacts[] }> {
    const artifacts: IterationArtifacts[] = [];
    ensureDir(this.config.outputDir);

    let currentCode = '';
    for (let iter = 1; iter <= this.config.maxIters; iter++) {
      console.log(`\n${'='.repeat(60)}`);
      console.log(`Starting Iteration ${iter}/${this.config.maxIters}`);
      console.log('='.repeat(60));

      const dir = iterDir(this.config.outputDir, iter);
      ensureDir(dir);

      if (iter === 1) {
        const gen = await this.gemini.generateManimCode(prompt);
        currentCode = gen.code;
        writeText(join(dir, 'gemini_raw.txt'), gen.reasoning ?? '');
      } else {
        const prev = artifacts[artifacts.length - 1];
        const stderr = prev ? await (await import('fs')).promises.readFile(prev.stderrPath, 'utf8') : '';
        const fix = await this.gemini.fixManimCode(currentCode, stderr, prompt);
        currentCode = fix.code;
        writeText(join(dir, 'gemini_raw.txt'), fix.reasoning ?? '');
      }

      const codePath = this.runner.writeCode(dir, currentCode);
      const result = await this.runner.runPython(codePath);

      const stdoutPath = join(dir, 'stdout.log');
      const stderrPath = join(dir, 'stderr.log');
      writeText(stdoutPath, result.stdout);
      writeText(stderrPath, result.stderr);

      const art: IterationArtifacts = {
        iter,
        codePath,
        stdoutPath,
        stderrPath,
        videoPath: result.videoPath,
        success: result.success,
      };
      artifacts.push(art);

      if (result.success) {
        console.log(`✓ Iteration ${iter}: SUCCESS`);
        writeText(join(this.config.outputDir, 'SUCCESS.txt'), `Succeeded at iter ${iter}.\nVideo: ${result.videoPath ?? 'Unknown, see media/'}\n`);
        break;
      } else {
        console.log(`✗ Iteration ${iter}: FAILED`);
        if (result.stderr) {
          console.log(`Error in iteration ${iter}:`);
          console.log('─'.repeat(60));
          console.log(result.stderr);
          console.log('─'.repeat(60));
        }
      }
    }

    return { success: artifacts.some(a => a.success), artifacts };
  }
}

