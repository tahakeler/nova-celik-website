'use client';

import { useEffect, useRef, useState } from 'react';
import LoadChart from '@/components/LoadChart';
import { averageKw, between, blocks, meter, type Day } from '@/lib/meter';

const FROM = 5 * 60;
const TO = 9 * 60;

const line = (day: Day) => blocks(meter[day], 15).map((b) => ({ t: b.t, value: b.kw }));
const lines = { quiet: line('2025-05-27'), busy: line('2025-05-28') };
const quiet = averageKw(between(meter['2025-05-27'], FROM, TO));
const busy = averageKw(between(meter['2025-05-28'], FROM, TO));
const extra = (busy - quiet) * ((TO - FROM) / 60);

/** The chart stays in view while three short passages explain it. */
export default function NightGap() {
  const [rate, setRate] = useState('4');
  const [step, setStep] = useState(0);
  const steps = useRef<HTMLDivElement>(null);
  const price = Number.parseFloat(rate);
  const cost = Number.isFinite(price) && price >= 0 ? extra * price : null;

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    // The line where a passage takes over: mid-screen, or below the chart on a phone.
    const line = window.innerWidth < 1024 ? '-68% 0px -30% 0px' : '-52% 0px -46% 0px';
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.step));
        }),
      { rootMargin: line }
    );
    steps.current?.querySelectorAll('[data-step]').forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  const passage = (n: number) =>
    `flex min-h-[62vh] flex-col justify-center lg:min-h-[78vh] transition-opacity duration-500 ${step === n ? '' : 'lg:opacity-40'}`;

  return (
    <section data-tone="dark" className="bg-ink pt-20 text-white md:pt-28" aria-labelledby="gap-title">
      <div className="wrap">
        <h2 id="gap-title" className="max-w-[16ch] text-[clamp(2.3rem,5.4vw,4.8rem)] leading-[1.02]">
          Same site, same hours, {(busy / quiet).toFixed(1)} times the power
        </h2>
        <div className="mt-10 grid lg:mt-4 lg:grid-cols-[1fr_1.9fr] lg:gap-16">
          <div className="sticky top-0 z-10 -mx-5 self-start bg-ink px-5 pb-4 pt-[84px] sm:-mx-8 sm:px-8 lg:order-2 lg:mx-0 lg:flex lg:h-screen lg:flex-col lg:justify-center lg:px-0">
            <LoadChart
              dark
              label="Power on 27 and 28 May 2025, in kilowatts"
              unit="kW"
              min={0}
              max={120}
              ticks={[0, 30, 60, 90, 120]}
              height={340}
              initialTime={7 * 60 + 30}
              band={{ from: FROM, to: TO, label: '05:00 to 09:00' }}
              compare={step === 2}
              series={[
                { name: '28 May', color: '#ffe08a', width: 2.75, points: lines.busy, dim: step === 0 },
                { name: '27 May', color: '#8df07a', width: 2.75, points: lines.quiet },
              ]}
            />
            <p className="mt-3 hidden text-[15px] text-[#c6cfe8] lg:block">
              One electricity meter, 15-minute averages. Breaks in the lines are gaps in the
              recording. Move across the chart to read it.
            </p>
          </div>
          <div ref={steps}>
            <div data-step="0" className={passage(0)}>
              <h3 className="text-[clamp(1.6rem,2.6vw,2.2rem)]">On Tuesday, the site rested</h3>
              <p className="mt-4 max-w-[38ch] text-lg text-[#d6def5]">
                From 5 to 9 in the morning on 27 May, the meter averaged{' '}
                <strong className="text-[#8df07a]">{quiet.toFixed(0)} kW</strong>. So we know
                how low this site can go.
              </p>
            </div>
            <div data-step="1" className={passage(1)}>
              <h3 className="text-[clamp(1.6rem,2.6vw,2.2rem)]">On Wednesday, it didn’t</h3>
              <p className="mt-4 max-w-[38ch] text-lg text-[#d6def5]">
                Same four hours, one day later:{' '}
                <strong className="text-dusk">{busy.toFixed(0)} kW</strong>. What stayed on? That is
                the question an energy audit answers.
              </p>
            </div>
            <div data-step="2" className={passage(2)}>
              <h3 className="text-[clamp(1.6rem,2.6vw,2.2rem)]">The difference has a price</h3>
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-3 text-xl font-medium">
                <label htmlFor="rate">At</label>
                <input
                  id="rate"
                  inputMode="decimal"
                  value={rate}
                  onChange={(event) => setRate(event.target.value.replace(',', '.'))}
                  className="h-12 w-20 rounded-lg border border-white bg-white px-3 text-center text-xl font-semibold text-ink"
                  aria-describedby="rate-note"
                />
                <p aria-live="polite" className="max-w-[30ch]">
                  THB per kWh, those extra {extra.toFixed(0)} kWh cost{' '}
                  {cost === null ? (
                    'an amount we can show once you enter a price'
                  ) : (
                    <strong className="font-bold text-dusk">
                      {Math.round(cost).toLocaleString('en-US')} THB in one morning
                    </strong>
                  )}
                  .
                </p>
              </div>
              <p id="rate-note" className="mt-4 max-w-[42ch] text-[15px] text-[#c6cfe8]">
                4 THB is only an example. Enter the price from your own bill.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
