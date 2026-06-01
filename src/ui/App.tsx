import React, { useState, useEffect } from 'react';
import { Box, Text, useApp } from 'ink';
import { scanProjects } from '../scanner.js';
import { analyzeProject } from '../analyzer.js';
import { processProject } from '../executor.js';
import { OptionsScreen } from './OptionsScreen.js';
import { RootPrompt } from './RootPrompt.js';
import { ScanTable, type ScanRow } from './ScanTable.js';
import { ConfirmPrompt } from './ConfirmPrompt.js';
import { ProgressView, type ActiveState } from './ProgressView.js';
import { SummaryView } from './SummaryView.js';
import { DEFAULT_OPTIONS, type ProjectResult, type ProjectStatus, type ScanOptions } from '../types.js';

type Phase = 'root' | 'options' | 'scanning' | 'scanned' | 'confirm' | 'running' | 'summary';

interface Props {
  /** Initial root from CLI arg. When omitted, the user is prompted for one. */
  root?: string;
  /** Default value shown in the root prompt (usually the cwd). */
  defaultRoot?: string;
}

export function App({ root: initialRoot, defaultRoot }: Props): React.ReactElement {
  const { exit } = useApp();
  const [root, setRoot] = useState<string>(initialRoot ?? '');
  const [phase, setPhase] = useState<Phase>(initialRoot ? 'options' : 'root');
  const [options, setOptions] = useState<ScanOptions>(DEFAULT_OPTIONS);
  const [rows, setRows] = useState<ScanRow[]>([]);
  const [results, setResults] = useState<ProjectResult[]>([]);
  const [finished, setFinished] = useState<ProjectResult[]>([]);
  const [active, setActive] = useState<ActiveState>({ result: null, log: [], elapsed: 0 });
  const [current, setCurrent] = useState(0);
  const [total, setTotal] = useState(0);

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

  // Ticking elapsed-seconds timer for the active project.
  useEffect(() => {
    if (phase !== 'running' || !active.result) return;
    const id = setInterval(() => {
      setActive((a) => (a.result ? { ...a, elapsed: a.elapsed + 1 } : a));
    }, 1000);
    return () => clearInterval(id);
  }, [phase, active.result?.path]);

  // Running phase — sequential processing with live log streaming.
  useEffect(() => {
    if (phase !== 'running') return;
    void (async () => {
      const targets = rows.filter((r) => r.analysis.shouldProcess);
      setTotal(targets.length);
      const done: ProjectResult[] = [];

      for (let i = 0; i < targets.length; i++) {
        const target = targets[i];
        setCurrent(i + 1);
        setActive({
          result: { path: target.info.path, status: 'pending', reasons: target.analysis.reasons },
          log: [],
          elapsed: 0,
        });

        const result = await processProject(target.info, options, {
          onStatus: (status: ProjectStatus) => {
            setActive((a) =>
              a.result ? { ...a, result: { ...a.result, status } } : a,
            );
          },
          onLog: (line: string) => {
            setActive((a) => ({ ...a, log: [...a.log, line] }));
          },
        });

        const finalResult: ProjectResult = { ...result, reasons: target.analysis.reasons };
        done.push(finalResult);
        setFinished([...done]);
        setResults([...done]);
      }

      setActive({ result: null, log: [], elapsed: 0 });
      setPhase('summary');
    })();
  }, [phase, rows, options]);

  // Exit shortly after summary renders
  useEffect(() => {
    if (phase !== 'summary') return;
    const t = setTimeout(() => exit(), 100);
    return () => clearTimeout(t);
  }, [phase, exit]);

  if (phase === 'root') {
    return (
      <RootPrompt
        initial={defaultRoot ?? ''}
        onSubmit={(resolved) => {
          setRoot(resolved);
          setPhase('options');
        }}
      />
    );
  }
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
    return (
      <ProgressView
        finished={finished}
        active={active}
        root={root}
        current={current}
        total={total}
      />
    );
  }
  // summary
  return <SummaryView results={results} root={root} />;
}
