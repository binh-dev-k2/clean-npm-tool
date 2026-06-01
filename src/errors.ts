const MAX_LEN = 160;

/**
 * Reduce a noisy multi-line error (e.g. an execa `pnpm install` failure that
 * dumps the full command and stderr) to a single concise line suitable for a
 * compact terminal UI. Prefers a pnpm `ERR_...` code line when present,
 * otherwise the first meaningful non-empty line.
 */
export function summarizeError(err: unknown): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : err == null
          ? ''
          : String(err);

  const lines = raw
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return 'Unknown error';

  // Prefer a pnpm/npm error-code line, which is the actionable part.
  const errLine = lines.find((l) => /\bERR_[A-Z0-9_]+/.test(l));

  // Otherwise skip the generic execa preamble if a better line follows.
  const firstMeaningful =
    lines.find((l) => !/^Command failed with exit code/i.test(l)) ?? lines[0];

  const chosen = errLine ?? firstMeaningful;
  return truncate(chosen);
}

function truncate(s: string): string {
  if (s.length <= MAX_LEN) return s;
  return s.slice(0, MAX_LEN - 1).trimEnd() + '…';
}
