import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { normalizeInputPath, validateRoot } from '../src/root.js';

describe('normalizeInputPath', () => {
  it('trims whitespace', () => {
    expect(normalizeInputPath('  /a/b  ')).toBe('/a/b');
  });

  it('strips surrounding double quotes', () => {
    expect(normalizeInputPath('"C:\\Users\\me\\proj"')).toBe('C:\\Users\\me\\proj');
  });

  it('strips surrounding single quotes', () => {
    expect(normalizeInputPath("'/home/me/proj'")).toBe('/home/me/proj');
  });

  it('leaves a clean path unchanged', () => {
    expect(normalizeInputPath('/home/me/proj')).toBe('/home/me/proj');
  });
});

describe('validateRoot', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'root-'));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('accepts an existing directory and returns its resolved path', async () => {
    const res = await validateRoot(dir);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.path).toBe(dir);
  });

  it('rejects a non-existent path', async () => {
    const res = await validateRoot(join(dir, 'nope'));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/does not exist/i);
  });

  it('rejects a file (not a directory)', async () => {
    const f = join(dir, 'file.txt');
    await writeFile(f, 'x');
    const res = await validateRoot(f);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/not a directory/i);
  });

  it('rejects empty input', async () => {
    const res = await validateRoot('   ');
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/empty|provide/i);
  });
});
