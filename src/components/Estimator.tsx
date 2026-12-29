'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { billAt, thb, yearlySaving } from '@/lib/estimate';
import { useTween } from '@/lib/motion';
import { useScene } from '@/lib/scene/useScene';

const coinNames = ['1,000,000', '100,000', '10,000', '1,000'];

export default function Estimator() {
  const [position, setPosition] = useState(44);
  const [cut, setCut] = useState(15);
  const bill = billAt(position);
  const target = useMemo(() => [yearlySaving(bill, cut)], [bill, cut]);
  const [shown] = useTween(target, 450);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const start = useRef(target[0]);
  const [coins, state] = useScene(
    canvas,
    async () => {
      const { createCoins } = await import('@/lib/scene/coins');
      return (surface) =>
        createCoins(surface, start.current, (i, x, y, show) => {
          const node = labels.current[i];
          if (!node) return;
          node.style.transform = `translate(${x * surface.clientWidth}px, ${y * surface.clientHeight}px) translate(-50%, 0)`;
          node.style.opacity = String(show);
        });
    },
    '0px 0px -120px 0px'
  );
  useEffect(() => {
    start.current = target[0];
    coins.current?.show(target[0]);
  }, [target, coins]);

  return (
    <section data-tone="dark" className="bg-cobalt py-20 text-white md:py-28" aria-labelledby="save-title">
      <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
        <div>
          <h2 id="save-title" className="max-w-[14ch]">What would a smaller bill be worth?</h2>
          <div className="mt-10 grid gap-9">
            <div>
              <div className="flex items-baseline justify-between gap-4">
                <label htmlFor="bill" className="text-lg">Electricity bill per month</label>
                <output htmlFor="bill" className="whitespace-nowrap text-xl font-semibold tabular-nums">{thb(bill)}</output>
              </div>
              <input
                id="bill"
                type="range"
                min={0}
                max={100}
                value={position}
                aria-valuetext={thb(bill)}
                onChange={(event) => setPosition(Number(event.target.value))}
                className="slide mt-3"
                style={{ ['--at' as string]: `${position}%` }}
              />
            </div>
            <div>
              <div className="flex items-baseline justify-between gap-4">
                <label htmlFor="cut" className="text-lg">If you used this much less</label>
                <output htmlFor="cut" className="text-xl font-semibold tabular-nums">{cut}%</output>
              </div>
              <input
                id="cut"
                type="range"
                min={1}
                max={40}
                value={cut}
                aria-valuetext={`${cut}%`}
                onChange={(event) => setCut(Number(event.target.value))}
                className="slide mt-3"
                style={{ ['--at' as string]: `${((cut - 1) / 39) * 100}%` }}
              />
            </div>
          </div>
        </div>
        <div className="flex flex-col justify-end">
          <div aria-hidden className={`relative -mx-5 mb-4 h-[270px] sm:h-[360px] lg:-mt-16 lg:mr-0 ${state === 'flat' ? 'hidden' : ''}`}>
            <canvas
              ref={canvas}
              className={`absolute inset-0 h-full w-full cursor-grab touch-pan-y transition-opacity duration-700 active:cursor-grabbing ${state === '3d' ? 'opacity-100' : 'opacity-0'}`}
            />
            {coinNames.map((name, i) => (
              <span
                key={name}
                ref={(node) => {
                  labels.current[i] = node;
                }}
                className="pointer-events-none absolute left-0 top-0 text-[13px] tabular-nums text-[#e6ecff] opacity-0 sm:text-[15px]"
              >
                {name}
              </span>
            ))}
          </div>
          <p className="text-xl">You would keep</p>
          <p className="mt-1 text-[clamp(3rem,8vw,6.6rem)] font-semibold leading-none tracking-[-0.035em] text-dusk tabular-nums">
            {Math.round(shown).toLocaleString('en-US')}
          </p>
          <p className="mt-3 text-xl">THB every year</p>
          <p className="mt-6 max-w-[50ch] text-[#e6ecff]">
            This is simple arithmetic, not a promise. An audit finds the percentage that is
            realistic for your site.
          </p>
          <Link href={`/contact?bill=${bill}&cut=${cut}`} className="btn-light mt-7 self-start">
            Ask us if this is realistic
          </Link>
        </div>
      </div>
    </section>
  );
}
