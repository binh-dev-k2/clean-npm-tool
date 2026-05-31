import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import type { ScanOptions } from '../types.js';

interface OptionItem {
  key: keyof ScanOptions;
  label: string;
}

const ITEMS: OptionItem[] = [
  { key: 'processMissingPnpmLock', label: 'Process projects missing pnpm-lock.yaml' },
  { key: 'processPackageLock', label: 'Process projects with package-lock.json' },
  { key: 'processYarnLock', label: 'Process projects with yarn.lock' },
  { key: 'deleteLeftoverLocks', label: 'Delete leftover lock files after install' },
  { key: 'dryRun', label: 'Dry-run (list only, no changes)' },
];

interface Props {
  initial: ScanOptions;
  onConfirm: (options: ScanOptions) => void;
}

export function OptionsScreen({ initial, onConfirm }: Props): React.ReactElement {
  const [options, setOptions] = useState<ScanOptions>(initial);
  const [cursor, setCursor] = useState(0);

  useInput((input, key) => {
    if (key.upArrow) setCursor((c) => (c - 1 + ITEMS.length) % ITEMS.length);
    else if (key.downArrow) setCursor((c) => (c + 1) % ITEMS.length);
    else if (input === ' ') {
      const item = ITEMS[cursor];
      setOptions((o) => ({ ...o, [item.key]: !o[item.key] }));
    } else if (key.return) {
      onConfirm(options);
    }
  });

  return (
    <Box flexDirection="column">
      <Text bold>Select scan options (Space to toggle, Enter to scan):</Text>
      {ITEMS.map((item, i) => (
        <Text key={item.key} color={i === cursor ? 'cyan' : undefined}>
          {i === cursor ? '> ' : '  '}
          [{options[item.key] ? 'x' : ' '}] {item.label}
        </Text>
      ))}
    </Box>
  );
}
