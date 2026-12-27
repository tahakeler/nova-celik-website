import type { ServiceId } from '@/data/services';

const demand = 'M0 96C30 94 44 88 62 66S96 26 128 24s44 10 66 12 38 34 62 48 42 12 64 12';
const reduced = 'M0 104C30 103 48 98 66 82S100 56 128 54s46 4 66 7 38 22 62 32 42 11 64 11';

/** A small sketch of what each service does to a site's daily demand. */
export default function ServiceCurve({ id, label }: { readonly id: ServiceId; readonly label: string }) {
  const area = (d: string) => `${d}V120H0Z`;
  return (
    <figure>
      <svg viewBox="0 0 320 124" className="block w-full" role="img" aria-label={`Sketch: ${label}`}>
        <defs>
          <pattern id={`hatch-${id}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="2.4" height="6" fill="#267a1c" />
          </pattern>
          <clipPath id={`area-${id}`}>
            <path d={area(demand)} />
          </clipPath>
        </defs>
        {id === 'consulting' && (
          <>
            <path d={area(demand)} fill={`url(#hatch-${id})`} />
            <path d={area(reduced)} fill="#1d4ed8" stroke="#fff" strokeWidth="3" />
          </>
        )}
        {id === 'hvac' && (
          <>
            <path d={area(demand)} fill="#1d4ed8" />
            <path d="M84 0H232V52C196 62 120 62 84 52Z" fill="#fff" clipPath={`url(#area-${id})`} />
            <path d={demand} fill="none" stroke="#267a1c" strokeWidth="2.5" strokeDasharray="5 5" />
          </>
        )}
        {id === 'renewables' && (
          <>
            <path d={area(demand)} fill="#1d4ed8" />
            <path d="M72 120C100 118 112 62 158 58s60 60 88 62Z" fill="#ffe08a" />
          </>
        )}
        {id === 'monitoring' && (
          <>
            <path d={demand} fill="none" stroke="#1d4ed8" strokeWidth="3" />
            {[
              [4, 96], [36, 90], [62, 66], [92, 34], [128, 24], [162, 31], [194, 36], [226, 62], [256, 84], [286, 95], [316, 96],
            ].map(([cx, cy]) => (
              <g key={cx}>
                <line x1={cx} x2={cx} y1={cy} y2="120" stroke="#1d4ed8" strokeOpacity=".35" />
                <circle cx={cx} cy={cy} r="4.5" fill="#267a1c" />
              </g>
            ))}
          </>
        )}
        {id === 'automation' && (
          <>
            <path d="M0 104H56V72H92V34H150V58H176V34H228V80H262V104H320V120H0Z" fill="#1d4ed8" />
            <path d={demand} fill="none" stroke="#267a1c" strokeWidth="2.5" strokeDasharray="5 5" />
          </>
        )}
        {id === 'compliance' && (
          <>
            <path d={area(reduced)} fill="#1d4ed8" />
            <line x1="0" x2="320" y1="36" y2="36" stroke="#267a1c" strokeWidth="3" />
          </>
        )}
        <line x1="0" x2="320" y1="121" y2="121" stroke="#101a3a" strokeWidth="2" />
      </svg>
      <figcaption className="mt-3 text-[15px] text-ink-soft">{label}</figcaption>
    </figure>
  );
}
