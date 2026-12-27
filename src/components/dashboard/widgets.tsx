'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import SlideTabs from '@/components/SlideTabs';
import { imbalance, PHASES } from '@/lib/dashboard';
import { glide, measure, type Rects } from '@/lib/flip';
import { averageKw, blocks, clock, dayLabel, days, meter, type Day, type Reading } from '@/lib/meter';
import { useTween } from '@/lib/motion';

const quiet = 'text-[15px] leading-snug text-[#a9b7e0]';

type StatProps = {
  readonly value: number;
  readonly digits?: number;
  readonly unit?: string;
  readonly note: string;
  /** Hourly values for the small line underneath. */
  readonly trend: { t: number; value: number }[];
  readonly color?: string;
};

export function Stat({ value, digits = 0, unit, note, trend, color = '#7ea2ff' }: StatProps) {
  const target = useMemo(() => [value], [value]);
  const [shown] = useTween(target, 900);
  const top = Math.max(...trend.map((p) => p.value));
  const low = Math.min(...trend.map((p) => p.value));
  const line = trend
    .map((p, i) => `${i && p.t - trend[i - 1].t <= 60 ? 'L' : 'M'}${(p.t / 1380) * 100} ${28 - ((p.value - low) / (top - low || 1)) * 24}`)
    .join('');
  return (
    <>
      <p className="whitespace-nowrap text-[clamp(1.7rem,2.9vw,2.6rem)] font-semibold leading-none tracking-[-0.02em] tabular-nums">
        {shown.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}
        {unit && <span className="ml-1.5 text-[.5em] font-medium tracking-normal text-[#c3cff2]">{unit}</span>}
      </p>
      <p className={`mt-2 ${quiet}`}>{note}</p>
      <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="mt-auto h-10 w-full overflow-visible pt-2" aria-hidden>
        <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </>
  );
}

const DIAL = 140;
const arc = 'M 22 118 A 68 68 0 1 1 138 118';

export function Moment({ reading, time, peak }: { readonly reading: Reading | null; readonly time: number; readonly peak: number }) {
  const target = useMemo(() => [reading?.kw ?? 0], [reading]);
  const [kw] = useTween(target, 260);
  const share = Math.min(1, kw / DIAL);
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <div className="relative w-full max-w-[250px]">
        <svg viewBox="0 0 160 130" className="block w-full" aria-hidden>
          <path d={arc} pathLength={100} fill="none" stroke="#25326a" strokeWidth="13" strokeLinecap="round" />
          <path
            d={arc}
            pathLength={100}
            fill="none"
            stroke={kw > peak ? '#ffb27a' : '#ffe08a'}
            strokeWidth="13"
            strokeLinecap="round"
            strokeDasharray={`${share * 100} 200`}
            opacity={reading ? 1 : 0}
          />
        </svg>
        <p className="absolute inset-x-0 top-[40%] text-[2.7rem] font-semibold leading-none tracking-[-0.03em] tabular-nums">
          {reading ? kw.toFixed(0) : '–'}
          <span className="mt-1 block text-lg font-medium tracking-normal text-[#c3cff2]">{reading ? 'kW' : 'no reading'}</span>
        </p>
      </div>
      <p className="mt-1 text-xl font-semibold tabular-nums">{clock(time)}</p>
      <p className={`mt-1 ${quiet}`}>Move along the chart, or press play.</p>
    </div>
  );
}

export function Phases({ reading }: { readonly reading: Reading | null }) {
  const target = useMemo(() => PHASES.map((p) => (reading ? p.read(reading) : 0)), [reading]);
  const shown = useTween(target, 260);
  return (
    <div className="flex flex-1 flex-col justify-between gap-5">
      <dl className="mt-2 grid gap-4">
        {PHASES.map((p, i) => (
          <div key={p.name} className="grid grid-cols-[2rem_1fr_3.6rem] items-center gap-3">
            <dt className="font-semibold">{p.name}</dt>
            <dd className="order-last whitespace-nowrap text-right tabular-nums">{reading ? `${shown[i].toFixed(0)} A` : 'none'}</dd>
            <dd aria-hidden className="h-3 overflow-hidden rounded-full bg-[#25326a]">
              <span className="block h-full rounded-full" style={{ width: `${Math.min(100, shown[i] / 2.5)}%`, background: p.color }} />
            </dd>
          </div>
        ))}
      </dl>
      <p className={quiet}>
        {reading ? (
          <>
            The furthest phase is <strong className="text-white tabular-nums">{imbalance(reading).toFixed(0)}%</strong> away from
            the average. Closer to 0 is better.
          </>
        ) : (
          'No reading at this time.'
        )}
      </p>
    </div>
  );
}

const averages = days.map((d) => ({ day: d, kw: averageKw(meter[d]) }));
const highest = Math.max(...averages.map((a) => a.kw));

