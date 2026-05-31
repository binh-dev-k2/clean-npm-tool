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
