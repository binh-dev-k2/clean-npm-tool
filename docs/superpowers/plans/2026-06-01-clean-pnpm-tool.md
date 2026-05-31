# Clean-pnpm Tool Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a cross-platform interactive CLI that scans a root folder for Node projects not cleanly on pnpm, and normalizes them by removing `node_modules`, reinstalling with pnpm, and deleting leftover lock files.

**Architecture:** Pure-logic core (`analyzer`) decides what to process; `scanner` walks the tree; `executor` performs side effects with dry-run support; Ink `ui` renders options/scan/confirm/progress/summary; `cli` wires them together. Logic modules are unit/property tested in isolation.

**Tech Stack:** Node.js (ESM), TypeScript, Ink (React for terminal), Vitest, fast-check, execa, fs-extra.

---

## File Structure

- `package.json` — project manifest, scripts, deps, `bin` entry.
- `tsconfig.json` — TypeScript config (ESM, JSX react-jsx for Ink).
- `vitest.config.ts` — test runner config.
- `.gitignore` — ignore `node_modules`, `dist`.
- `src/types.ts` — shared types: `ScanOptions`, `ProjectInfo`, `Analysis`, `ProjectStatus`, `ProjectResult`.
- `src/analyzer.ts` — pure decision logic: `analyzeProject(info, options) -> Analysis`.
- `src/scanner.ts` — recursive directory walk: `scanProjects(root) -> ProjectInfo[]`.
- `src/executor.ts` — per-project side effects: `processProject(project, options, hooks) -> ProjectResult`.
- `src/pnpm.ts` — environment checks: `isPnpmAvailable()`.
- `src/ui/OptionsScreen.tsx` — checkbox option selection.
- `src/ui/ScanTable.tsx` — render scan results table.
- `src/ui/ConfirmPrompt.tsx` — yes/no confirmation gate.
- `src/ui/ProgressView.tsx` — live per-project progress.
- `src/ui/SummaryView.tsx` — final done/failed/skipped summary.
- `src/ui/App.tsx` — top-level Ink component orchestrating screens.
- `src/cli.ts` — entry point: parse args, validate root, check pnpm, render `App`.
- `tests/analyzer.test.ts` — unit + property tests for analyzer.
- `tests/scanner.test.ts` — fixture-based scanner tests.
- `tests/executor.test.ts` — dry-run + mocked pnpm tests.

---

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `.gitignore`

- [ ] **Step 1: Create `.gitignore`**

```
node_modules/
dist/
*.log
```

- [ ] **Step 2: Create `package.json`**

```json
{
  "name": "clean-pnpm-tool",
  "version": "0.1.0",
  "description": "Scan a root folder and normalize Node projects to pnpm.",
  "type": "module",
  "bin": {
    "clean-pnpm": "dist/cli.js"
  },
  "scripts": {
    "build": "tsc",
    "start": "node dist/cli.js",
    "dev": "tsx src/cli.ts",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "engines": {
    "node": ">=18"
  },
  "dependencies": {
    "execa": "^9.5.1",
    "fs-extra": "^11.2.0",
    "ink": "^5.0.1",
    "react": "^18.3.1"
  },
  "devDependencies": {
    "@types/fs-extra": "^11.0.4",
    "@types/node": "^22.9.0",
    "@types/react": "^18.3.12",
    "fast-check": "^3.23.1",
    "tsx": "^4.19.2",
    "typescript": "^5.6.3",
    "vitest": "^2.1.5"
  }
}
```

- [ ] **Step 3: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": false,
    "resolveJsonModule": true
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

- [ ] **Step 4: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
```

- [ ] **Step 5: Install dependencies**

Run: `pnpm install`
Expected: dependencies install, `node_modules` and `pnpm-lock.yaml` created.

- [ ] **Step 6: Commit**

```bash
git add package.json tsconfig.json vitest.config.ts .gitignore pnpm-lock.yaml
git commit -m "chore: scaffold clean-pnpm tool project"
```

---

## Task 2: Shared Types

**Files:**
- Create: `src/types.ts`

- [ ] **Step 1: Create `src/types.ts`**

```ts
/** Options toggled by the user before a run. */
export interface ScanOptions {
  /** Process projects that have node_modules but no pnpm-lock.yaml. */
  processMissingPnpmLock: boolean;
  /** Process projects that have package-lock.json. */
  processPackageLock: boolean;
  /** Process projects that have yarn.lock. */
  processYarnLock: boolean;
  /** Delete leftover lock files after install. */
  deleteLeftoverLocks: boolean;
  /** List actions only; perform no deletes or installs. */
  dryRun: boolean;
}

