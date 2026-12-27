'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { createCity, type City } from '@/lib/citylight';
import { blocks, clock, meter } from '@/lib/meter';
import { prefersReducedMotion } from '@/lib/motion';

const line = blocks(meter['2025-05-28'], 15);
const REST = 18 * 60 + 50;
const LAST = 1435;
const TOP_KW = 130;
const INTRO_MS = 4200;

/** Nearest quarter-hour average, or null inside a recording gap. */
function powerAt(t: number) {
  const nearest = line.reduce((a, b) => (Math.abs(b.t + 7 - t) < Math.abs(a.t + 7 - t) ? b : a));
  return Math.abs(nearest.t + 7 - t) <= 15 ? nearest.kw : null;
}

function linePath() {
  return line
    .map((b, i) => {
      const jump = i === 0 || b.t - line[i - 1].t > 20;
      return `${jump ? 'M' : 'L'}${(((b.t + 7) / 1440) * 1000).toFixed(1)} ${(100 - (b.kw / TOP_KW) * 100).toFixed(1)}`;
    })
    .join('');
}
const path = linePath();

export default function CityHero() {
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const city = useRef<City | null>(null);
  const intro = useRef(0);
  const time = useRef(REST);
  const load = useRef(0.6);
  const look = useRef([0, 0]);
  const [t, setT] = useState(REST);
  const [ready, setReady] = useState(false);

  const kw = powerAt(t);

  useEffect(() => {
    const photo = holder.current?.querySelector('img');
    const surface = canvas.current;
    if (!photo || !surface) return;
    let gone = false;
    let resize: ResizeObserver | undefined;
    const mask = new window.Image();
    mask.src = '/images/bangkok-dusk-mask.jpg';

    Promise.all([photo.decode(), mask.decode()])
      .then(() => {
        if (gone) return;
        const made = createCity(surface, photo, mask, 0.38);
        if (!made) return;
        city.current = made;
        made.draw(time.current, load.current, look.current);
        setReady(true);
        resize = new ResizeObserver(() => made.draw(time.current, load.current, look.current));
        resize.observe(surface);
        if (prefersReducedMotion() || window.scrollY > 200) return;
        // The day plays once, then waits at dusk.
        const from = 4 * 60 + 30;
        const began = performance.now();
        intro.current = requestAnimationFrame(function tick(now) {
          const x = Math.min(1, Math.max(0, (now - began) / INTRO_MS));
          const eased = x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2;
          setT(Math.round(from + (REST - from) * eased));
          if (x < 1) intro.current = requestAnimationFrame(tick);
        });
      })
      .catch(() => undefined); // The plain photo stays in place.
    return () => {
      gone = true;
      cancelAnimationFrame(intro.current);
      resize?.disconnect();
      city.current?.dispose();
      city.current = null;
    };
  }, []);

  useEffect(() => {
    time.current = t;
    // Windows dim and brighten with the site's own reading.
    if (kw !== null) load.current = Math.min(1, Math.max(0, (kw - 30) / 90));
    city.current?.draw(t, load.current, look.current);
  }, [t, kw]);

  // The view follows the pointer sideways and moves in while scrolling.
  useEffect(() => {
    if (!ready || prefersReducedMotion()) return;
    const goal = [0, 0];
    let frame = 0;
    const tick = () => {
      const now = look.current;
      look.current = now.map((v, i) => v + (goal[i] - v) * 0.09);
      city.current?.draw(time.current, load.current, look.current);
      const moving = goal.some((g, i) => Math.abs(g - look.current[i]) > 0.002);
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (!frame && window.scrollY < window.innerHeight) frame = requestAnimationFrame(tick);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      goal[0] = (event.clientX / window.innerWidth) * 2 - 1;
      wake();
    };
    const scroll = () => {
      goal[1] = Math.min(1, window.scrollY / window.innerHeight);
      wake();
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', scroll);
    };
  }, [ready]);

  const reading = kw === null ? 'no reading' : `${kw.toFixed(0)} kW`;
  const left = `${(t / 1440) * 100}%`;

  return (
    <section data-tone="dark" className="relative isolate -mt-[76px] flex min-h-[max(640px,100svh)] flex-col justify-between overflow-hidden bg-ink text-white">
      <div ref={holder} className="absolute inset-0 -z-10">
        <Image
          src="/images/bangkok-dusk.jpg"
          alt="Bangkok at dusk, with lit office towers behind Lumphini Park"
          fill
          priority
          sizes="(max-width: 700px) 180vw, 100vw"
          className="object-cover object-[38%_100%]"
        />
        <div className="absolute inset-0 bg-[linear-gradient(#101a3ae0,#101a3a80_45%,transparent_65%,#0a1030d0)]" />
        <canvas
          ref={canvas}
          aria-hidden
          className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>

      <div className="wrap pt-[clamp(120px,19vh,200px)]">
        <h1 className="text-[clamp(2.7rem,6.6vw,6.4rem)] leading-[0.98] tracking-[-0.03em]">
          Use less energy.
          <br />
          Keep everything running.
        </h1>
        <p className="mt-6 max-w-[44ch] text-xl leading-relaxed">
          NovaCelik finds and fixes wasted energy in factories, buildings and infrastructure across
          Thailand.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/request-demo" className="btn-light">Request a demo</Link>
          <Link href="/services" className="btn-glass">See our services</Link>
        </div>
      </div>

      <div className="wrap pb-6 pt-24">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <p className="flex items-baseline gap-4 font-semibold tabular-nums">
            <span className="text-[clamp(2rem,3.6vw,3.2rem)] leading-none">{clock(t)}</span>
            <span className="text-[clamp(2rem,3.6vw,3.2rem)] leading-none text-dusk">{reading}</span>
          </p>
          <label htmlFor="city-time" className="max-w-[46ch] text-base leading-snug text-[#e3e9ff]">
            Drag through 28 May 2025. The line is the power one real site used that day.
          </label>
        </div>
        <div className="relative mt-3 h-[92px]">
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
            <path d={path} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            <path
              d={path}
              fill="none"
              stroke="#ffe08a"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              style={{ clipPath: `inset(-10px ${100 - (t / 1440) * 100}% -10px 0)` }}
            />
          </svg>
          <input
            id="city-time"
            type="range"
            min={0}
            max={LAST}
            step={5}
            value={t}
            aria-valuetext={`${clock(t)}, ${reading}`}
            onPointerDown={() => cancelAnimationFrame(intro.current)}
            onChange={(event) => {
              cancelAnimationFrame(intro.current);
              setT(Number(event.target.value));
            }}
            className="scrub peer absolute inset-0 h-full w-full"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-1 -top-1 w-[2px] -translate-x-1/2 rounded bg-white peer-focus-visible:w-[4px] peer-focus-visible:[&>span]:ring-4 peer-focus-visible:[&>span]:ring-dusk"
            style={{ left }}
          >
            <span className="absolute -bottom-3 left-1/2 grid h-7 w-11 -translate-x-1/2 place-items-center rounded-full bg-white shadow-lg">
              <svg viewBox="0 0 24 10" className="w-6" fill="none" stroke="#101a3a" strokeWidth="2">
                <path d="M6 1 2 5l4 4M18 1l4 4-4 4" />
              </svg>
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
