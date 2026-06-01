import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdtemp, rm, mkdir, writeFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { processProject } from '../src/executor.js';
import { DEFAULT_OPTIONS, type ProjectInfo } from '../src/types.js';

let dir: string;

function exists(p: string): Promise<boolean> {
  return access(p).then(() => true, () => false);
}

function info(overrides: Partial<ProjectInfo> = {}): ProjectInfo {
  return {
    path: dir,
    hasNodeModules: true,
    hasPnpmLock: false,
    hasPackageLock: true,
    hasYarnLock: false,
    ...overrides,
  };
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'exec-'));
  await writeFile(join(dir, 'package.json'), '{}');
  await mkdir(join(dir, 'node_modules'), { recursive: true });
  await writeFile(join(dir, 'node_modules', 'marker'), 'x');
  await writeFile(join(dir, 'package-lock.json'), '{}');
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('processProject', () => {
  it('dry-run performs no deletes or installs and returns done', async () => {
    const runInstall = vi.fn();
    const result = await processProject(info(), { ...DEFAULT_OPTIONS, dryRun: true }, { runInstall });
    expect(result.status).toBe('done');
    expect(runInstall).not.toHaveBeenCalled();
    expect(await exists(join(dir, 'node_modules'))).toBe(true);
    expect(await exists(join(dir, 'package-lock.json'))).toBe(true);
  });

  it('removes node_modules, installs, and deletes leftover locks', async () => {
    const runInstall = vi.fn().mockResolvedValue(undefined);
    const result = await processProject(info(), DEFAULT_OPTIONS, { runInstall });
    expect(result.status).toBe('done');
    expect(runInstall).toHaveBeenCalledWith(dir, expect.any(Function));
    expect(await exists(join(dir, 'node_modules'))).toBe(false);
    expect(await exists(join(dir, 'package-lock.json'))).toBe(false);
  });

  it('emits command and streams install output through onLog', async () => {
    const logs: string[] = [];
    const runInstall = vi.fn(async (_cwd: string, onLog?: (l: string) => void) => {
      onLog?.('Progress: resolved 1, reused 0');
      onLog?.('Done in 2s');
    });
    await processProject(info(), DEFAULT_OPTIONS, {
      runInstall,
      onLog: (l) => logs.push(l),
    });
    expect(logs).toContain('$ pnpm install');
    expect(logs).toContain('Progress: resolved 1, reused 0');
    expect(logs).toContain('Done in 2s');
  });

  it('keeps leftover locks when deleteLeftoverLocks is off', async () => {
    const runInstall = vi.fn().mockResolvedValue(undefined);
    const result = await processProject(info(), { ...DEFAULT_OPTIONS, deleteLeftoverLocks: false }, { runInstall });
    expect(result.status).toBe('done');
    expect(await exists(join(dir, 'package-lock.json'))).toBe(true);
  });

  it('marks failed and keeps locks when install fails', async () => {
    const runInstall = vi.fn().mockRejectedValue(new Error('install boom'));
    const result = await processProject(info(), DEFAULT_OPTIONS, { runInstall });
    expect(result.status).toBe('failed');
    expect(result.error).toContain('install boom');
    // node_modules was removed before the failed install
    expect(await exists(join(dir, 'node_modules'))).toBe(false);
    // leftover lock is kept on failure
    expect(await exists(join(dir, 'package-lock.json'))).toBe(true);
  });

  it('reports status transitions through onStatus', async () => {
    const runInstall = vi.fn().mockResolvedValue(undefined);
    const seen: string[] = [];
    await processProject(info(), DEFAULT_OPTIONS, {
      runInstall,
      onStatus: (s) => seen.push(s),
    });
    expect(seen).toEqual(['removing', 'installing', 'cleaning', 'done']);
  });
});
