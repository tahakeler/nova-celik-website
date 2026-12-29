'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ServiceCurve from '@/components/ServiceCurve';
import { services } from '@/data/services';
import { useScene } from '@/lib/scene/useScene';

/** One 3D site that stays in view and moves to each service as the visitor scrolls. */
export default function ServiceTour() {
  const [active, setActive] = useState(services[0].id);
  const canvas = useRef<HTMLCanvasElement>(null);
  const steps = useRef<HTMLDivElement>(null);
  const current = useRef(active);
  const [factory, mode] = useScene(
    canvas,
    async () => {
      const { createFactory } = await import('@/lib/scene/factory');
      return (surface) => createFactory(surface, current.current);
    },
    '200px 0px 200px 0px'
  );

  useEffect(() => {
    current.current = active;
    factory.current?.show(active);
  }, [active, factory]);

  useEffect(() => {
    const place = () => factory.current?.shift(window.innerWidth >= 1024 ? 0.19 : 0, 0);
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [factory, mode]);

  // The service crossing the reading line is the active one.
  useEffect(() => {
    if (!steps.current || typeof IntersectionObserver === 'undefined') return;
    const line = window.innerWidth >= 1024 ? '-50% 0px -50% 0px' : '-68% 0px -32% 0px';
    const watch = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((entry) => entry.isIntersecting);
        const found = services.find((s) => s.id === hit?.target.id);
        if (found) setActive(found.id);
      },
      { rootMargin: line }
    );
    steps.current.querySelectorAll('section').forEach((node) => watch.observe(node));
    return () => watch.disconnect();
  }, []);

  const flat = mode === 'flat';
  return (
    <div className="relative bg-[linear-gradient(#ffffff,#e6edff_12%,#d7e1ff)]">
      {!flat && (
        <div className="sticky top-0 z-10 h-[52svh] overflow-hidden bg-[linear-gradient(#ffffff,#dfe7ff_70%)] lg:h-screen lg:bg-none">
          <canvas
            ref={canvas}
            aria-hidden
            className={`absolute inset-0 h-full w-full cursor-grab touch-pan-y transition-opacity duration-700 active:cursor-grabbing lg:[mask-image:linear-gradient(to_right,transparent_32%,#000_48%)] ${mode === '3d' ? 'opacity-100' : 'opacity-0'}`}
          />
          <nav aria-label="Services on this page" className="absolute right-6 top-1/2 hidden -translate-y-1/2 lg:block">
            <ul className="glass rounded-full p-1.5">
              {services.map((s) => {
                const on = s.id === active;
                return (
                  <li key={s.id}>
                    <a href={`#${s.id}`} aria-current={on ? 'true' : undefined} aria-label={s.title} className="group relative grid h-10 w-8 place-items-center rounded-full">
                      <span className={`block w-2.5 rounded-full transition-[height,background-color] duration-500 ${on ? 'h-7 bg-cobalt' : 'h-2.5 bg-ink/35 group-hover:bg-ink'}`} />
                      <span aria-hidden className="pointer-events-none absolute right-11 whitespace-nowrap rounded-full bg-ink px-3 py-1 text-[15px] text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                        {s.title}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
          <p className="glass absolute bottom-5 right-6 hidden max-w-[56ch] rounded-2xl px-5 py-3 text-[15px] leading-snug lg:block">
            A model, not a real site. The front bars sketch one day, hour by hour: blue comes from
            the grid, yellow from the sun, green is saved.
          </p>
        </div>
      )}
      <div ref={steps} className={flat ? '' : 'lg:pointer-events-none lg:relative lg:z-20 lg:-mt-[100vh]'}>
        {services.map((s) => (
          <section
            key={s.id}
            id={s.id}
            aria-labelledby={`${s.id}-title`}
            className={`wrap !max-w-[1360px] scroll-mt-[54svh] lg:scroll-mt-0 ${flat ? 'grid gap-10 py-16 lg:grid-cols-2 lg:items-center' : 'flex min-h-[46svh] flex-col justify-start py-10 lg:min-h-screen lg:justify-center lg:py-24'}`}
          >
            <div className={`transition-opacity duration-500 lg:pointer-events-auto lg:max-w-[430px] ${flat || s.id === active ? '' : 'lg:opacity-25'}`}>
              <h2 id={`${s.id}-title`} className="text-[clamp(2rem,3.7vw,3.4rem)] leading-[1.04]">{s.title}</h2>
              <p className="mt-5 text-lg">{s.description}</p>
              <ul className="mt-6 grid gap-2 font-medium">
                {s.benefits.map((b) => (
                  <li key={b} className="flex gap-3">
                    <svg viewBox="0 0 20 20" className="mt-[5px] h-[18px] w-[18px] shrink-0" aria-hidden>
                      <path d="M3 10.5l4.5 4.5L17 5.5" fill="none" stroke="#267a1c" strokeWidth="2.6" />
                    </svg>
                    {b}
                  </li>
                ))}
              </ul>
              <Link href={`/contact?service=${s.id}`} className="btn-primary mt-8 inline-flex">Ask about this service</Link>
            </div>
            {flat && <ServiceCurve id={s.id} label={s.curve} />}
          </section>
        ))}
      </div>
    </div>
  );
}
