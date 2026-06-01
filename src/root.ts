import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';

/**
 * Clean up a path a user typed or pasted: trim whitespace and remove a single
 * pair of surrounding quotes (Windows "Copy as path" wraps paths in quotes).
 */
export function normalizeInputPath(input: string): string {
  let s = input.trim();
  if (
    (s.startsWith('"') && s.endsWith('"') && s.length >= 2) ||
    (s.startsWith("'") && s.endsWith("'") && s.length >= 2)
  ) {
    s = s.slice(1, -1);
  }
  return s.trim();
}

export type RootValidation =
  | { ok: true; path: string }
  | { ok: false; error: string };

/**
 * Validate that `input` resolves to an existing directory. Returns the
 * resolved absolute path on success, or a human-readable error.
 */
export async function validateRoot(input: string): Promise<RootValidation> {
  const cleaned = normalizeInputPath(input);
  if (!cleaned) {
    return { ok: false, error: 'Please provide a folder path (input was empty).' };
  }

  const path = resolve(cleaned);
  try {
    const s = await stat(path);
    if (!s.isDirectory()) {
      return { ok: false, error: `Not a directory: ${path}` };
    }
    return { ok: true, path };
  } catch {
    return { ok: false, error: `Path does not exist: ${path}` };
  }
}
