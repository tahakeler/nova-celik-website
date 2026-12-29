'use client';

import { useState } from 'react';
import Image from 'next/image';

const sites = [
  {
    name: 'Factories',
    need: 'Lower energy cost for every unit you make, with the same product quality.',
    src: '/images/machine-engineer.jpg',
    alt: 'Engineer with ear protection working on a machine in a factory',
    focus: 'object-[62%_50%]',
  },
  {
    name: 'Commercial buildings',
    need: 'Offices, hospitals and universities that stay comfortable on less power.',
    src: '/images/office-towers.jpg',
    alt: 'Glass office towers seen from the street',
    focus: 'object-[55%_50%]',
  },
  {
    name: 'Power plants',
    need: 'More efficiency on the way from energy production to consumption.',
    src: '/images/solar-engineers.jpg',
    alt: 'Two engineers in safety harnesses standing among solar panels',
    focus: 'object-[58%_50%]',
  },
  {
    name: 'Homes',
    need: 'Smaller utility bills and more comfortable rooms.',
    src: '/images/home-energy.jpg',
    alt: 'Tablet on a living room table showing a home energy rating',
    focus: 'object-[50%_50%]',
  },
];

export default function SitePanels() {
  const [active, setActive] = useState(0);
  return (
    <section className="band" aria-labelledby="sites-title">
      <div className="wrap">
        <h2 id="sites-title">Where we work</h2>
        <ul className="mt-10 flex h-[640px] flex-col gap-2 md:h-[560px] md:flex-row md:gap-3">
          {sites.map((s, i) => {
            const on = i === active;
            return (
              <li
                key={s.name}
                style={{ flexGrow: on ? 5 : 1 }}
                className="relative min-h-0 min-w-0 basis-0 overflow-hidden rounded-xl bg-ink text-white transition-[flex-grow] duration-700 ease-[cubic-bezier(.22,1,.36,1)]"
              >
                <Image
                  src={s.src}
                  alt={s.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 66vw"
                  className={`object-cover ${s.focus}`}
                />
                <div
                  className={`absolute inset-0 transition-colors duration-500 ${on ? 'bg-transparent' : 'bg-ink/45'}`}
                />
                <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#0b1230f2] to-transparent" />
                <button
                  type="button"
                  aria-expanded={on}
                  onClick={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onPointerEnter={(event) => event.pointerType === 'mouse' && setActive(i)}
                  className="absolute inset-0 rounded-xl text-left focus-visible:outline-offset-[-6px]"
                >
                  <span
                    className={`absolute bottom-4 left-5 text-[clamp(1.35rem,2.2vw,1.9rem)] font-semibold leading-tight [font-stretch:112%] md:bottom-7 md:left-7 ${on ? 'right-5' : 'whitespace-nowrap md:[writing-mode:vertical-rl] md:rotate-180'}`}
                  >
                    {s.name}
                    {on && (
                      <span className="rise mt-2 block max-w-[40ch] text-lg font-normal leading-normal [font-stretch:100%]">
                        {s.need}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
