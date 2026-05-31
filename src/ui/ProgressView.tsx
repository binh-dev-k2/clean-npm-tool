import React from 'react';
import { Box, Text } from 'ink';
import type { ProjectResult, ProjectStatus } from '../types.js';

const ICONS: Record<ProjectStatus, string> = {
  pending: '·',
  removing: '⟳',
  installing: '⬇',
  cleaning: '✂',
  done: '✓',
  failed: '✗',
  skipped: '–',
};

const COLORS: Partial<Record<ProjectStatus, string>> = {
  done: 'green',
  failed: 'red',
  installing: 'cyan',
  removing: 'yellow',
  cleaning: 'yellow',
};

interface Props {
  results: ProjectResult[];
  root: string;
  current: number;
  total: number;
}

function rel(root: string, p: string): string {
  return p.startsWith(root) ? '.' + p.slice(root.length) : p;
}

export function ProgressView({ results, root, current, total }: Props): React.ReactElement {
  return (
    <Box flexDirection="column">
      <Text bold>Processing {current}/{total}</Text>
      {results.map((r) => (
        <Text key={r.path} color={COLORS[r.status]}>
          {ICONS[r.status]} {rel(root, r.path)} {r.error ? `— ${r.error}` : ''}
        </Text>
      ))}
    </Box>
  );
}
