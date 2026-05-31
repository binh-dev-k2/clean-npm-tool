import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { execa } from 'execa';
import type { ProjectInfo, ProjectResult, ProjectStatus, ScanOptions } from './types.js';

/** Default pnpm install runner. Injected in tests. */
export async function defaultRunInstall(cwd: string): Promise<void> {
  await execa('pnpm', ['install'], { cwd });
}

export interface ProcessHooks {
  /** Runs `pnpm install` in the given directory. Injectable for tests. */
  runInstall?: (cwd: string) => Promise<void>;
  /** Status transition callback for live UI updates. */
  onStatus?: (status: ProjectStatus) => void;
}

async function safeRemove(path: string): Promise<void> {
  await rm(path, { recursive: true, force: true });
}

/**
 * Normalize one project to pnpm: remove node_modules, run pnpm install,
 * then delete leftover lock files. On install failure the project is marked
 * failed and leftover locks are preserved. Respects dry-run.
 */
export async function processProject(
  info: ProjectInfo,
  options: ScanOptions,
  hooks: ProcessHooks = {},
): Promise<ProjectResult> {
  const runInstall = hooks.runInstall ?? defaultRunInstall;
  const onStatus = hooks.onStatus ?? (() => {});

  if (options.dryRun) {
    return { path: info.path, status: 'done' };
  }

  // Remove node_modules
  onStatus('removing');
  try {
    await safeRemove(join(info.path, 'node_modules'));
  } catch (err) {
    return {
      path: info.path,
      status: 'failed',
      error: `Failed to remove node_modules: ${(err as Error).message}`,
    };
  }

  // Install with pnpm
  onStatus('installing');
  try {
    await runInstall(info.path);
  } catch (err) {
    return {
      path: info.path,
      status: 'failed',
      error: (err as Error).message,
    };
  }

  // Delete leftover lock files
  onStatus('cleaning');
  if (options.deleteLeftoverLocks) {
    await safeRemove(join(info.path, 'package-lock.json'));
    await safeRemove(join(info.path, 'yarn.lock'));
  }

  onStatus('done');
  return { path: info.path, status: 'done' };
}
