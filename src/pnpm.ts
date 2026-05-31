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
