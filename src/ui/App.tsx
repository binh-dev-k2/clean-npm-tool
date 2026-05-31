import React, { useState, useEffect } from 'react';
import { Box, Text, useApp } from 'ink';
import { scanProjects } from '../scanner.js';
import { analyzeProject } from '../analyzer.js';
import { processProject } from '../executor.js';
import { OptionsScreen } from './OptionsScreen.js';
import { ScanTable, type ScanRow } from './ScanTable.js';
import { ConfirmPrompt } from './ConfirmPrompt.js';
import { ProgressView } from './ProgressView.js';
import { SummaryView } from './SummaryView.js';
import { DEFAULT_OPTIONS, type ProjectResult, type ProjectStatus, type ScanOptions } from '../types.js';

type Phase = 'options' | 'scanning' | 'scanned' | 'confirm' | 'running' | 'summary';

interface Props {
  root: string;
}

export function App({ root }: Props): React.ReactElement {
  const { exit } = useApp();
  const [phase, setPhase] = useState<Phase>('options');
  const [options, setOptions] = useState<ScanOptions>(DEFAULT_OPTIONS);
  const [rows, setRows] = useState<ScanRow[]>([]);
  const [results, setResults] = useState<ProjectResult[]>([]);
  const [current, setCurrent] = useState(0);

  // Scan phase
  useEffect(() => {
    if (phase !== 'scanning') return;
    void (async () => {
      const infos = await scanProjects(root);
      const next = infos.map((info) => ({ info, analysis: analyzeProject(info, options) }));
      setRows(next);
      setPhase('scanned');
    })();
  }, [phase, root, options]);

  // After scan: go to confirm or finish if nothing to do
  useEffect(() => {
    if (phase !== 'scanned') return;
    const toProcess = rows.filter((r) => r.analysis.shouldProcess);
    if (toProcess.length === 0) {
      setPhase('summary');
    } else {
      setPhase('confirm');
    }
  }, [phase, rows]);

  // Running phase — sequential processing
  useEffect(() => {
    if (phase !== 'running') return;
    void (async () => {
      const targets = rows.filter((r) => r.analysis.shouldProcess);
      const acc: ProjectResult[] = targets.map((t) => ({ path: t.info.path, status: 'pending' as ProjectStatus }));
      setResults([...acc]);
      for (let i = 0; i < targets.length; i++) {
        setCurrent(i + 1);
        const result = await processProject(targets[i].info, options, {
          onStatus: (status) => {
            acc[i] = { ...acc[i], status };
            setResults([...acc]);
          },
        });
        acc[i] = result;
        setResults([...acc]);
      }
      setPhase('summary');
    })();
  }, [phase, rows, options]);

  // Exit shortly after summary renders
  useEffect(() => {
    if (phase !== 'summary') return;
    const t = setTimeout(() => exit(), 100);
    return () => clearTimeout(t);
  }, [phase, exit]);

  if (phase === 'options') {
    return (
      <OptionsScreen
        initial={options}
        onConfirm={(o) => {
          setOptions(o);
          setPhase('scanning');
        }}
      />
    );
  }
  if (phase === 'scanning') return <Text>Scanning {root} ...</Text>;
  if (phase === 'confirm') {
    return (
      <Box flexDirection="column">
        <ScanTable rows={rows} root={root} />
        <Box marginTop={1}>
          <ConfirmPrompt
            message="Proceed with these changes?"
            onAnswer={(yes) => setPhase(yes ? 'running' : 'summary')}
          />
        </Box>
      </Box>
    );
  }
  if (phase === 'running') {
    return <ProgressView results={results} root={root} current={current} total={results.length} />;
  }
  // summary
  return <SummaryView results={results} root={root} />;
}
