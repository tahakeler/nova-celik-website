'use client';

import { useState } from 'react';
import Link from 'next/link';
import ServiceCurve from '@/components/ServiceCurve';
import { services } from '@/data/services';

export default function ServiceExplorer() {
  const [active, setActive] = useState(services[0]);
  return (
    <section className="band" aria-labelledby="services-title">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="services-title" className="max-w-[18ch]">Six ways we bring your energy use down</h2>
          <p className="max-w-[36ch] text-lg text-ink-soft">
            Pick one and watch what it does to a day of electricity demand.
          </p>
        </div>
        <div className="mt-10 grid gap-x-16 gap-y-6 lg:mt-14 lg:grid-cols-[1fr_1.15fr]">
          <div className="sticky top-0 z-10 -mx-5 bg-white px-5 pb-3 pt-[84px] sm:mx-0 sm:px-0 lg:order-2 lg:top-28 lg:self-start lg:pt-0">
            <div className="mx-auto max-w-[420px] lg:max-w-none">
              <ServiceCurve id={active.id} label={active.curve} />
            </div>
          </div>
          <ul className="border-t border-ink">
            {services.map((s) => {
              const on = s.id === active.id;
              return (
                <li key={s.id} className="border-b border-line">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setActive(s)}
                    onPointerEnter={(event) => event.pointerType === 'mouse' && setActive(s)}
                    className={`block w-full py-5 text-left transition-colors duration-200 ${on ? 'text-cobalt' : 'hover:text-cobalt'}`}
                  >
                    <span className="block text-[clamp(1.35rem,2.2vw,1.75rem)] font-semibold leading-snug [font-stretch:112%]">
                      {s.title}
                    </span>
                    <span className="mt-1 block text-lg text-ink-soft">{s.short}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <Link href="/services" className="btn-line mt-10">What each service includes</Link>
      </div>
    </section>
  );
}
