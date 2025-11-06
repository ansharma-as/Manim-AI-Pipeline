import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'fs';
import { join } from 'path';

export function ensureDir(path: string) {
  if (!existsSync(path)) mkdirSync(path, { recursive: true });
}

export function writeText(path: string, content: string) {
  ensureDir(join(path, '..'));
  writeFileSync(path, content, 'utf8');
}

export function readText(path: string): string {
  return readFileSync(path, 'utf8');
}

export function iterDir(base: string, iter: number) {
  return join(base, `iter-${String(iter).padStart(2, '0')}`);
}

