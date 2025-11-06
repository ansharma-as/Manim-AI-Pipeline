export type PipelineConfig = {
  modelName: string;
  maxIters: number;
  outputDir: string;
  manimQuality: 'pql' | 'ql' | 'l' | 'h' | 'pqh' | string;
  timeoutMs: number;
};

export type GenerationResult = {
  code: string;
  reasoning?: string;
};

export type IterationArtifacts = {
  iter: number;
  codePath: string;
  stdoutPath: string;
  stderrPath: string;
  videoPath?: string;
  success: boolean;
};

export type RunResult = {
  success: boolean;
  stdout: string;
  stderr: string;
  videoPath?: string;
  exitCode: number | null;
};

