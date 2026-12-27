'use client';

import { useId, useRef } from 'react';
import type { ServiceId } from '@/data/services';
import { demand, plainShape, POINTS, shapeOf, unpack } from '@/lib/curves';
import { useSeen, useTween } from '@/lib/motion';

const W = 640;
const H = 340;
const FLOOR = H - 34;
const x = (i: number) => (i / (POINTS - 1)) * W;
const y = (v: number) => FLOOR - (v / 112) * (FLOOR - 8);
const trace = (values: number[]) => values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
const area = (values: number[]) => `${trace(values)}L${W} ${FLOOR}L0 ${FLOOR}Z`;
const demandLine = trace(demand);
const demandArea = area(demand);

type Props = { readonly id: ServiceId; readonly label: string; readonly dark?: boolean };

/** A sketch of one day of demand that changes into what the service does to it. */
export default function ServiceCurve({ id, label, dark = false }: Props) {
  const box = useRef<HTMLElement>(null);
  const seen = useSeen(box);
  const hatch = useId();
  const shape = unpack(useTween(seen ? shapeOf[id] : plainShape, 900));
  const saved = dark ? '#8df07a' : '#267a1c';
  const use = dark ? '#5b86ff' : '#1d4ed8';
  const text = dark ? '#c6cfe8' : '#475170';

  return (
    <figure ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full overflow-visible" role="img" aria-label={`Sketch: ${label}`}>
        <defs>
          <pattern id={hatch} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="2.2" height="8" fill={saved} />
          </pattern>
        </defs>
        <path d={demandArea} fill={`url(#${hatch})`} />
        <path d={area(shape.use)} fill={dark ? '#101a3a' : '#fff'} />
        <path d={area(shape.use)} fill={use} />
        <path d={area(shape.solar)} fill="#ffe08a" />
        <path d={demandLine} fill="none" stroke={saved} strokeWidth="2.5" strokeDasharray="7 6" />
        <g opacity={shape.dots}>
          {demand.map((v, i) =>
            i % 3 === 0 ? (
              <circle key={i} cx={x(i)} cy={y(v)} r={7 * shape.dots} fill="#ffe08a" stroke="#101a3a" strokeWidth="2" />
            ) : null
          )}
        </g>
        <line
          x1="0"
          x2={W * shape.limit}
          y1={y(63)}
          y2={y(63)}
          stroke={dark ? '#ffe08a' : '#101a3a'}
          strokeWidth="3"
          opacity={shape.limit > 0.02 ? 1 : 0}
        />
        <line x1="0" x2={W} y1={FLOOR} y2={FLOOR} stroke={dark ? '#fff' : '#101a3a'} strokeWidth="2" />
        {['00:00', '06:00', '12:00', '18:00', '24:00'].map((t, i) => (
          <text key={t} x={(i / 4) * W} y={H - 6} fontSize="20" fill={text} textAnchor={i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}>
            {t}
          </text>
        ))}
      </svg>
      <figcaption className="mt-4 text-base" style={{ color: text }}>
        Sketch: {label.charAt(0).toLowerCase() + label.slice(1)}.
      </figcaption>
    </figure>
  );
}
