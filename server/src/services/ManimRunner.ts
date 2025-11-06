import { spawn } from 'child_process';
import { join } from 'path';
import { writeText, ensureDir } from '../utils/fs.js';
import type { RunResult } from '../types.js';

export type ManimOptions = {
  quality: string; // e.g., pql, ql, l, h
  workDir: string;
  timeoutMs: number;
};

export class ManimRunner {
  private cmdParts: string[];
  constructor(private options: ManimOptions) {
    const envCmd = process.env.MANIM_CMD?.trim();
    if (envCmd && envCmd.length > 0) {
      this.cmdParts = envCmd.split(/\s+/);
    } else {
      this.cmdParts = ['manim'];
    }
  }

  async runPython(codePath: string): Promise<RunResult> {
    const { workDir, quality, timeoutMs } = this.options;
    ensureDir(workDir);

    // Run manim with the scene name AI_Scene
    const args = [
      `-${quality}`,
      '--format', 'mp4',
      '--media_dir', join(workDir, 'media'),
      codePath,
      'AI_Scene'
    ];

    const child = spawn(this.cmdParts[0], [...this.cmdParts.slice(1), ...args], { cwd: workDir });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));

    const result = await new Promise<RunResult>((resolve) => {
      let finished = false;
      const killTimer = setTimeout(() => {
        if (!finished) {
          child.kill('SIGKILL');
          finished = true;
          resolve({ success: false, stdout, stderr: stderr + '\nTIMEOUT', exitCode: null });
        }
      }, timeoutMs);

      child.on('error', (err: any) => {
        if (finished) return;
        finished = true;
        clearTimeout(killTimer);
        const msg = `Failed to spawn manim command (${this.cmdParts.join(' ')}).\n${String(err?.message || err)}`;
        resolve({ success: false, stdout, stderr: stderr + '\n' + msg, exitCode: null });
      });

      child.on('close', (code) => {
        if (finished) return;
        finished = true;
        clearTimeout(killTimer);
        const success = code === 0;
        const videoPath = this.findVideoPath(stdout, workDir);
        resolve({ success, stdout, stderr, videoPath, exitCode: code });
      });
    });

    return result;
  }

  writeCode(dir: string, code: string): string {
    const codePath = join(dir, 'scene.py');
    writeText(codePath, code);
    return codePath;
  }

  private findVideoPath(stdout: string, workDir: string): string | undefined {
    // Manim often prints the output file path in stdout. Try to parse it.
    const m = stdout.match(/File ready at (.*?\.mp4)/i) || stdout.match(/Rendered file:\s*(.*?\.mp4)/i);
    if (m) return m[1].trim();
    // Fallback to conventional path: media/videos/scene/AI_Scene.mp4 (varies by version)
    // We won’t glob due to environment constraints; users can locate under media/.
    return undefined;
  }
}
