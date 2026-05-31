#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { App } from './ui/App.js';
import { isPnpmAvailable } from './pnpm.js';

async function main(): Promise<void> {
  const arg = process.argv[2];
  const root = resolve(arg ?? process.cwd());

  // Validate root
  try {
    const s = await stat(root);
    if (!s.isDirectory()) {
      console.error(`Error: not a directory: ${root}`);
      process.exit(1);
    }
  } catch {
    console.error(`Error: path does not exist: ${root}`);
    process.exit(1);
  }

  // Check pnpm
  if (!(await isPnpmAvailable())) {
    console.error('Error: pnpm is not installed or not on PATH. Install pnpm and retry.');
    process.exit(1);
  }

  const { waitUntilExit } = render(React.createElement(App, { root }));
  await waitUntilExit();
}

void main();
