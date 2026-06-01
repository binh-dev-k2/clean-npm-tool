import type { ProjectStatus } from '../types.js';

/**
 * Render a text progress bar like `█████░░░░░ 50%`.
 * `current`/`total` are clamped so it never overflows or goes negative.
 */
export function renderBar(current: number, total: number, width = 24): string {
  const ratio = total > 0 ? Math.min(1, Math.max(0, current / total)) : 0;
  const filled = Math.round(ratio * width);
  const bar = '█'.repeat(filled) + '░'.repeat(width - filled);
  const pct = Math.round(ratio * 100);
  return `${bar} ${pct}%`;
}

const LABELS: Record<ProjectStatus, string> = {
  pending: 'Waiting',
  removing: 'Removing node_modules',
  installing: 'Installing with pnpm',
  cleaning: 'Cleaning lock files',
  done: 'Done',
  failed: 'Failed',
  skipped: 'Skipped',
};

/** Human-readable label for the current per-project phase. */
export function phaseLabel(status: ProjectStatus): string {
  return LABELS[status];
}
