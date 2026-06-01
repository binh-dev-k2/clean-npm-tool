// Compile the bundled CLI into standalone native binaries for every platform
// using Bun's --compile. Run AFTER `pnpm build` (which produces the bundle).
//
// Usage:
//   node scripts/compile.mjs            # compile all targets
//   node scripts/compile.mjs <target>   # compile a single bun target
//
// Requires Bun to be installed (https://bun.sh). The bundle at
// dist/clean-pnpm.mjs is the input (devtools already stubbed there).
import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync, copyFileSync } from 'node:fs';

const ENTRY = 'dist/clean-pnpm.mjs';
const OUT_DIR = 'release';

// Map Bun compile targets to the output binary filename we ship.
const TARGETS = [
  { target: 'bun-windows-x64', out: 'clean-pnpm-windows-x64.exe' },
  { target: 'bun-linux-x64', out: 'clean-pnpm-linux-x64' },
  { target: 'bun-linux-arm64', out: 'clean-pnpm-linux-arm64' },
  { target: 'bun-darwin-x64', out: 'clean-pnpm-macos-x64' },
  { target: 'bun-darwin-arm64', out: 'clean-pnpm-macos-arm64' },
];

if (!existsSync(ENTRY)) {
  console.error(`Missing ${ENTRY}. Run "pnpm build" first.`);
  process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });

const only = process.argv[2];
const selected = only ? TARGETS.filter((t) => t.target === only) : TARGETS;

if (selected.length === 0) {
  console.error(`Unknown target "${only}". Valid: ${TARGETS.map((t) => t.target).join(', ')}`);
  process.exit(1);
}

let failed = false;
for (const { target, out } of selected) {
  const outfile = `${OUT_DIR}/${out}`;
  console.log(`\n→ Compiling ${target} -> ${outfile}`);
  const bunCmd = process.platform === 'win32' ? 'bun.exe' : 'bun';
  const res = spawnSync(
    bunCmd,
    ['build', ENTRY, '--compile', `--target=${target}`, '--outfile', outfile],
    { stdio: 'inherit' },
  );
  if (res.error || res.status !== 0) {
    if (res.error) console.error(res.error.message);
    console.error(`✗ Failed to compile ${target}`);
    failed = true;
  }
}

if (failed) process.exit(1);

// Ship the double-click launchers alongside the binaries (only meaningful for
// a full build of all targets).
if (!only) {
  const launchers = [
    'launchers/run-windows.bat',
    'launchers/run-macos.command',
    'launchers/run-linux.sh',
  ];
  for (const l of launchers) {
    if (existsSync(l)) {
      copyFileSync(l, `${OUT_DIR}/${l.split('/').pop()}`);
    }
  }
}

console.log('\nAll requested binaries compiled into ./release');
