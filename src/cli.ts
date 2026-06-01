#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { App } from './ui/App.js';
import { isPnpmAvailable } from './pnpm.js';

async function main(): Promise<void> {
  const arg = process.argv[2];

  // Check pnpm first — without it nothing can run.
  if (!(await isPnpmAvailable())) {
    console.error('Error: pnpm is not installed or not on PATH. Install pnpm and retry.');
    console.error('Install guide: https://pnpm.io/installation');
    process.exit(1);
  }

  let root: string | undefined;

  if (arg) {
    // A path was given on the command line — validate it up front.
    const resolved = resolve(arg);
    try {
      const s = await stat(resolved);
      if (!s.isDirectory()) {
        console.error(`Error: not a directory: ${resolved}`);
        process.exit(1);
      }
      root = resolved;
    } catch {
      console.error(`Error: path does not exist: ${resolved}`);
      process.exit(1);
    }
  }

  // No arg: launch interactively and let the app prompt for a folder.
  const { waitUntilExit } = render(
    React.createElement(App, { root, defaultRoot: process.cwd() }),
  );
  await waitUntilExit();
}

void main();