/** Raw file inventory for a single project discovered by the scanner. */
export interface ProjectInfo {
  /** Absolute path to the project directory. */
  path: string;
  hasNodeModules: boolean;
  hasPnpmLock: boolean;
  hasPackageLock: boolean;
  hasYarnLock: boolean;
}

/** Decision produced by the analyzer for one project. */
export interface Analysis {
  shouldProcess: boolean;
  /** Human-readable reasons the project was selected. Empty when skipped. */
  reasons: string[];
}

export type ProjectStatus =
  | 'pending'
  | 'removing'
  | 'installing'
  | 'cleaning'
  | 'done'
  | 'failed'
  | 'skipped';

/** Outcome of processing one project. */
export interface ProjectResult {
  path: string;
  status: ProjectStatus;
  /** Error message when status is 'failed'. */
  error?: string;
}

export const DEFAULT_OPTIONS: ScanOptions = {
  processMissingPnpmLock: true,
  processPackageLock: true,
  processYarnLock: false,
  deleteLeftoverLocks: true,
  dryRun: false,
};
```

- [ ] **Step 2: Commit**

```bash
git add src/types.ts
git commit -m "feat: add shared types"
```

---

## Task 3: Analyzer (pure decision logic)

**Files:**
- Create: `src/analyzer.ts`
- Test: `tests/analyzer.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { analyzeProject } from '../src/analyzer.js';
import { DEFAULT_OPTIONS, type ProjectInfo, type ScanOptions } from '../src/types.js';

function project(overrides: Partial<ProjectInfo> = {}): ProjectInfo {
  return {
    path: '/tmp/p',
    hasNodeModules: true,
    hasPnpmLock: false,
    hasPackageLock: false,
    hasYarnLock: false,
    ...overrides,
  };
}

