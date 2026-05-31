import React from 'react';
import { Box, Text } from 'ink';
import type { ProjectResult } from '../types.js';

interface Props {
  results: ProjectResult[];
  root: string;
}

function rel(root: string, p: string): string {
  return p.startsWith(root) ? '.' + p.slice(root.length) : p;
}

export function SummaryView({ results, root }: Props): React.ReactElement {
  const done = results.filter((r) => r.status === 'done').length;
  const failed = results.filter((r) => r.status === 'failed');
  const skipped = results.filter((r) => r.status === 'skipped').length;

  return (
    <Box flexDirection="column">
      <Text bold>Summary</Text>
      <Text color="green">Done: {done}</Text>
      <Text color="red">Failed: {failed.length}</Text>
      <Text dimColor>Skipped: {skipped}</Text>
      {failed.length > 0 && (
        <Box flexDirection="column" marginTop={1}>
          <Text bold color="red">Failed projects (node_modules removed — fix manually):</Text>
          {failed.map((r) => (
            <Text key={r.path} color="red">
              ✗ {rel(root, r.path)} — {r.error}
            </Text>
          ))}
        </Box>
      )}
    </Box>
  );
}
