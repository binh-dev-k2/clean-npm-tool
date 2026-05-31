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
