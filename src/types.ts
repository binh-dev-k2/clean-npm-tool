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
  /** Reasons this project was selected (for display). */
  reasons?: string[];
}

export const DEFAULT_OPTIONS: ScanOptions = {
  processMissingPnpmLock: true,
  processPackageLock: true,
  processYarnLock: false,
  deleteLeftoverLocks: true,
  dryRun: false,
};
