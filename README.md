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

## Usage

```bash
node dist/cli.js <root-folder>
# or, after linking the bin:
clean-pnpm <root-folder>
```

If no folder is given, the current directory is used.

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
