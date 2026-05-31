# Clean-pnpm Tool — Design

Date: 2026-06-01
Status: Approved (pending written-spec review)

## Purpose

A small cross-platform CLI tool that scans a user-specified root folder, finds
project folders that are using (or partially using) a non-pnpm package manager,
and normalizes them to pnpm: it removes `node_modules`, reinstalls with
`pnpm install`, and deletes leftover non-pnpm lock files.

The tool is interactive and presents a clear terminal UI: an options screen, a
scan-result table, a confirmation gate, and a real-time progress view.

## Stack

- **Runtime:** Node.js (cross-platform — Windows / macOS / Linux).
- **UI:** [Ink](https://github.com/vadimdemedes/ink) (React for the terminal) for
  rendering the options screen, the scan table, and live progress.
- **Test runner:** Vitest (with property-based testing via `fast-check`).
- **Package manager for the tool itself:** pnpm.

## User Flow

1. **Input root** — root folder comes from a CLI argument (`clean-pnpm <path>`).
   If omitted, the tool prompts for it, defaulting to the current working
   directory.
2. **Select options** — a checkbox screen lets the user toggle scan/clean
   options (see Options below).
3. **Scan** — recursively walk from the root, skipping the inside of every
   `node_modules` directory, detect projects (folders containing
   `package.json`), and evaluate whether each needs processing and why. Display a
   result table: which projects will be processed (with reasons) and which are
   skipped.
4. **Confirm** — an explicit confirmation gate after the scan, before any
   destructive action.
5. **Run** — process the selected projects **sequentially**: remove
   `node_modules` → run `pnpm install` → delete leftover lock files. The UI
   updates each project's status in real time.
6. **Summary** — a final table: counts of done / failed / skipped, plus the list
   of failed projects with their reasons.

## Project Detection & Processing Logic

**A folder is a "project"** when it contains `package.json`.

**A project is processed** when it has a `node_modules` directory **AND** matches
at least one enabled reason:

| Reason            | Condition                                                        | Default |
| ----------------- | ---------------------------------------------------------------- | ------- |
| Missing pnpm-lock | Has `node_modules` but no `pnpm-lock.yaml`                        | On      |
| Has package-lock  | Has `package-lock.json` (npm lock) — even if `pnpm-lock.yaml` exists | On  |
| Has yarn.lock     | Has `yarn.lock` (convert yarn → pnpm)                            | Off     |

**Skip rules:**

- A project with `node_modules` + `pnpm-lock.yaml` and no leftover lock files
  (per enabled options) → skipped (already clean pnpm).
- A folder without `node_modules` → skipped (requirement is "has node_modules").
- The tool never descends into `node_modules`.
- Nested projects are discovered and processed (recursion continues into
  non-`node_modules` subfolders).

## Options (toggled before run)

- ☑ **Process projects missing `pnpm-lock.yaml`** (reason: Missing pnpm-lock)
- ☑ **Process projects with `package-lock.json`** (reason: Has package-lock)
- ☐ **Process projects with `yarn.lock`** (reason: Has yarn.lock)
- ☑ **Delete leftover lock files** after install (`package-lock.json`,
  `yarn.lock`)
- ☐ **Dry-run** — list what would be processed; perform no deletes or installs

## Per-Project Actions (sequential)

For each selected project, in order:

1. Remove the `node_modules` directory.
2. Run `pnpm install` in the project directory.
3. If "Delete leftover lock files" is enabled, delete `package-lock.json` and
   `yarn.lock`.

## Status Model

Each project transitions through:

`pending` → `removing` → `installing` → `cleaning` → `done` | `failed` | `skipped`

The UI shows an icon + color per status.

## Error Handling & Edge Cases

- **pnpm not installed** → detect at startup, report clearly, and exit (nothing
  can run).
- **Root does not exist / is not a directory** → report error, exit.
- **No projects need processing** → report "nothing to do", exit cleanly.
- **`node_modules` removal fails** (locked files, permissions) → mark project
  `failed`, skip the install step.
- **`pnpm install` fails** → mark project `failed`, **keep** leftover lock files
  (do not delete), and continue to the next project. Because `node_modules` was
  already removed, a failed project is left in a "node_modules removed, install
  incomplete" state; the final summary flags this so the user can fix it
  manually.
- **Final summary** lists done / failed / skipped counts and each failed
  project's reason.

## Architecture (modules)

Each module has one clear purpose, a well-defined interface, and is testable in
isolation.

- **`scanner`** — walks the directory tree from the root, skipping inside
  `node_modules`, returns a list of discovered projects with the files present
  (pure traversal logic; no decision-making).
- **`analyzer`** — given one project's file inventory + the enabled options,
  decides `shouldProcess` and produces `reasons[]`. This is the core logic and
  the most heavily tested module.
- **`executor`** — performs the actions on one project (remove directory, run
  pnpm, delete files). Supports dry-run.
- **`ui`** — Ink components: options screen, scan table, confirmation, progress
  view, summary.
- **`cli`** — entry point; wires input → options → scan → confirm → run →
  summary together.

## Testing Strategy (TDD)

- **`analyzer`** — the easiest and most important to test; pure logic. Cover all
  combinations of (node_modules present/absent, each lock type) × options,
  asserting `shouldProcess` and `reasons`. Includes **property-based tests**:
  - A clean pnpm project (node_modules + pnpm-lock, no leftover locks) is never
    processed.
  - A project without `node_modules` is never processed.
- **`scanner`** — tested against temporary directory fixtures; asserts it skips
  `node_modules` and discovers nested projects.
- **`executor`** — tested with dry-run and a mocked pnpm command.

## Out of Scope (YAGNI)

- Parallel processing (explicitly sequential by decision).
- Web or desktop UI.
- Configuration files / persisted settings.
- Monorepo workspace-aware install optimizations beyond per-project install.
