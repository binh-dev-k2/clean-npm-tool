import { describe, it, expect } from 'vitest';
import { renderBar, phaseLabel } from '../src/ui/progress.js';

describe('renderBar', () => {
  it('renders an empty bar at 0%', () => {
    expect(renderBar(0, 10, 10)).toBe('░░░░░░░░░░ 0%');
  });

  it('renders a full bar at 100%', () => {
    expect(renderBar(10, 10, 10)).toBe('██████████ 100%');
  });

  it('renders a half bar at 50%', () => {
    expect(renderBar(5, 10, 10)).toBe('█████░░░░░ 50%');
  });

  it('treats a zero total as 0%', () => {
    expect(renderBar(0, 0, 10)).toBe('░░░░░░░░░░ 0%');
  });

  it('clamps when current exceeds total', () => {
    expect(renderBar(15, 10, 10)).toBe('██████████ 100%');
  });
});

describe('phaseLabel', () => {
  it('maps each status to a human label', () => {
    expect(phaseLabel('pending')).toBe('Waiting');
    expect(phaseLabel('removing')).toBe('Removing node_modules');
    expect(phaseLabel('installing')).toBe('Installing with pnpm');
    expect(phaseLabel('cleaning')).toBe('Cleaning lock files');
    expect(phaseLabel('done')).toBe('Done');
    expect(phaseLabel('failed')).toBe('Failed');
    expect(phaseLabel('skipped')).toBe('Skipped');
  });
});
