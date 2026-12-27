'use client';

import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { blocks, clock, dayLabel, days, meter } from '@/lib/meter';

const SLOTS = 96;
const ROW = 10;
const rows = days.map((day) => {
  const cells: (number | null)[] = Array(SLOTS).fill(null);
  blocks(meter[day], 15).forEach((b) => {
    cells[b.t / 15] = b.kw;
  });
  return { day, cells };
});

const stops = [
  [15, [38, 52, 110]],
  [55, [45, 92, 235]],
  [85, [148, 160, 235]],
  [115, [255, 224, 138]],
] as const;

function colour(kw: number) {
  if (kw <= stops[0][0]) return `rgb(${stops[0][1].join(' ')})`;
  for (let i = 1; i < stops.length; i++) {
    const [low, a] = stops[i - 1];
    const [high, b] = stops[i];
    if (kw <= high) {
      const share = (kw - low) / (high - low);
      return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * share)).join(' ')})`;
    }
  }
  return `rgb(${stops[3][1].join(' ')})`;
}

const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));

/** Four recorded days, one cell for every 15 minutes. */
export default function HeatStrip() {
  const [at, setAt] = useState({ row: 1, slot: 28 });
  const { day, cells } = rows[at.row];
  const kw = cells[at.slot];
  const reading = kw === null ? 'no reading' : `${kw.toFixed(0)} kW`;

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setAt({
      row: clamp(Math.floor(((event.clientY - box.top) / box.height) * rows.length), rows.length - 1),
      slot: clamp(Math.floor(((event.clientX - box.left) / box.width) * SLOTS), SLOTS - 1),
    });
  };
  const step = (event: KeyboardEvent) => {
    const jump = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[event.key];
    if (!jump) return;
    event.preventDefault();
    setAt((a) => ({ row: clamp(a.row + jump[0], rows.length - 1), slot: clamp(a.slot + jump[1], SLOTS - 1) }));
  };

  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-5 text-[clamp(1.4rem,2.6vw,2.1rem)] font-semibold tabular-nums">
        <span>
          {dayLabel(day)}, {clock(at.slot * 15)}
        </span>
        <span className="text-dusk">{reading}</span>
      </p>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Power over four recorded days. Left and right change the time, up and down change the day."
        aria-valuemin={0}
        aria-valuemax={rows.length * SLOTS - 1}
        aria-valuenow={at.row * SLOTS + at.slot}
        aria-valuetext={`${dayLabel(day)}, ${clock(at.slot * 15)}: ${reading}`}
        onKeyDown={step}
        onPointerMove={move}
        onPointerDown={move}
        className="mt-5 cursor-crosshair touch-pan-y"
      >
        <svg viewBox={`0 0 ${SLOTS} ${rows.length * ROW}`} preserveAspectRatio="none" className="block h-[220px] w-full md:h-[300px]" aria-hidden>
          {rows.map((r, row) =>
            r.cells.map((v, slot) =>
              v === null ? null : (
                <rect key={`${r.day}-${slot}`} x={slot} y={row * ROW} width="1.03" height={ROW - 0.5} fill={colour(v)} />
              )
            )
          )}
          <rect
            x={at.slot - 0.1}
            y={at.row * ROW - 0.2}
            width="1.2"
            height={ROW - 0.1}
            fill="none"
            stroke="#fff"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
      <div className="mt-3 flex justify-between text-[15px] tabular-nums text-[#c6cfe8]" aria-hidden>
        {['00:00', '06:00', '12:00', '18:00', '24:00'].map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      <p className="mt-4 text-[15px] text-[#c6cfe8]">
        Each row is a day, 26 to 29 May 2025. Dark blue is low power and yellow is high. Empty
        cells have no reading.
      </p>
    </div>
  );
}
