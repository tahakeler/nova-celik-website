import type { Reading } from '@/lib/meter';

export type View = {
  id: string;
  label: string;
  unit: string;
  digits: number;
  min: number;
  max: number;
  ticks: number[];
  explain: string;
  lines: { name: string; color: string; read: (r: Reading) => number; fill?: boolean }[];
};

const BLUE = '#7ea2ff';
export const PHASES = [
  { name: 'L1', color: BLUE, read: (r: Reading) => r.i1 },
  { name: 'L2', color: '#8df07a', read: (r: Reading) => r.i2 },
  { name: 'L3', color: '#ffb27a', read: (r: Reading) => r.i3 },
];

export const views: View[] = [
  {
    id: 'demand',
    label: 'Power',
    unit: 'kW',
    digits: 0,
    min: 0,
    max: 160,
    ticks: [0, 40, 80, 120, 160],
    explain: 'How much power the site draws. Look for load that never switches off, and for short peaks.',
    lines: [{ name: 'Power', color: BLUE, read: (r) => r.kw, fill: true }],
  },
  {
    id: 'current',
    label: 'Current by phase',
    unit: 'A',
    digits: 0,
    min: 0,
    max: 280,
    ticks: [0, 70, 140, 210, 280],
    explain: 'The three lines should stay close together. A phase that drifts away means the load is unbalanced.',
    lines: PHASES,
  },
  {
    id: 'pf',
    label: 'Power factor',
    unit: '',
    digits: 2,
    min: 0.5,
    max: 1,
    ticks: [0.5, 0.6, 0.7, 0.8, 0.9, 1],
    explain: 'The share of supplied power that does useful work. Closer to 1 is better.',
    lines: [{ name: 'Power factor', color: BLUE, read: (r) => r.kw / r.kva }],
  },
  {
    id: 'voltage',
    label: 'Voltage',
    unit: 'V',
    digits: 0,
    min: 380,
    max: 420,
    ticks: [380, 390, 400, 410, 420],
    explain: 'Line-to-line voltage, averaged over the three phases.',
    lines: [{ name: 'Voltage', color: BLUE, read: (r) => r.v }],
  },
  {
    id: 'frequency',
    label: 'Frequency',
    unit: 'Hz',
    digits: 2,
    min: 49.9,
    max: 50.1,
    ticks: [49.9, 49.95, 50, 50.05, 50.1],
    explain: 'The grid runs at 50 Hz. Small movements are normal.',
    lines: [{ name: 'Frequency', color: BLUE, read: (r) => r.hz }],
  },
];

export const PANELS = ['energy', 'peak', 'average', 'pf', 'chart', 'moment', 'phases', 'days', 'cost', 'hours'] as const;
export type PanelId = (typeof PANELS)[number];

export const panelTitle: Record<PanelId, string> = {
  energy: 'Energy used',
  peak: 'Highest demand',
  average: 'Average power',
  pf: 'Power factor',
  chart: 'Readings through the day',
  moment: 'At this moment',
  phases: 'Balance between phases',
  days: 'Average power by day',
  cost: 'What this energy costs',
  hours: 'Hour by hour',
};

export const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

const KEY = 'novacelik-dashboard-layout';

/** Accepts only a list of known panels without repeats. */
export function parseLayout(text: string | null): PanelId[] | null {
  try {
    const value: unknown = JSON.parse(text ?? 'null');
    if (!Array.isArray(value) || new Set(value).size !== value.length) return null;
    return value.every((id) => PANELS.includes(id)) ? value : null;
  } catch {
    return null;
  }
}

export function loadLayout() {
  try {
    return parseLayout(window.localStorage.getItem(KEY));
  } catch {
    return null; // Storage can be switched off.
  }
}

export function saveLayout(order: PanelId[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(order));
  } catch {
    // The layout simply lasts for this visit.
  }
}

/** The reading at a time of day, or null inside a recording gap. */
export function readingAt(readings: Reading[], t: number) {
  const nearest = readings.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
  return Math.abs(nearest.t - t) <= 10 ? nearest : null;
}

/** Furthest phase from the average of the three, as a percentage of that average. */
export function imbalance(r: Reading) {
  const phases = [r.i1, r.i2, r.i3];
  const mean = phases.reduce((a, b) => a + b, 0) / 3;
  return (Math.max(...phases.map((p) => Math.abs(p - mean))) / mean) * 100;
}
