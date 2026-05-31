import React from 'react';
import { Box, Text } from 'ink';
import type { Analysis, ProjectInfo } from '../types.js';

export interface ScanRow {
  info: ProjectInfo;
  analysis: Analysis;
}

interface Props {
  rows: ScanRow[];
  root: string;
}

function rel(root: string, p: string): string {
  return p.startsWith(root) ? '.' + p.slice(root.length) : p;
}

export function ScanTable({ rows, root }: Props): React.ReactElement {
  const toProcess = rows.filter((r) => r.analysis.shouldProcess);
  const skipped = rows.filter((r) => !r.analysis.shouldProcess);

  return (
    <Box flexDirection="column">
      <Text bold>Scan results — {toProcess.length} to process, {skipped.length} skipped</Text>
      {toProcess.map((r) => (
        <Text key={r.info.path} color="yellow">
          • {rel(root, r.info.path)} — {r.analysis.reasons.join(', ')}
        </Text>
      ))}
      {toProcess.length === 0 && <Text dimColor>No projects need processing.</Text>}
    </Box>
  );
}
