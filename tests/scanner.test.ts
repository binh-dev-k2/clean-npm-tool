import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scanProjects } from '../src/scanner.js';

let root: string;

async function makeProject(
  dir: string,
  files: { nm?: boolean; pnpm?: boolean; pkgLock?: boolean; yarn?: boolean },
) {
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'package.json'), '{}');
  if (files.nm) await mkdir(join(dir, 'node_modules'), { recursive: true });
  if (files.pnpm) await writeFile(join(dir, 'pnpm-lock.yaml'), '');
  if (files.pkgLock) await writeFile(join(dir, 'package-lock.json'), '{}');
  if (files.yarn) await writeFile(join(dir, 'yarn.lock'), '');
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'scan-'));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('scanProjects', () => {
  it('detects a project and its file inventory', async () => {
    await makeProject(join(root, 'app'), { nm: true, pkgLock: true });
    const projects = await scanProjects(root);
    expect(projects).toHaveLength(1);
    expect(projects[0].hasNodeModules).toBe(true);
    expect(projects[0].hasPackageLock).toBe(true);
    expect(projects[0].hasPnpmLock).toBe(false);
  });

  it('discovers nested projects', async () => {
    await makeProject(join(root, 'app'), { nm: true });
    await makeProject(join(root, 'app', 'packages', 'lib'), { nm: true, pnpm: true });
    const projects = await scanProjects(root);
    const paths = projects.map((p) => p.path).sort();
    expect(paths).toHaveLength(2);
  });

  it('never descends into node_modules', async () => {
    await makeProject(join(root, 'app'), { nm: true });
    // a fake nested package.json inside node_modules must be ignored
    const dep = join(root, 'app', 'node_modules', 'some-dep');
    await mkdir(dep, { recursive: true });
    await writeFile(join(dep, 'package.json'), '{}');
    const projects = await scanProjects(root);
    expect(projects).toHaveLength(1);
    expect(projects[0].path).toBe(join(root, 'app'));
  });

  it('returns empty when no package.json exists', async () => {
    await mkdir(join(root, 'plain'), { recursive: true });
    const projects = await scanProjects(root);
    expect(projects).toEqual([]);
  });
});