describe('analyzeProject', () => {
  it('skips a project without node_modules even if locks are missing', () => {
    const result = analyzeProject(project({ hasNodeModules: false }), DEFAULT_OPTIONS);
    expect(result.shouldProcess).toBe(false);
  });

  it('processes a project with node_modules but no pnpm-lock', () => {
    const result = analyzeProject(project({ hasPnpmLock: false }), DEFAULT_OPTIONS);
    expect(result.shouldProcess).toBe(true);
    expect(result.reasons).toContain('Missing pnpm-lock.yaml');
  });

  it('processes a project with package-lock even if pnpm-lock exists', () => {
    const result = analyzeProject(
      project({ hasPnpmLock: true, hasPackageLock: true }),
      DEFAULT_OPTIONS,
    );
    expect(result.shouldProcess).toBe(true);
    expect(result.reasons).toContain('Has package-lock.json');
  });

  it('skips a clean pnpm project (node_modules + pnpm-lock, no leftover locks)', () => {
    const result = analyzeProject(
      project({ hasPnpmLock: true }),
      DEFAULT_OPTIONS,
    );
    expect(result.shouldProcess).toBe(false);
    expect(result.reasons).toEqual([]);
  });

  it('ignores yarn.lock when the yarn option is disabled', () => {
    const result = analyzeProject(
      project({ hasPnpmLock: true, hasYarnLock: true }),
      { ...DEFAULT_OPTIONS, processYarnLock: false },
    );
    expect(result.shouldProcess).toBe(false);
  });

  it('processes yarn.lock when the yarn option is enabled', () => {
    const result = analyzeProject(
      project({ hasPnpmLock: true, hasYarnLock: true }),
      { ...DEFAULT_OPTIONS, processYarnLock: true },
    );
    expect(result.shouldProcess).toBe(true);
    expect(result.reasons).toContain('Has yarn.lock');
  });

  // Property: a clean pnpm project is NEVER processed regardless of toggles.
  it('property: clean pnpm project is never processed', () => {
    fc.assert(
      fc.property(
        fc.boolean(), fc.boolean(), fc.boolean(), fc.boolean(), fc.boolean(),
        (a, b, c, d, e) => {
          const options: ScanOptions = {
            processMissingPnpmLock: a,
            processPackageLock: b,
            processYarnLock: c,
            deleteLeftoverLocks: d,
            dryRun: e,
          };
          const info = project({
            hasNodeModules: true,
            hasPnpmLock: true,
            hasPackageLock: false,
            hasYarnLock: false,
          });
          return analyzeProject(info, options).shouldProcess === false;
        },
      ),
    );
  });

  // Property: a project without node_modules is NEVER processed.
  it('property: no node_modules means never processed', () => {
    fc.assert(
      fc.property(
        fc.boolean(), fc.boolean(), fc.boolean(), fc.boolean(), fc.boolean(),
        fc.boolean(), fc.boolean(), fc.boolean(),
        (pml, ppl, pyl, del, dry, hpnpm, hpkg, hyarn) => {
          const options: ScanOptions = {
            processMissingPnpmLock: pml,
            processPackageLock: ppl,
            processYarnLock: pyl,
            deleteLeftoverLocks: del,
            dryRun: dry,
          };
          const info = project({
            hasNodeModules: false,
            hasPnpmLock: hpnpm,
            hasPackageLock: hpkg,
            hasYarnLock: hyarn,
          });
          return analyzeProject(info, options).shouldProcess === false;
        },
      ),
    );
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run tests/analyzer.test.ts`
Expected: FAIL — `analyzeProject` is not defined / module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
import type { Analysis, ProjectInfo, ScanOptions } from './types.js';

/**
 * Decide whether a project should be normalized to pnpm and why.
 * Pure function: no I/O. A project is processed only when it has
 * node_modules AND matches at least one enabled reason.
 */
export function analyzeProject(info: ProjectInfo, options: ScanOptions): Analysis {
  const reasons: string[] = [];

  if (!info.hasNodeModules) {
    return { shouldProcess: false, reasons: [] };
  }

  if (options.processMissingPnpmLock && !info.hasPnpmLock) {
    reasons.push('Missing pnpm-lock.yaml');
  }
  if (options.processPackageLock && info.hasPackageLock) {
    reasons.push('Has package-lock.json');
  }
  if (options.processYarnLock && info.hasYarnLock) {
    reasons.push('Has yarn.lock');
  }

  return { shouldProcess: reasons.length > 0, reasons };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm vitest run tests/analyzer.test.ts`
Expected: PASS — all unit and property tests green.

- [ ] **Step 5: Commit**

```bash
git add src/analyzer.ts tests/analyzer.test.ts
git commit -m "feat: add analyzer with property tests"
```

---

## Task 4: Scanner (directory walk)

**Files:**
- Create: `src/scanner.ts`
- Test: `tests/scanner.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run tests/scanner.test.ts`
Expected: FAIL — `scanProjects` is not defined.

- [ ] **Step 3: Write minimal implementation**

```ts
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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm vitest run tests/scanner.test.ts`
Expected: PASS — all four tests green.

- [ ] **Step 5: Commit**

```bash
git add src/scanner.ts tests/scanner.test.ts
git commit -m "feat: add recursive project scanner"
```

---

## Task 5: Executor (per-project side effects)

**Files:**
- Create: `src/executor.ts`
- Test: `tests/executor.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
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
    expect(runInstall).toHaveBeenCalledWith(dir);
    expect(await exists(join(dir, 'node_modules'))).toBe(false);
    expect(await exists(join(dir, 'package-lock.json'))).toBe(false);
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm vitest run tests/executor.test.ts`
Expected: FAIL — `processProject` is not defined.

- [ ] **Step 3: Write minimal implementation**

```ts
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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm vitest run tests/executor.test.ts`
Expected: PASS — all five tests green.

- [ ] **Step 5: Commit**

```bash
git add src/executor.ts tests/executor.test.ts
git commit -m "feat: add executor with dry-run and failure handling"
```

---

## Task 6: pnpm Availability Check

**Files:**
- Create: `src/pnpm.ts`
- Test: `tests/pnpm.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect, vi } from 'vitest';

vi.mock('execa', () => ({
  execa: vi.fn(),
}));

import { execa } from 'execa';
import { isPnpmAvailable } from '../src/pnpm.js';

describe('isPnpmAvailable', () => {
  it('returns true when pnpm --version succeeds', async () => {
    (execa as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ stdout: '9.0.0' });
    expect(await isPnpmAvailable()).toBe(true);
  });

  it('returns false when pnpm is not found', async () => {
    (execa as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('ENOENT'));
    expect(await isPnpmAvailable()).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm vitest run tests/pnpm.test.ts`
Expected: FAIL — `isPnpmAvailable` is not defined.

- [ ] **Step 3: Write minimal implementation**

```ts
import { execa } from 'execa';

/** Returns true when `pnpm --version` runs successfully. */
export async function isPnpmAvailable(): Promise<boolean> {
  try {
    await execa('pnpm', ['--version']);
    return true;
  } catch {
    return false;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm vitest run tests/pnpm.test.ts`
Expected: PASS — both tests green.

- [ ] **Step 5: Commit**

```bash
git add src/pnpm.ts tests/pnpm.test.ts
git commit -m "feat: add pnpm availability check"
```

---

## Task 7: UI — OptionsScreen

**Files:**
- Create: `src/ui/OptionsScreen.tsx`

- [ ] **Step 1: Create `src/ui/OptionsScreen.tsx`**

```tsx
import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import type { ScanOptions } from '../types.js';

interface OptionItem {
  key: keyof ScanOptions;
  label: string;
}

const ITEMS: OptionItem[] = [
  { key: 'processMissingPnpmLock', label: 'Process projects missing pnpm-lock.yaml' },
  { key: 'processPackageLock', label: 'Process projects with package-lock.json' },
  { key: 'processYarnLock', label: 'Process projects with yarn.lock' },
  { key: 'deleteLeftoverLocks', label: 'Delete leftover lock files after install' },
  { key: 'dryRun', label: 'Dry-run (list only, no changes)' },
];

interface Props {
  initial: ScanOptions;
  onConfirm: (options: ScanOptions) => void;
}

export function OptionsScreen({ initial, onConfirm }: Props): React.ReactElement {
  const [options, setOptions] = useState<ScanOptions>(initial);
  const [cursor, setCursor] = useState(0);

  useInput((input, key) => {
    if (key.upArrow) setCursor((c) => (c - 1 + ITEMS.length) % ITEMS.length);
    else if (key.downArrow) setCursor((c) => (c + 1) % ITEMS.length);
    else if (input === ' ') {
      const item = ITEMS[cursor];
      setOptions((o) => ({ ...o, [item.key]: !o[item.key] }));
    } else if (key.return) {
      onConfirm(options);
    }
  });

  return (
    <Box flexDirection="column">
      <Text bold>Select scan options (Space to toggle, Enter to scan):</Text>
      {ITEMS.map((item, i) => (
        <Text key={item.key} color={i === cursor ? 'cyan' : undefined}>
          {i === cursor ? '> ' : '  '}
          [{options[item.key] ? 'x' : ' '}] {item.label}
        </Text>
      ))}
    </Box>
  );
}
```

- [ ] **Step 2: Type-check**

Run: `pnpm build`
Expected: PASS — compiles with no type errors.

- [ ] **Step 3: Commit**

```bash
git add src/ui/OptionsScreen.tsx
git commit -m "feat: add options selection screen"
```

---

## Task 8: UI — ScanTable, ConfirmPrompt

**Files:**
- Create: `src/ui/ScanTable.tsx`
- Create: `src/ui/ConfirmPrompt.tsx`

- [ ] **Step 1: Create `src/ui/ScanTable.tsx`**

```tsx
import React from 'react';
import { Box, Text } from 'ink';
import type { Analysis, ProjectInfo } from '../types.js';

export interface ScanRow {
  info: ProjectInfo;
  analysis: Analysis;
}

interface Props {
  rows: ScanRow[];
  root: string;
}

function rel(root: string, p: string): string {
  return p.startsWith(root) ? '.' + p.slice(root.length) : p;
}

export function ScanTable({ rows, root }: Props): React.ReactElement {
  const toProcess = rows.filter((r) => r.analysis.shouldProcess);
  const skipped = rows.filter((r) => !r.analysis.shouldProcess);

  return (
    <Box flexDirection="column">
      <Text bold>Scan results — {toProcess.length} to process, {skipped.length} skipped</Text>
      {toProcess.map((r) => (
        <Text key={r.info.path} color="yellow">
          • {rel(root, r.info.path)} — {r.analysis.reasons.join(', ')}
        </Text>
      ))}
      {toProcess.length === 0 && <Text dimColor>No projects need processing.</Text>}
    </Box>
  );
}
```

- [ ] **Step 2: Create `src/ui/ConfirmPrompt.tsx`**

```tsx
import React from 'react';
import { Box, Text, useInput } from 'ink';

interface Props {
  message: string;
  onAnswer: (yes: boolean) => void;
}

export function ConfirmPrompt({ message, onAnswer }: Props): React.ReactElement {
  useInput((input, key) => {
    if (input.toLowerCase() === 'y') onAnswer(true);
    else if (input.toLowerCase() === 'n' || key.escape) onAnswer(false);
  });

  return (
    <Box>
      <Text>
        {message} <Text color="cyan">(y/n)</Text>
      </Text>
    </Box>
  );
}
```

- [ ] **Step 3: Type-check**

Run: `pnpm build`
Expected: PASS — compiles with no type errors.

- [ ] **Step 4: Commit**

```bash
git add src/ui/ScanTable.tsx src/ui/ConfirmPrompt.tsx
git commit -m "feat: add scan table and confirm prompt"
```

---

## Task 9: UI — ProgressView, SummaryView

**Files:**
- Create: `src/ui/ProgressView.tsx`
- Create: `src/ui/SummaryView.tsx`

- [ ] **Step 1: Create `src/ui/ProgressView.tsx`**

```tsx
import React from 'react';
import { Box, Text } from 'ink';
import type { ProjectResult, ProjectStatus } from '../types.js';

const ICONS: Record<ProjectStatus, string> = {
  pending: '·',
  removing: '⟳',
  installing: '⬇',
  cleaning: '✂',
  done: '✓',
  failed: '✗',
  skipped: '–',
};

const COLORS: Partial<Record<ProjectStatus, string>> = {
  done: 'green',
  failed: 'red',
  installing: 'cyan',
  removing: 'yellow',
  cleaning: 'yellow',
};

interface Props {
  results: ProjectResult[];
  root: string;
  current: number;
  total: number;
}

function rel(root: string, p: string): string {
  return p.startsWith(root) ? '.' + p.slice(root.length) : p;
}

export function ProgressView({ results, root, current, total }: Props): React.ReactElement {
  return (
    <Box flexDirection="column">
      <Text bold>Processing {current}/{total}</Text>
      {results.map((r) => (
        <Text key={r.path} color={COLORS[r.status]}>
          {ICONS[r.status]} {rel(root, r.path)} {r.error ? `— ${r.error}` : ''}
        </Text>
      ))}
    </Box>
  );
}
```

- [ ] **Step 2: Create `src/ui/SummaryView.tsx`**

```tsx
import React from 'react';
import { Box, Text } from 'ink';
import type { ProjectResult } from '../types.js';

interface Props {
  results: ProjectResult[];
  root: string;
}

function rel(root: string, p: string): string {
  return p.startsWith(root) ? '.' + p.slice(root.length) : p;
}

export function SummaryView({ results, root }: Props): React.ReactElement {
  const done = results.filter((r) => r.status === 'done').length;
  const failed = results.filter((r) => r.status === 'failed');
  const skipped = results.filter((r) => r.status === 'skipped').length;

  return (
    <Box flexDirection="column">
      <Text bold>Summary</Text>
      <Text color="green">Done: {done}</Text>
      <Text color="red">Failed: {failed.length}</Text>
      <Text dimColor>Skipped: {skipped}</Text>
      {failed.length > 0 && (
        <Box flexDirection="column" marginTop={1}>
          <Text bold color="red">Failed projects (node_modules removed — fix manually):</Text>
          {failed.map((r) => (
            <Text key={r.path} color="red">
              ✗ {rel(root, r.path)} — {r.error}
            </Text>
          ))}
        </Box>
      )}
    </Box>
  );
}
```

- [ ] **Step 3: Type-check**

Run: `pnpm build`
Expected: PASS — compiles with no type errors.

- [ ] **Step 4: Commit**

```bash
git add src/ui/ProgressView.tsx src/ui/SummaryView.tsx
git commit -m "feat: add progress and summary views"
```

---

## Task 10: UI — App orchestrator

**Files:**
- Create: `src/ui/App.tsx`

- [ ] **Step 1: Create `src/ui/App.tsx`**

```tsx
import React, { useState, useEffect } from 'react';
import { Box, Text, useApp } from 'ink';
import { scanProjects } from '../scanner.js';
import { analyzeProject } from '../analyzer.js';
import { processProject } from '../executor.js';
import { OptionsScreen } from './OptionsScreen.js';
import { ScanTable, type ScanRow } from './ScanTable.js';
import { ConfirmPrompt } from './ConfirmPrompt.js';
import { ProgressView } from './ProgressView.js';
import { SummaryView } from './SummaryView.js';
import { DEFAULT_OPTIONS, type ProjectResult, type ProjectStatus, type ScanOptions } from '../types.js';

type Phase = 'options' | 'scanning' | 'scanned' | 'confirm' | 'running' | 'summary';

interface Props {
  root: string;
}

export function App({ root }: Props): React.ReactElement {
  const { exit } = useApp();
  const [phase, setPhase] = useState<Phase>('options');
  const [options, setOptions] = useState<ScanOptions>(DEFAULT_OPTIONS);
  const [rows, setRows] = useState<ScanRow[]>([]);
  const [results, setResults] = useState<ProjectResult[]>([]);
  const [current, setCurrent] = useState(0);

  // Scan phase
  useEffect(() => {
    if (phase !== 'scanning') return;
    void (async () => {
      const infos = await scanProjects(root);
      const next = infos.map((info) => ({ info, analysis: analyzeProject(info, options) }));
      setRows(next);
      setPhase('scanned');
    })();
  }, [phase, root, options]);

  // After scan: go to confirm or finish if nothing to do
  useEffect(() => {
    if (phase !== 'scanned') return;
    const toProcess = rows.filter((r) => r.analysis.shouldProcess);
    if (toProcess.length === 0) {
      setPhase('summary');
    } else {
      setPhase('confirm');
    }
  }, [phase, rows]);

  // Running phase — sequential processing
  useEffect(() => {
    if (phase !== 'running') return;
    void (async () => {
      const targets = rows.filter((r) => r.analysis.shouldProcess);
      const acc: ProjectResult[] = targets.map((t) => ({ path: t.info.path, status: 'pending' as ProjectStatus }));
      setResults([...acc]);
      for (let i = 0; i < targets.length; i++) {
        setCurrent(i + 1);
        const result = await processProject(targets[i].info, options, {
          onStatus: (status) => {
            acc[i] = { ...acc[i], status };
            setResults([...acc]);
          },
        });
        acc[i] = result;
        setResults([...acc]);
      }
      setPhase('summary');
    })();
  }, [phase, rows, options]);

  // Exit shortly after summary renders
  useEffect(() => {
    if (phase !== 'summary') return;
    const t = setTimeout(() => exit(), 100);
    return () => clearTimeout(t);
  }, [phase, exit]);

  if (phase === 'options') {
    return (
      <OptionsScreen
        initial={options}
        onConfirm={(o) => {
          setOptions(o);
          setPhase('scanning');
        }}
      />
    );
  }
  if (phase === 'scanning') return <Text>Scanning {root} ...</Text>;
  if (phase === 'confirm') {
    return (
      <Box flexDirection="column">
        <ScanTable rows={rows} root={root} />
        <Box marginTop={1}>
          <ConfirmPrompt
            message="Proceed with these changes?"
            onAnswer={(yes) => setPhase(yes ? 'running' : 'summary')}
          />
        </Box>
      </Box>
    );
  }
  if (phase === 'running') {
    return <ProgressView results={results} root={root} current={current} total={results.length} />;
  }
  // summary
  return <SummaryView results={results} root={root} />;
}
```

- [ ] **Step 2: Type-check**

Run: `pnpm build`
Expected: PASS — compiles with no type errors.

- [ ] **Step 3: Commit**

```bash
git add src/ui/App.tsx
git commit -m "feat: add App orchestrator wiring all phases"
```

---

## Task 11: CLI entry point

**Files:**
- Create: `src/cli.ts`

- [ ] **Step 1: Create `src/cli.ts`**

```ts
#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { App } from './ui/App.js';
import { isPnpmAvailable } from './pnpm.js';

async function main(): Promise<void> {
  const arg = process.argv[2];
  const root = resolve(arg ?? process.cwd());

  // Validate root
  try {
    const s = await stat(root);
    if (!s.isDirectory()) {
      console.error(`Error: not a directory: ${root}`);
      process.exit(1);
    }
  } catch {
    console.error(`Error: path does not exist: ${root}`);
    process.exit(1);
  }

  // Check pnpm
  if (!(await isPnpmAvailable())) {
    console.error('Error: pnpm is not installed or not on PATH. Install pnpm and retry.');
    process.exit(1);
  }

  const { waitUntilExit } = render(React.createElement(App, { root }));
  await waitUntilExit();
}

void main();
```

- [ ] **Step 2: Build and run against a temp fixture**

Run: `pnpm build`
Expected: PASS — `dist/cli.js` produced, no type errors.

- [ ] **Step 3: Smoke test the CLI on an empty temp dir**

Run (PowerShell): `node dist/cli.js .`
Expected: launches the options screen; toggling and Enter triggers a scan; on a folder with no matching projects it reaches the summary and exits cleanly. (Press Ctrl+C if needed.)

- [ ] **Step 4: Commit**

```bash
git add src/cli.ts
git commit -m "feat: add CLI entry point with root and pnpm validation"
```

---

## Task 12: Full verification & docs

**Files:**
- Create: `README.md`

- [ ] **Step 1: Run the full test suite**

Run: `pnpm test`
Expected: PASS — all analyzer, scanner, executor, pnpm tests green.

- [ ] **Step 2: Run the build**

Run: `pnpm build`
Expected: PASS — no type errors.

- [ ] **Step 3: Create `README.md`**

```markdown
# clean-pnpm

A cross-platform interactive CLI that scans a root folder for Node projects not
cleanly on pnpm and normalizes them: removes `node_modules`, reinstalls with
pnpm, and deletes leftover lock files.

## Requirements

- Node.js >= 18
- pnpm installed and on PATH

## Install

```bash
pnpm install
pnpm build
```

## Usage

```bash
node dist/cli.js <root-folder>
# or, after linking the bin:
clean-pnpm <root-folder>
```

If no folder is given, the current directory is used.

### Flow

1. Toggle scan options (Space to toggle, Enter to scan).
2. Review the scan table of projects to process.
3. Confirm (y/n).
4. Watch sequential progress.
5. Read the final summary.

### Options

- Process projects missing `pnpm-lock.yaml`
- Process projects with `package-lock.json`
- Process projects with `yarn.lock`
- Delete leftover lock files after install
- Dry-run (list only, no changes)

A project is processed only when it has `node_modules` and matches at least one
enabled reason. The tool never descends into `node_modules` and discovers nested
projects.
```

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "docs: add README"
```

---

## Self-Review Notes

- **Spec coverage:** input/options/scan/confirm/run/summary flow → Tasks 7–11; detection & processing logic → Task 3; skip rules & nested discovery & node_modules exclusion → Task 4; per-project actions & dry-run & failure handling → Task 5; pnpm-not-installed & invalid-root & nothing-to-do edge cases → Tasks 6, 10, 11; status model → Tasks 2, 5, 9; property tests (clean pnpm never processed, no node_modules never processed) → Task 3; scanner/executor tests → Tasks 4–5.
- **Placeholders:** none — every code step contains full code.
- **Type consistency:** `ScanOptions`, `ProjectInfo`, `Analysis`, `ProjectStatus`, `ProjectResult` defined in Task 2 and used consistently; `analyzeProject`, `scanProjects`, `processProject`, `isPnpmAvailable` signatures match across tasks; `onStatus` emits `removing → installing → cleaning → done` matching the status model.
