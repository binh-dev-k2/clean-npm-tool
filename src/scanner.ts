import { readdir, access } from 'node:fs/promises';
import { join } from 'node:path';
import type { ProjectInfo } from './types.js';

async function exists(p: string): Promise<boolean> {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function buildProjectInfo(dir: string): Promise<ProjectInfo> {
  const [hasNodeModules, hasPnpmLock, hasPackageLock, hasYarnLock] = await Promise.all([
    exists(join(dir, 'node_modules')),
    exists(join(dir, 'pnpm-lock.yaml')),
    exists(join(dir, 'package-lock.json')),
    exists(join(dir, 'yarn.lock')),
  ]);
  return { path: dir, hasNodeModules, hasPnpmLock, hasPackageLock, hasYarnLock };
}

/**
 * Recursively walk `root`, returning every directory that contains a
 * package.json. Never descends into node_modules directories. Nested
 * projects are discovered.
 */
export async function scanProjects(root: string): Promise<ProjectInfo[]> {
  const results: ProjectInfo[] = [];

  async function walk(dir: string): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });

    if (entries.some((e) => e.isFile() && e.name === 'package.json')) {
      results.push(await buildProjectInfo(dir));
    }

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (entry.name === 'node_modules') continue;
      await walk(join(dir, entry.name));
    }
  }

  await walk(root);
  return results;
}
