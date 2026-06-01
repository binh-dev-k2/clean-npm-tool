import React from 'react';
import { Box, Text, Static } from 'ink';
import Spinner from 'ink-spinner';
import type { ProjectResult, ProjectStatus } from '../types.js';
import { renderBar, phaseLabel } from './progress.js';

const DONE_ICON: Partial<Record<ProjectStatus, { icon: string; color: string }>> = {
  done: { icon: '✓', color: 'green' },
  failed: { icon: '✗', color: 'red' },
  skipped: { icon: '–', color: 'gray' },
};

function rel(root: string, p: string): string {
  return p.startsWith(root) ? '.' + p.slice(root.length) : p;
}

export interface ActiveState {
  /** The project currently being processed (null between items). */
  result: ProjectResult | null;
  /** Recent streamed log lines for the active project. */
  log: string[];
  /** Seconds elapsed on the active project. */
  elapsed: number;
}

interface Props {
  /** Already-finished results, rendered once and scrolled up. */
  finished: ProjectResult[];
  active: ActiveState;
  root: string;
  current: number;
  total: number;
}

const LOG_TAIL = 6;

export function ProgressView({ finished, active, root, current, total }: Props): React.ReactElement {
  const doneCount = finished.filter((r) => r.status === 'done').length;
  const failCount = finished.filter((r) => r.status === 'failed').length;

  return (
    <Box flexDirection="column">
      {/* Completed projects: painted once, then scroll up out of the way. */}
      <Static items={finished}>
        {(r) => {
          const meta = DONE_ICON[r.status] ?? { icon: '•', color: 'white' };
          return (
            <Text key={r.path} color={meta.color}>
              {meta.icon} {rel(root, r.path)}
              {r.status === 'failed' && r.error ? `  — ${r.error}` : ''}
            </Text>
          );
        }}
      </Static>

      {/* Sticky live panel for the project in flight. */}
      <Box flexDirection="column" marginTop={1}>
        <Box>
          <Text bold color="cyan">
            {renderBar(current - 1, total)}
          </Text>
          <Text>  </Text>
          <Text dimColor>
            {current}/{total} · </Text>
          <Text color="green">{doneCount} ok</Text>
          <Text dimColor> · </Text>
          <Text color={failCount > 0 ? 'red' : 'gray'}>{failCount} failed</Text>
        </Box>

        {active.result && (
          <Box
            flexDirection="column"
            borderStyle="round"
            borderColor={active.result.status === 'failed' ? 'red' : 'cyan'}
            paddingX={1}
            marginTop={1}
          >
            <Box>
              <Text color="cyan">
                <Spinner type="dots" />
              </Text>
              <Text bold> {rel(root, active.result.path)}</Text>
            </Box>
            <Box>
              <Text color="yellow">{phaseLabel(active.result.status)}</Text>
              <Text dimColor> · {active.elapsed}s</Text>
            </Box>
            {active.log.length > 0 && (
              <Box flexDirection="column" marginTop={1}>
                {active.log.slice(-LOG_TAIL).map((line, i) => (
                  <Text key={`${i}-${line}`} dimColor wrap="truncate-end">
                    {'  '}
                    {line}
                  </Text>
                ))}
              </Box>
            )}
          </Box>
        )}
      </Box>
    </Box>
  );
}
