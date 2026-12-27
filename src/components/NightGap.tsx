'use client';

import { useState } from 'react';
import LoadChart from '@/components/LoadChart';
import { averageKw, between, blocks, meter, type Day } from '@/lib/meter';

const FROM = 5 * 60;
const TO = 9 * 60;

const line = (day: Day) => blocks(meter[day], 15).map((b) => ({ t: b.t, value: b.kw }));

export default function NightGap() {
  const [rate, setRate] = useState('4');
  const quiet = averageKw(between(meter['2025-05-27'], FROM, TO));
  const busy = averageKw(between(meter['2025-05-28'], FROM, TO));
  const extra = (busy - quiet) * ((TO - FROM) / 60);
  const price = Number.parseFloat(rate);
  const cost = Number.isFinite(price) && price >= 0 ? extra * price : null;

  return (
    <section className="band bg-cobalt text-white" aria-labelledby="gap-title">
      <div className="wrap">
        <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16">
          <h2 id="gap-title">
            Same site, same hours, {(busy / quiet).toFixed(1)} times the power
          </h2>
          <p className="max-w-[56ch] text-[#e6ecff]">
            This is one electricity meter on two days in May 2025. From 5 to 9 in the morning it
            averaged {quiet.toFixed(0)} kW on the first day and {busy.toFixed(0)} kW on the next.
            What stayed on? That is the question an energy audit answers.
          </p>
        </div>
        <div className="mt-10">
          <LoadChart
            dark
            label="Power on 27 and 28 May 2025, in kilowatts"
            unit="kW"
            min={0}
            max={120}
            ticks={[0, 30, 60, 90, 120]}
            height={400}
            initialTime={7 * 60 + 30}
            band={{ from: FROM, to: TO, label: '05:00 to 09:00' }}
            series={[
              {
                name: '28 May',
                color: '#ffffff',
                fill: true,
                points: line('2025-05-28'),
              },
              {
                name: '27 May',
                color: '#8df07a',
                width: 2.75,
                points: line('2025-05-27'),
              },
            ]}
          />
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3 text-xl font-medium">
          <label htmlFor="rate">At</label>
          <input
            id="rate"
            inputMode="decimal"
            value={rate}
            onChange={(event) => setRate(event.target.value.replace(',', '.'))}
            className="h-12 w-20 rounded-lg border border-white bg-white px-3 text-center text-xl font-semibold text-ink"
            aria-describedby="rate-note"
          />
          <p aria-live="polite">
            THB per kWh, those extra {extra.toFixed(0)} kWh cost{' '}
            {cost === null ? (
              'an amount we can show once you enter a price'
            ) : (
              <strong className="font-bold text-[#8df07a]">
                {Math.round(cost).toLocaleString('en-US')} THB in one morning
              </strong>
            )}
            .
          </p>
        </div>
        <p id="rate-note" className="mt-3 text-[15px] text-[#dbe5ff]">
          4 THB is only an example. Enter the price from your own bill. The chart shows 15-minute
          averages, and breaks in the lines are gaps in the recording.
        </p>
      </div>
    </section>
  );
}
