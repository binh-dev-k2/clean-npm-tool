import React, { useState } from 'react';
import { Box, Text } from 'ink';
import TextInput from 'ink-text-input';
import { validateRoot } from '../root.js';

interface Props {
  /** Pre-filled value (e.g. current working directory). */
  initial?: string;
  onSubmit: (resolvedPath: string) => void;
}

/**
 * First screen when no folder argument is given: lets the user type or paste
 * the root folder to scan. Validates the path before continuing.
 */
export function RootPrompt({ initial = '', onSubmit }: Props): React.ReactElement {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const handleSubmit = (raw: string): void => {
    setChecking(true);
    void validateRoot(raw).then((res) => {
      setChecking(false);
      if (res.ok) {
        onSubmit(res.path);
      } else {
        setError(res.error);
      }
    });
  };

  return (
    <Box flexDirection="column">
      <Text bold>clean-pnpm</Text>
      <Text dimColor>Normalize Node projects to pnpm.</Text>
      <Box marginTop={1}>
        <Text>Folder to scan: </Text>
        <TextInput
          value={value}
          onChange={(v) => {
            setValue(v);
            if (error) setError(null);
          }}
          onSubmit={handleSubmit}
          placeholder="type or paste a path, then Enter"
        />
      </Box>
      {checking && <Text dimColor>Checking…</Text>}
      {error && <Text color="red">{error}</Text>}
      <Text dimColor>Tip: paste with Ctrl+V / Cmd+V (drag-and-drop is blocked in admin windows).</Text>
    </Box>
  );
}
