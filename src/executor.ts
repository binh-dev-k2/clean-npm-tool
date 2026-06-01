import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { execa } from 'execa';
import type { ProjectInfo, ProjectResult, ProjectStatus, ScanOptions } from './types.js';
import { summarizeError } from './errors.js';

/**
 * Default pnpm install runner. Streams combined stdout/stderr line-by-line
 * through `onLog` so the UI can show live progress. Injected in tests.
 */
export async function defaultRunInstall(
  cwd: string,
  onLog?: (line: string) => void,
): Promise<void> {
  const subprocess = execa('pnpm', ['install'], {
    cwd,
    all: true,
    env: { ...process.env, FORCE_COLOR: '0' },
  });

  if (onLog && subprocess.all) {
    let buffer = '';
    subprocess.all.on('data', (chunk: Buffer) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed) onLog(trimmed);
      }
    });
  }

  await subprocess;
}

export interface ProcessHooks {
  /**
   * Runs `pnpm install` in the given directory. Receives an optional log
   * callback for streaming output. Injectable for tests.
   */
  runInstall?: (cwd: string, onLog?: (line: string) => void) => Promise<void>;
  /** Status transition callback for live UI updates. */
  onStatus?: (status: ProjectStatus) => void;
  /** Live log line callback (commands run + streamed install output). */
  onLog?: (line: string) => void;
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
  const onLog = hooks.onLog ?? (() => {});

  if (options.dryRun) {
    onLog('(dry-run) would remove node_modules, run pnpm install, clean locks');
    return { path: info.path, status: 'done' };
  }

  // Remove node_modules
  onStatus('removing');
  onLog('$ rm -rf node_modules');
  try {
    await safeRemove(join(info.path, 'node_modules'));
  } catch (err) {
    return {
      path: info.path,
      status: 'failed',
      error: `Failed to remove node_modules: ${summarizeError(err)}`,
    };
  }

  // Install with pnpm
  onStatus('installing');
  onLog('$ pnpm install');
  try {
    await runInstall(info.path, onLog);
  } catch (err) {
    return {
      path: info.path,
      status: 'failed',
      error: summarizeError(err),
    };
  }

  // Delete leftover lock files
  onStatus('cleaning');
  if (options.deleteLeftoverLocks) {
    onLog('$ rm package-lock.json yarn.lock');
    await safeRemove(join(info.path, 'package-lock.json'));
    await safeRemove(join(info.path, 'yarn.lock'));
  }

  onStatus('done');
  return { path: info.path, status: 'done' };
}
