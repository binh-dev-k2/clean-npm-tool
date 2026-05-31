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
