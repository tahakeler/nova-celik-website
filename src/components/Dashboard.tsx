'use client';

import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import LoadChart, { type Series } from '@/components/LoadChart';
import { between, blocks, clock, dayLabel, days, meter, summary, toCsv, type Day, type Reading } from '@/lib/meter';

type View = {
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

const views: View[] = [
  {
    id: 'demand',
    label: 'Power',
    unit: 'kW',
    digits: 0,
    min: 0,
    max: 160,
    ticks: [0, 40, 80, 120, 160],
    explain: 'How much power the site draws. Look for load that never switches off, and for short peaks.',
    lines: [{ name: 'Power', color: '#1d4ed8', read: (r) => r.kw, fill: true }],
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
    lines: [
      { name: 'L1', color: '#1d4ed8', read: (r) => r.i1 },
      { name: 'L2', color: '#267a1c', read: (r) => r.i2 },
      { name: 'L3', color: '#b4470e', read: (r) => r.i3 },
    ],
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
    lines: [{ name: 'Power factor', color: '#1d4ed8', read: (r) => r.kw / r.kva }],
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
    lines: [{ name: 'Voltage', color: '#1d4ed8', read: (r) => r.v }],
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
    lines: [{ name: 'Frequency', color: '#1d4ed8', read: (r) => r.hz }],
  },
];

export default function Dashboard() {
  const [day, setDay] = useState<Day>('2025-05-28');
  const [viewId, setViewId] = useState('demand');
  const readings = meter[day];
  const view = views.find((v) => v.id === viewId) ?? views[0];
  const facts = useMemo(() => summary(readings), [readings]);
  const hours = useMemo(() => blocks(readings, 60), [readings]);
  const busiest = Math.max(...hours.map((h) => h.kw));

  const series: Series[] = useMemo(
    () =>
      view.lines.map((l) => ({
        name: l.name,
        color: l.color,
        fill: l.fill,
        points: readings.map((r) => ({ t: r.t, value: l.read(r) })),
      })),
    [readings, view]
  );

  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(readings)], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `novacelik-meter-${day}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const cards = [
    { label: 'Energy used', value: `${Math.round(facts.energy).toLocaleString('en-US')} kWh`, note: `${clock(facts.from)} to ${clock(facts.to)}` },
    { label: 'Highest demand', value: `${facts.peak.kw.toFixed(0)} kW`, note: `15-minute average at ${clock(facts.peak.t)}` },
    { label: 'Average power', value: `${facts.average.toFixed(0)} kW`, note: `${Math.round(facts.loadFactor * 100)}% of the highest demand` },
    { label: 'Power factor', value: facts.powerFactor.toFixed(2), note: 'Closer to 1 is better' },
  ];

  const choice =
    'min-h-[44px] rounded-lg px-4 text-base font-medium transition-colors aria-pressed:bg-ink aria-pressed:text-white hover:bg-cobalt-pale aria-pressed:hover:bg-ink';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Day" className="-ml-1 flex flex-wrap gap-1">
          {days.map((d) => (
            <button key={d} type="button" aria-pressed={d === day} className={choice} onClick={() => setDay(d)}>
              {dayLabel(d)}
            </button>
          ))}
        </div>
        {process.env.NEXT_PUBLIC_PREVIEW !== '1' && (
          <button type="button" onClick={download} className="btn-line">
            <Download size={18} aria-hidden /> Download CSV
          </button>
        )}
      </div>

      <dl className="mt-6 grid grid-cols-2 border-y border-line lg:grid-cols-4">
        {cards.map((c, i) => (
          <div
            key={c.label}
            className={`py-5 pr-4 ${i % 2 ? 'border-l border-line pl-4 sm:pl-6' : ''} ${i > 1 ? 'border-t border-line lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l lg:pl-6' : ''}`}
          >
            <dt className="text-ink-soft">{c.label}</dt>
            <dd className="text-[clamp(1.5rem,3vw,2.2rem)] font-semibold leading-tight tabular-nums">{c.value}</dd>
            <dd className="mt-1 text-[15px] leading-snug text-ink-soft">{c.note}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex flex-wrap gap-1" role="group" aria-label="Measurement">
        {views.map((v) => (
          <button key={v.id} type="button" aria-pressed={v.id === view.id} className={choice} onClick={() => setViewId(v.id)}>
            {v.label}
          </button>
        ))}
      </div>
      <p className="mb-6 mt-4 max-w-[70ch] text-ink-soft">{view.explain}</p>
      <LoadChart
        key={`${day}-${view.id}`}
        label={`${view.label} on ${dayLabel(day)} 2025`}
        series={series}
        unit={view.unit}
        digits={view.digits}
        min={view.min}
        max={view.max}
        ticks={view.ticks}
        initialTime={facts.peak.t}
      />

      <h2 className="mt-16 text-[1.7rem]">Average power, hour by hour</h2>
      <p className="mt-2 text-ink-soft">
        The busiest hour is in orange. Hours without a bar have no readings.
      </p>
      <ol className="mt-6 grid gap-x-10 gap-y-1 sm:grid-cols-2 lg:grid-flow-col lg:grid-rows-8 lg:[grid-template-columns:repeat(3,minmax(0,1fr))]">
        {Array.from({ length: 24 }, (_, h) => {
          const has = between(readings, h * 60, h * 60 + 60).length > 0;
          const kw = hours.find((b) => b.t === h * 60)?.kw ?? 0;
          return (
            <li key={h} className="grid grid-cols-[3.4rem_minmax(0,1fr)_4rem] items-center gap-3 tabular-nums">
              <span>{clock(h * 60)}</span>
              <span className="h-3">
                {has && (
                  <span
                    className="block h-3 rounded-sm"
                    style={{ width: `${(kw / busiest) * 100}%`, background: kw === busiest ? '#b4470e' : '#1d4ed8' }}
                  />
                )}
              </span>
              <span className="text-right">{has ? `${kw.toFixed(0)} kW` : 'none'}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
