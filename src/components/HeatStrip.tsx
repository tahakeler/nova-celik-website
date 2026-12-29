'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { heat } from '@/lib/heat';
import { blocks, clock, dayLabel, days, meter } from '@/lib/meter';
import { useScene } from '@/lib/scene/useScene';

const SLOTS = 48;
const SIZE = 1440 / SLOTS;
const ROW = 10;
const rows = days.map((day) => {
  const cells: (number | null)[] = Array(SLOTS).fill(null);
  blocks(meter[day], SIZE).forEach((b) => {
    cells[b.t / SIZE] = b.kw;
  });
  return { day, cells };
});

const rowsKw = rows.map((r) => r.cells);
const HOURS = [0, 12, 24, 36, 47];
const hourNames = ['00:00', '06:00', '12:00', '18:00', '24:00'];

/** Starts on the highest reading. */
const highest = rowsKw
  .flatMap((cells, row) => cells.map((kw, slot) => ({ row, slot, kw: kw ?? 0 })))
  .reduce((a, b) => (b.kw > a.kw ? b : a));

const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));

/** Four recorded days, one cell for every half hour. */
export default function HeatStrip() {
  const [at, setAt] = useState({ row: highest.row, slot: highest.slot });
  const [flat, setFlat] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const start = useRef(at);
  const [ridges, state] = useScene(
    canvas,
    async () => {
      const { createRidges } = await import('@/lib/scene/ridges');
      return (surface) =>
        createRidges(surface, rowsKw, HOURS, start.current, setAt, (i, x, y) => {
          const node = labels.current[i];
          if (node) node.style.transform = `translate(${x * surface.clientWidth}px, ${y * surface.clientHeight}px) translate(${i < rows.length ? '-100%' : '-50%'}, -50%)`;
        });
    },
    '-80px 0px -80px 0px'
  );
  const solid = state === '3d' && !flat;
  useEffect(() => ridges.current?.select(at), [at, ridges]);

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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="flex flex-wrap items-baseline gap-x-5 text-[clamp(1.4rem,2.6vw,2.1rem)] font-semibold tabular-nums">
          <span>
            {dayLabel(day)}, {clock(at.slot * SIZE)}
          </span>
          <span className="text-dusk">{reading}</span>
        </p>
        {state === '3d' && (
          <button type="button" className="btn-glass" onClick={() => setFlat(!flat)}>
            {solid ? 'Show flat chart' : 'Show in 3D'}
          </button>
        )}
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Power over four recorded days. Left and right change the time, up and down change the day."
        aria-valuemin={0}
        aria-valuemax={rows.length * SLOTS - 1}
        aria-valuenow={at.row * SLOTS + at.slot}
        aria-valuetext={`${dayLabel(day)}, ${clock(at.slot * SIZE)}: ${reading}`}
        onKeyDown={step}
        onPointerMove={solid ? undefined : move}
        onPointerDown={solid ? undefined : move}
        className="relative mt-5 h-[300px] touch-pan-y rounded-2xl md:h-[540px]"
      >
        <canvas
          ref={canvas}
          aria-hidden
          className={`absolute inset-0 h-full w-full cursor-grab touch-pan-y transition-opacity duration-500 active:cursor-grabbing ${solid ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        />
        <div aria-hidden className={`pointer-events-none absolute inset-0 text-[13px] tabular-nums text-[#c6cfe8] transition-opacity duration-500 md:text-[15px] ${solid ? 'opacity-100' : 'opacity-0'}`}>
          {[...rows.map((r) => dayLabel(r.day)), ...hourNames].map((name, i) => (
            <span
              key={name}
              ref={(node) => {
                labels.current[i] = node;
              }}
              className="absolute left-0 top-0 whitespace-nowrap"
            >
              {name}
            </span>
          ))}
        </div>
        <svg viewBox={`0 0 ${SLOTS} ${rows.length * ROW}`} preserveAspectRatio="none" className={`absolute inset-0 h-full w-full cursor-crosshair transition-opacity duration-500 ${solid ? 'pointer-events-none opacity-0' : 'opacity-100'}`} aria-hidden>
          {rows.map((r, row) =>
            r.cells.map((v, slot) =>
              v === null ? null : (
                <rect key={`${r.day}-${slot}`} x={slot} y={row * ROW} width="1.03" height={ROW - 0.5} fill={`rgb(${heat(v).join(' ')})`} />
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
      <div className={`mt-3 flex justify-between text-[15px] tabular-nums text-[#c6cfe8] ${solid ? 'invisible' : ''}`} aria-hidden>
        {hourNames.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      <p className="mt-4 text-[15px] text-[#c6cfe8]">
        Each row is a day, 26 to 29 May 2025, in half-hour averages. Blue is low power and yellow is high. Gaps
        have no reading.{solid && ' Drag to turn it, or pick a point on a ridge to read it.'}
      </p>
    </div>
  );
}
