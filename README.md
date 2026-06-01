# clean-pnpm

A cross-platform interactive CLI that scans a root folder for Node projects not
cleanly on pnpm and normalizes them: removes `node_modules`, reinstalls with
pnpm, and deletes leftover lock files.

## Requirements

- Node.js >= 18
- pnpm installed and on PATH

## Install

```bash
pnpm install
pnpm build
```

`pnpm build` type-checks with `tsc` and bundles everything (code + dependencies)
into a single self-contained file: `dist/clean-pnpm.mjs`. That file needs only
Node.js >= 18 to run — no `node_modules` required.

## Usage

```bash
node dist/clean-pnpm.mjs <root-folder>
# or, after linking the bin:
clean-pnpm <root-folder>
```

If no folder is given, the current directory is used.

### Quick launch on Windows (run as Administrator)

Double-click `clean-pnpm.bat`. It will:

1. Self-elevate via UAC (so it can delete locked `node_modules` and write files).
2. Build the bundle the first time if `dist/clean-pnpm.mjs` is missing.
3. Ask you to type or **paste** the root folder to scan, then run.

Note: in an elevated window Windows blocks drag-and-drop, so paste the path
instead of dragging the folder in.

### Flow

1. Toggle scan options (Space to toggle, Enter to scan).
2. Review the scan table of projects to process.
3. Confirm (y/n).
4. Watch sequential progress.
5. Read the final summary.

### Options

- Process projects missing `pnpm-lock.yaml`
- Process projects with `package-lock.json`
- Process projects with `yarn.lock`
- Delete leftover lock files after install
- Dry-run (list only, no changes)

A project is processed only when it has `node_modules` and matches at least one
enabled reason. The tool never descends into `node_modules` and discovers nested
projects.
