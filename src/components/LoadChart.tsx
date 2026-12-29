'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { clock } from '@/lib/meter';
import { useSeen } from '@/lib/motion';

export type Series = {
  name: string;
  color: string;
  points: { t: number; value: number }[];
  fill?: boolean;
  width?: number;
  /** Fades the line back without removing it. */
  dim?: boolean;
};

type Props = {
  readonly label: string;
  readonly series: Series[];
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  readonly ticks: number[];
  readonly digits?: number;
  readonly height?: number;
  readonly from?: number;
  readonly to?: number;
  readonly band?: { from: number; to: number; label: string };
  /** Hatches the space between the first two series inside the band. */
  readonly compare?: boolean;
  readonly limit?: { value: number; label: string };
  readonly initialTime: number;
  /** Set both to steer the reading line from outside. */
  readonly time?: number;
  readonly onTime?: (time: number) => void;
  readonly dark?: boolean;
};

const PAD = { top: 16, right: 12, bottom: 30, left: 46 };
const GAP_MINUTES = 20;

export default function LoadChart({
  label,
  series,
  unit,
  min,
  max,
  ticks,
  digits = 0,
  height: tall = 360,
  from = 0,
  to = 1440,
  band,
  compare = false,
  limit,
  initialTime,
  time: given,
  onTime,
  dark = false,
}: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(900);
  const height = width < 560 ? Math.min(tall, 270) : tall;
  const [own, setOwn] = useState(initialTime);
  const time = given ?? own;
  const setTime = onTime ?? setOwn;
  const gradient = useId();
  const seen = useSeen(box);

  useEffect(() => {
    const node = box.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setWidth(Math.max(280, node.clientWidth)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => setOwn(initialTime), [initialTime]);

  const x = (t: number) =>
    PAD.left + ((t - from) / (to - from)) * (width - PAD.left - PAD.right);
  const y = (value: number) =>
    PAD.top + (1 - (value - min) / (max - min)) * (height - PAD.top - PAD.bottom);

  // Recording gaps stay visible: a segment ends where readings stop.
  const segments = (points: Series['points']) => {
    const out: Series['points'][] = [];
    points.forEach((p, i) => {
      if (i === 0 || p.t - points[i - 1].t > GAP_MINUTES) out.push([]);
      out[out.length - 1].push(p);
    });
    return out;
  };
  const path = (points: Series['points']) =>
    points.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');

  const inBand = (points: Series['points']) =>
    band ? points.filter((p) => p.t >= band.from && p.t <= band.to) : [];
  const gap =
    band && series.length > 1
      ? `${path(inBand(series[0].points))}${path([...inBand(series[1].points)].reverse()).replace('M', 'L')}Z`
      : null;

  const readings = series.map((s) => {
    const nearest = s.points.reduce<Series['points'][number] | null>(
      (best, p) => (!best || Math.abs(p.t - time) < Math.abs(best.t - time) ? p : best),
      null
    );
    return { ...s, at: nearest && Math.abs(nearest.t - time) <= GAP_MINUTES ? nearest : null };
  });

  const move = (event: PointerEvent<SVGSVGElement>) => {
    const left = event.currentTarget.getBoundingClientRect().left;
    const share = (event.clientX - left - PAD.left) / (width - PAD.left - PAD.right);
    const next = from + Math.min(1, Math.max(0, share)) * (to - from);
    setTime(Math.min(to - 5, Math.round(next / 5) * 5));
  };
  const step = (event: KeyboardEvent) => {
    const jump = { ArrowLeft: -5, ArrowRight: 5, PageDown: -60, PageUp: 60 }[event.key];
    if (!jump) return;
    event.preventDefault();
    setTime(Math.min(to - 5, Math.max(from, time + jump)));
  };

  const valueText = (r: (typeof readings)[number]) =>
    r.at ? `${r.at.value.toFixed(digits)} ${unit}` : 'no reading';
  const grid = dark ? 'rgb(255 255 255 / .22)' : '#d5daea';
  const text = dark ? '#dbe5ff' : '#475170';
  const every = (to - from) / (width < 560 ? 4 : 8);

  return (
    <div>
      <dl className="mb-3 flex min-h-[28px] flex-wrap items-baseline gap-x-6 gap-y-1 text-base">
        <div>
          <dt className="sr-only">Time</dt>
          <dd className="font-semibold tabular-nums">{clock(time)}</dd>
        </div>
        {readings.map((r) => (
          <div key={r.name} className="flex items-baseline gap-2">
            <dt className="flex items-center gap-2">
              <span aria-hidden className="h-[3px] w-5 rounded" style={{ background: r.color }} />
              {r.name}
            </dt>
            <dd className="font-semibold tabular-nums">{valueText(r)}</dd>
          </div>
        ))}
      </dl>
      <div
        ref={box}
        role="slider"
        tabIndex={0}
        aria-label={`${label}. Use the left and right arrow keys to read values.`}
        aria-valuemin={from}
        aria-valuemax={to}
        aria-valuenow={time}
        aria-valuetext={`${clock(time)}: ${readings.map((r) => `${r.name} ${valueText(r)}`).join(', ')}`}
        onKeyDown={step}
        className="rounded"
      >
        <svg
          width="100%"
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block cursor-crosshair touch-pan-y select-none"
          onPointerMove={move}
          onPointerDown={move}
          aria-hidden
        >
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={series[0].color} stopOpacity=".34" />
              <stop offset="1" stopColor={series[0].color} stopOpacity=".04" />
            </linearGradient>
            <pattern id={`${gradient}-gap`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="2.4" height="7" fill={dark ? '#ffe08a' : '#b4470e'} />
            </pattern>
          </defs>
          {band && (
            <>
              <rect
                x={x(band.from)}
                width={x(band.to) - x(band.from)}
                y={PAD.top}
                height={height - PAD.top - PAD.bottom}
                fill={dark ? 'rgb(255 255 255 / .12)' : '#eef2ff'}
              />
              <text x={x(band.from) + 8} y={PAD.top + 18} fill={dark ? '#fff' : '#101a3a'} fontSize="14">
                {band.label}
              </text>
            </>
          )}
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} stroke={grid} />
              <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" fill={text} fontSize="13">
                {tick}
              </text>
            </g>
          ))}
          {Array.from({ length: Math.round((to - from) / every) + 1 }, (_, i) => from + i * every).map(
            (t, i, all) => (
              <text
                key={t}
                x={x(t)}
                y={height - 8}
                textAnchor={i === 0 ? 'start' : i === all.length - 1 ? 'end' : 'middle'}
                fill={text}
                fontSize="13"
              >
                {clock(t)}
              </text>
            )
          )}
          {gap && (
            <path
              d={gap}
              fill={`url(#${gradient}-gap)`}
              className="transition-opacity duration-500"
              opacity={compare ? 1 : 0}
            />
          )}
          <g
            className="transition-[clip-path] duration-[1600ms] ease-out"
            style={{ clipPath: `inset(-20px ${seen ? 0 : 100}% -20px 0)` }}
          >
            {series.map((s) =>
              segments(s.points).map((points) => (
                <g
                  key={`${s.name}-${points[0].t}`}
                  className="transition-opacity duration-500"
                  opacity={s.dim ? 0.14 : 1}
                >
                  {s.fill && (
                    <path
                      d={`${path(points)}L${x(points[points.length - 1].t)} ${y(min)}L${x(points[0].t)} ${y(min)}Z`}
                      fill={`url(#${gradient})`}
                    />
                  )}
                  <path
                    d={path(points)}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={s.width ?? 2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </g>
              ))
            )}
          </g>
          {limit && (
            <g>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(limit.value)}
                y2={y(limit.value)}
                stroke={dark ? '#fff' : '#101a3a'}
                strokeDasharray="6 5"
                strokeWidth="1.5"
              />
              <text
                x={width - PAD.right}
                y={y(limit.value) - 8}
                textAnchor="end"
                fill={dark ? '#fff' : '#101a3a'}
                fontSize="13"
              >
                {limit.label}
              </text>
            </g>
          )}
          <line
            x1={x(time)}
            x2={x(time)}
            y1={PAD.top + (band ? 28 : 0)}
            y2={height - PAD.bottom}
            stroke={dark ? '#fff' : '#101a3a'}
            strokeWidth="1"
          />
          {readings.map(
            (r) =>
              r.at &&
              !r.dim && (
                <circle
                  key={r.name}
                  cx={x(r.at.t)}
                  cy={y(r.at.value)}
                  r="5"
                  fill={r.color}
                  stroke={dark ? '#122f8f' : '#fff'}
                  strokeWidth="2"
                />
              )
          )}
        </svg>
      </div>
    </div>
  );
}
