import { Router } from 'express';
import { join } from 'path';
import { existsSync, readdirSync } from 'fs';
import { GeminiService } from '../services/GeminiService.js';
import { ManimRunner } from '../services/ManimRunner.js';
import { Pipeline } from '../pipeline/Pipeline.js';
import type { PipelineConfig } from '../types.js';

const router = Router();


export interface Job {
  id: string;
  prompt: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  createdAt: Date;
  completedAt?: Date;
  artifacts?: any[];
  error?: string;
  videoPath?: string;
}

export const jobs = new Map<string, Job>();

function generateJobId(): string {
  return `job-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export async function processJob(
  jobId: string,
  prompt: string,
  config: PipelineConfig,
  apiKey: string,
  manimQuality: string,
  outputDir: string,
  timeoutMs: number
) {
  const job = jobs.get(jobId);
  if (!job) return;

  job.status = 'running';

  try {
    const gemini = new GeminiService(apiKey, config.modelName);
    const runner = new ManimRunner({
      quality: manimQuality,
      workDir: join(process.cwd(), outputDir),
      timeoutMs,
    });
    const pipeline = new Pipeline(config, gemini, runner);

    console.log(`[${jobId}] Starting pipeline for prompt: "${prompt}"`);
    const result = await pipeline.run(prompt);

    job.status = result.success ? 'completed' : 'failed';
    job.artifacts = result.artifacts;
    job.completedAt = new Date();

    if (result.success) {
      const successArtifact = result.artifacts.find(a => a.success);
      if (successArtifact?.videoPath) {
        job.videoPath = successArtifact.videoPath;
      } else {
        const mediaDir = join(process.cwd(), outputDir, 'media', 'videos', 'scene');
        if (existsSync(mediaDir)) {
          const findVideo = (dir: string): string | undefined => {
            const files = readdirSync(dir, { withFileTypes: true });
            for (const file of files) {
              const fullPath = join(dir, file.name);
              if (file.isDirectory()) {
                const found = findVideo(fullPath);
                if (found) return found;
              } else if (file.name.endsWith('.mp4') && file.name === 'AI_Scene.mp4') {
                return fullPath;
              }
            }
            return undefined;
          };
          job.videoPath = findVideo(mediaDir);
        }
      }
    } else {
      job.error = 'Pipeline failed after max iterations';
    }

    console.log(`[${jobId}] Pipeline ${job.status}. Video: ${job.videoPath || 'N/A'}`);
  } catch (error: any) {
    job.status = 'failed';
    job.error = error.message;
    job.completedAt = new Date();
    console.error(`[${jobId}] Error:`, error);
  }
}

router.post('/generate', async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({
        error: 'Invalid request',
        message: 'Prompt is required and must be a string',
      });
    }

    const jobId = generateJobId();
    const job: Job = {
      id: jobId,
      prompt,
      status: 'pending',
      createdAt: new Date(),
    };

    jobs.set(jobId, job);

    const { config, apiKey, manimQuality, outputDir, timeoutMs } = req.app.locals;

    processJob(jobId, prompt, config, apiKey, manimQuality, outputDir, timeoutMs).catch(err => {
      console.error(`Error processing job ${jobId}:`, err);
      const job = jobs.get(jobId);
      if (job) {
        job.status = 'failed';
        job.error = err.message;
        job.completedAt = new Date();
      }
    });

    res.status(202).json({
      jobId,
      status: 'pending',
      message: 'Job created successfully',
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
});


router.get('/status/:jobId', (req, res) => {
  const { jobId } = req.params;
  const job = jobs.get(jobId);

  if (!job) {
    return res.status(404).json({
      error: 'Job not found',
      message: `No job found with ID: ${jobId}`,
    });
  }

  res.json({
    jobId: job.id,
    prompt: job.prompt,
    status: job.status,
    createdAt: job.createdAt,
    completedAt: job.completedAt,
    error: job.error,
  });
});

router.get('/result/:jobId', (req, res) => {
  const { jobId } = req.params;
  const job = jobs.get(jobId);

  if (!job) {
    return res.status(404).json({
      error: 'Job not found',
      message: `No job found with ID: ${jobId}`,
    });
  }

  if (job.status === 'pending' || job.status === 'running') {
    return res.status(202).json({
      jobId: job.id,
      status: job.status,
      message: 'Job is still processing',
    });
  }

  if (job.status === 'failed') {
    return res.status(500).json({
      jobId: job.id,
      status: 'failed',
      error: job.error,
      completedAt: job.completedAt,
    });
  }

  res.json({
    jobId: job.id,
    prompt: job.prompt,
    status: job.status,
    videoPath: job.videoPath ? `/api/video/${jobId}` : null,
    artifacts: job.artifacts,
    completedAt: job.completedAt,
  });
});

router.get('/video/:jobId', (req, res) => {
  const { jobId } = req.params;
  const job = jobs.get(jobId);

  if (!job) {
    return res.status(404).json({
      error: 'Job not found',
      message: `No job found with ID: ${jobId}`,
    });
  }

  if (job.status !== 'completed' || !job.videoPath) {
    return res.status(404).json({
      error: 'Video not found',
      message: 'Job has not completed successfully or video is not available',
    });
  }

  if (!existsSync(job.videoPath)) {
    return res.status(404).json({
      error: 'Video file not found',
      message: 'The video file no longer exists',
    });
  }

  res.sendFile(job.videoPath);
});

router.get('/jobs', (req, res) => {
  const { status, limit = '50' } = req.query;
  const limitNum = parseInt(limit as string, 10);

  let filteredJobs = Array.from(jobs.values());

  if (status) {
    filteredJobs = filteredJobs.filter(job => job.status === status);
  }

  filteredJobs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  filteredJobs = filteredJobs.slice(0, limitNum);

  res.json({
    jobs: filteredJobs.map(job => ({
      jobId: job.id,
      prompt: job.prompt,
      status: job.status,
      createdAt: job.createdAt,
      completedAt: job.completedAt,
    })),
    total: filteredJobs.length,
  });
});

router.delete('/job/:jobId', (req, res) => {
  const { jobId } = req.params;
  const job = jobs.get(jobId);

  if (!job) {
    return res.status(404).json({
      error: 'Job not found',
      message: `No job found with ID: ${jobId}`,
    });
  }

  jobs.delete(jobId);

  res.json({
    message: 'Job deleted successfully',
    jobId,
  });
});

export default router;
