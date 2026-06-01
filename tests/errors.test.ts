import { describe, it, expect } from 'vitest';
import { summarizeError } from '../src/errors.js';

describe('summarizeError', () => {
  it('returns a short single line for a plain Error', () => {
    expect(summarizeError(new Error('boom'))).toBe('boom');
  });

  it('collapses multi-line messages to the most relevant line', () => {
    const msg = [
      'Command failed with exit code 1: pnpm install',
      '',
      'Progress: resolved 1, reused 0, downloaded 0, added 0',
      ' ERR_PNPM_FETCH_404  GET https://registry.npmjs.org/@fishing-mmo%2Fshared-types: Not Found - 404',
      '',
      'This error happened while installing a direct dependency of D:\\x\\y',
    ].join('\n');
    expect(summarizeError(new Error(msg))).toBe(
      'ERR_PNPM_FETCH_404 GET https://registry.npmjs.org/@fishing-mmo%2Fshared-types: Not Found - 404',
    );
  });

  it('prefers a pnpm ERR_ code line over the generic first line', () => {
    const msg = [
      'Command failed with exit code 1: pnpm install',
      'ERR_PNPM_NO_MATCHING_VERSION No matching version found for foo@^9',
    ].join('\n');
    expect(summarizeError(new Error(msg))).toBe(
      'ERR_PNPM_NO_MATCHING_VERSION No matching version found for foo@^9',
    );
  });

  it('falls back to the first non-empty line when no ERR_ code exists', () => {
    const msg = ['', '   ', 'Something broke badly', 'more detail'].join('\n');
    expect(summarizeError(new Error(msg))).toBe('Something broke badly');
  });

  it('truncates very long lines with an ellipsis', () => {
    const long = 'x'.repeat(300);
    const out = summarizeError(new Error(long));
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith('…')).toBe(true);
  });

  it('handles non-Error values', () => {
    expect(summarizeError('just a string')).toBe('just a string');
    expect(summarizeError(undefined)).toBe('Unknown error');
  });
});