export function Days({ day, onPick }: { readonly day: Day; readonly onPick: (day: Day) => void }) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="mt-2 grid min-h-[170px] flex-1 grid-cols-4 gap-3">
        {averages.map((a) => (
          <button
            key={a.day}
            type="button"
            aria-label={`Show ${dayLabel(a.day)}, average ${a.kw.toFixed(0)} kW`}
            aria-current={a.day === day}
            onClick={() => onPick(a.day)}
            className="press group flex flex-col justify-end gap-1.5 rounded-lg text-center transition-[scale] duration-300"
          >
            <span className="font-semibold tabular-nums">{a.kw.toFixed(0)}</span>
            <span
              className="block rounded-md bg-[#3a4b92] transition-colors duration-300 group-hover:bg-[#5b86ff] group-aria-[current=true]:bg-[#ffe08a]"
              style={{ height: `${(a.kw / highest) * 120}px` }}
            />
            <span className="text-[15px] text-[#c3cff2]">{dayLabel(a.day).replace(' May', '')}</span>
          </button>
        ))}
      </div>
      <p className={`mt-3 ${quiet}`}>kW, May 2025. The first and last days are only partly recorded.</p>
    </div>
  );
}

export function Cost({ energy }: { readonly energy: number }) {
  const [rate, setRate] = useState('4');
  const price = Number.parseFloat(rate);
  const ok = Number.isFinite(price) && price >= 0;
  const target = useMemo(() => [ok ? energy * price : 0], [energy, price, ok]);
  const [shown] = useTween(target, 700);
  return (
    <div className="flex flex-1 flex-col justify-between gap-5">
      <p className="mt-2 text-[clamp(2.2rem,3.4vw,3rem)] font-semibold leading-none tracking-[-0.03em] text-dusk tabular-nums">
        {ok ? Math.round(shown).toLocaleString('en-US') : '–'}
        <span className="ml-2 text-lg font-medium tracking-normal text-[#c3cff2]">THB</span>
      </p>
      <div>
        <label htmlFor="price" className="flex items-center justify-between gap-3">
          Price per kWh
          <input
            id="price"
            inputMode="decimal"
            value={rate}
            onChange={(event) => setRate(event.target.value.replace(',', '.'))}
            className="h-11 w-24 rounded-lg bg-white px-3 text-center text-lg font-semibold text-ink"
          />
        </label>
        <p className={`mt-3 ${quiet}`}>For the recorded part of this day. 4 THB is an example, so use the price on your bill.</p>
      </div>
    </div>
  );
}

const HOURS = Array.from({ length: 24 }, (_, h) => h);

export function Hours({ readings }: { readonly readings: Reading[] }) {
  const [sort, setSort] = useState<'time' | 'power'>('time');
  const list = useRef<HTMLOListElement>(null);
  const before = useRef<Rects | null>(null);
  const byHour = useMemo(() => new Map(blocks(readings, 60).map((b) => [b.t / 60, b.kw])), [readings]);
  const busiest = Math.max(...byHour.values());
  const order = useMemo(
    () => (sort === 'time' ? HOURS : [...HOURS].sort((a, b) => (byHour.get(b) ?? -1) - (byHour.get(a) ?? -1))),
    [sort, byHour]
  );
  const target = useMemo(() => HOURS.map((h) => byHour.get(h) ?? 0), [byHour]);
  const shown = useTween(target, 700);

  useLayoutEffect(() => {
    if (before.current) glide(list.current, 'hour', before.current);
    before.current = null;
  }, [sort]);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className={quiet}>Average power in each hour. The busiest is orange.</p>
        <SlideTabs
          label="Order"
          options={[
            { id: 'time', label: 'By time' },
            { id: 'power', label: 'Highest first' },
          ]}
          value={sort}
          onChange={(next) => {
            before.current = measure(list.current, 'hour');
            setSort(next);
          }}
        />
      </div>
      <ol ref={list} className="grid gap-x-10 gap-y-1.5 sm:grid-flow-col sm:grid-cols-2 sm:[grid-template-rows:repeat(12,auto)] lg:grid-cols-3 lg:[grid-template-rows:repeat(8,auto)]">
        {order.map((h) => {
          const kw = byHour.get(h);
          return (
            <li
              key={h}
              data-flip="hour"
              data-key={h}
              className="grid grid-cols-[3.2rem_minmax(0,1fr)_4rem] items-center gap-3 tabular-nums"
            >
              <span className="text-[#c3cff2]">{clock(h * 60)}</span>
              <span className="h-3.5 rounded bg-[#1b2755]">
                <span
                  className="block h-full rounded transition-colors duration-300"
                  style={{ width: `${(shown[h] / 140) * 100}%`, background: kw === busiest ? '#ffb27a' : '#5b86ff' }}
                />
              </span>
              <span className="text-right">{kw === undefined ? 'none' : `${shown[h].toFixed(0)} kW`}</span>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** Runs the reading line through the day. Pressing pause or moving the line stops it where it is. */
export function useReplay(time: number, setTime: (t: number) => void, last: number) {
  const [playing, setPlaying] = useState(false);
  const now = useRef(time);
  useEffect(() => {
    now.current = time;
  }, [time]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const next = now.current + 5;
      if (next > last) setPlaying(false);
      else setTime(next);
    }, 70);
    return () => clearInterval(timer);
  }, [playing, last, setTime]);
  return { playing, setPlaying };
}
