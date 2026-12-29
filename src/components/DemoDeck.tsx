'use client';

import { useRef, type PointerEvent } from 'react';
import { blocks, meter, summary } from '@/lib/meter';

const day = meter['2025-05-28'];
const totals = summary(day);
const points = blocks(day, 30);
const W = 600;
const H = 220;
const TOP = 120;
const spot = (t: number, kw: number) => [(t / 1440) * W, H - (kw / TOP) * H];
/** Separate runs, so that gaps in the recording stay open. */
const runs = points.reduce<[number, number][][]>((all, b, i) => {
  if (i === 0 || b.t - points[i - 1].t > 30) all.push([]);
  all[all.length - 1].push(spot(b.t + 15, b.kw) as [number, number]);
  return all;
}, []);
const line = runs.map((run) => run.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')).join('');
const fill = runs
  .map((run) => `M${run[0][0].toFixed(1)} ${H}${run.map(([x, y]) => `L${x.toFixed(1)} ${y.toFixed(1)}`).join('')}L${run[run.length - 1][0].toFixed(1)} ${H}Z`)
  .join('');
const mean = (key: 'i1' | 'i2' | 'i3') => day.reduce((sum, r) => sum + r[key], 0) / day.length;
const phases = [mean('i1'), mean('i2'), mean('i3')];
const most = Math.max(...phases);

/** The real dashboard's readings on layers that float apart and lean towards the pointer. */
export default function DemoDeck() {
  const deck = useRef<HTMLDivElement>(null);
  const lean = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    deck.current?.style.setProperty('--turn', `${((event.clientX - box.left) / box.width - 0.5) * 24}deg`);
    deck.current?.style.setProperty('--tip', `${((event.clientY - box.top) / box.height - 0.5) * -16}deg`);
  };
  const rest = () => {
    deck.current?.style.removeProperty('--turn');
    deck.current?.style.removeProperty('--tip');
  };
  const card = 'absolute rounded-2xl bg-[#1b2a5e] p-5 shadow-[0_30px_50px_-18px_rgb(4_8_28/.75)] ring-1 ring-white/10';

  return (
    <div onPointerMove={lean} onPointerLeave={rest} className="grid place-items-center px-4 py-10 [perspective:1300px]">
      <div
        ref={deck}
        role="img"
        aria-label={`Dashboard for 28 May 2025: highest demand ${totals.peak.kw.toFixed(0)} kilowatts, average ${totals.average.toFixed(0)} kilowatts.`}
        className="deck relative aspect-[1/1.02] w-full max-w-[460px] text-white"
      >
        <div className="absolute inset-x-0 top-[17%] h-[60%] rounded-3xl bg-[#121c42] p-5 shadow-2xl ring-1 ring-white/10 sm:p-6">
          <p className="text-[15px] text-[#c6cfe8]">Power on 28 May 2025</p>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-3 h-[68%] w-full overflow-visible" aria-hidden>
            <defs>
              <linearGradient id="deck-fill" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#5b86ff" stopOpacity=".65" />
                <stop offset="1" stopColor="#5b86ff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={fill} fill="url(#deck-fill)" />
            <path d={line} fill="none" stroke="#9db8ff" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
          <div className="mt-2 flex justify-between text-[13px] tabular-nums text-[#c6cfe8]" aria-hidden>
            {['00:00', '12:00', '24:00'].map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </div>
        <div className={`${card} -left-2 top-0 [transform:translateZ(90px)] sm:-left-6`}>
          <p className="text-[15px] text-[#c6cfe8]">Highest demand</p>
          <p className="mt-1 text-4xl font-semibold tabular-nums text-dusk">
            {totals.peak.kw.toFixed(0)} <span className="text-xl">kW</span>
          </p>
        </div>
        <div className={`${card} -right-2 bottom-0 w-[56%] [transform:translateZ(130px)] sm:-right-6`}>
          <p className="mb-3 text-[15px] text-[#c6cfe8]">Current in each phase</p>
          {phases.map((amps, i) => (
            <div key={i} className="mt-2 flex items-center gap-3 text-[13px] tabular-nums">
              <span>L{i + 1}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <span className={`block h-full rounded-full ${['bg-[#5b86ff]', 'bg-[#8df07a]', 'bg-[#ffb27a]'][i]}`} style={{ width: `${(amps / most) * 100}%` }} />
              </span>
              <span>{amps.toFixed(0)} A</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
