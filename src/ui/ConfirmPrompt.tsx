import React from 'react';
import { Box, Text, useInput } from 'ink';

interface Props {
  message: string;
  onAnswer: (yes: boolean) => void;
}

export function ConfirmPrompt({ message, onAnswer }: Props): React.ReactElement {
  useInput((input, key) => {
    if (input.toLowerCase() === 'y') onAnswer(true);
    else if (input.toLowerCase() === 'n' || key.escape) onAnswer(false);
  });

  return (
    <Box>
      <Text>
        {message} <Text color="cyan">(y/n)</Text>
      </Text>
    </Box>
  );
}
