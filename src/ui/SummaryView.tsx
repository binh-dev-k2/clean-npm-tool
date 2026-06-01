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
    <Box flexDirection="column" marginTop={1}>
      <Box
        flexDirection="column"
        borderStyle="double"
        borderColor={failed.length > 0 ? 'yellow' : 'green'}
        paddingX={1}
      >
        <Text bold>Summary</Text>
        <Box>
          <Text color="green">✓ {done} done</Text>
          <Text dimColor>   </Text>
          <Text color={failed.length > 0 ? 'red' : 'gray'}>✗ {failed.length} failed</Text>
          <Text dimColor>   </Text>
          <Text dimColor>– {skipped} skipped</Text>
        </Box>
      </Box>

      {failed.length > 0 && (
        <Box flexDirection="column" marginTop={1}>
          <Text bold color="red">
            Failed projects (node_modules removed — fix manually):
          </Text>
          {failed.map((r) => (
            <Box key={r.path} flexDirection="column" marginLeft={1}>
              <Text color="red">✗ {rel(root, r.path)}</Text>
              <Text dimColor wrap="truncate-end">
                {'   '}
                {r.error}
              </Text>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}
