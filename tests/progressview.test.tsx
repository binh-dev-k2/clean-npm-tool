import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from 'ink-testing-library';
import { ProgressView, type ActiveState } from '../src/ui/ProgressView.js';
import type { ProjectResult } from '../src/types.js';

const root = '/work';

describe('ProgressView', () => {
  it('shows the active project panel with phase label and streamed log', () => {
    const active: ActiveState = {
      result: { path: '/work/app', status: 'installing' },
      log: ['$ pnpm install', 'Progress: resolved 12, reused 8'],
      elapsed: 3,
    };
    const { lastFrame } = render(
      <ProgressView finished={[]} active={active} root={root} current={1} total={5} />,
    );
    const frame = lastFrame() ?? '';
    expect(frame).toContain('./app');
    expect(frame).toContain('Installing with pnpm');
    expect(frame).toContain('3s');
    expect(frame).toContain('Progress: resolved 12, reused 8');
    expect(frame).toContain('1/5');
  });

  it('renders finished projects with status icons', () => {
    const finished: ProjectResult[] = [
      { path: '/work/a', status: 'done' },
      { path: '/work/b', status: 'failed', error: 'ERR_PNPM_FETCH_404 Not Found' },
    ];
    const active: ActiveState = { result: null, log: [], elapsed: 0 };
    const { lastFrame } = render(
      <ProgressView finished={finished} active={active} root={root} current={2} total={2} />,
    );
    const frame = lastFrame() ?? '';
    expect(frame).toContain('✓');
    expect(frame).toContain('✗');
    expect(frame).toContain('ERR_PNPM_FETCH_404 Not Found');
    expect(frame).toContain('1 failed');
  });
});
