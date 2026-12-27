'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ServiceCurve from '@/components/ServiceCurve';
import { services, type ServiceId } from '@/data/services';
import { useSeen } from '@/lib/motion';
import type { Factory } from '@/lib/scene/factory';

const effect: Record<ServiceId, string> = {
  consulting: 'A scan finds where the site wastes energy. Those spots glow orange.',
  hvac: 'The rooftop units slow down, and cool air still reaches every room.',
  renewables: 'Solar panels rise and cover part of the daytime demand.',
  monitoring: 'Sensors on every system report to one meter.',
  automation: 'The roof lifts. Lamps and machines wake only when a crate comes by.',
  compliance: 'Demand stays under the green limit all day.',
};

const key = [
  ['bg-cobalt', 'Used from the grid'],
  ['bg-[#ffc53d]', 'Covered by sun'],
  ['bg-[#a9d6a2]', 'Saved'],
];

export default function ServiceExplorer() {
  const [active, setActive] = useState(services[0]);
  const [mode, setMode] = useState<'wait' | '3d' | 'flat'>('wait');
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const factory = useRef<Factory | null>(null);
  const markers = useRef<Partial<Record<ServiceId, HTMLButtonElement | null>>>({});
  const near = useSeen(frame, '700px 0px 700px 0px');
  const current = useRef(active.id);

  useEffect(() => {
    if (!near) return;
    let gone = false;
    let resize: ResizeObserver | undefined;
    const start = async () => {
      const { canDraw3d } = await import('@/lib/scene/stage');
      if (gone || !canvas.current) return;
      if (!canDraw3d()) return setMode('flat');
      const { createFactory } = await import('@/lib/scene/factory');
      const surface = canvas.current;
      if (gone || !surface) return;
      const made = createFactory(surface, current.current, (id, x, y, visible) => {
        const node = markers.current[id];
        if (!node) return;
        node.style.transform = `translate(${x * surface.clientWidth}px, ${y * surface.clientHeight}px) translate(-50%, -50%)`;
        node.style.visibility = visible ? 'visible' : 'hidden';
      });
      factory.current = made;
      const place = () => (window.innerWidth >= 1024 ? made.shift(0.17, -0.02) : made.shift(0, 0));
      place();
      resize = new ResizeObserver(place);
      resize.observe(surface);
      setMode('3d');
    };
    start().catch(() => !gone && setMode('flat'));
    return () => {
      gone = true;
      resize?.disconnect();
      factory.current?.dispose();
      factory.current = null;
    };
  }, [near]);

  const pick = (id: ServiceId) => {
    const next = services.find((s) => s.id === id);
    if (!next || id === current.current) return;
    current.current = id;
    setActive(next);
    factory.current?.show(id);
  };

  return (
    <section
      className="relative overflow-hidden bg-[linear-gradient(#ffffff,#e3eaff_38%,#d3deff)] pb-14 pt-20 lg:min-h-[max(860px,100svh)] lg:pb-10 lg:pt-24"
      aria-labelledby="services-title"
    >
      <div className="wrap pointer-events-none relative z-10 !max-w-[1360px]">
        <h2 id="services-title" className="max-w-[13ch] text-[clamp(2.2rem,4.4vw,4rem)] leading-[1.03]">
          Six ways we bring your energy use down
        </h2>
        <p className="mt-4 max-w-[34ch] text-lg text-ink-soft">{mode === 'flat' ? 'Pick one and see what changes.' : 'Pick one and see what changes on the site. Drag to look around.'}</p>
      </div>

      <div ref={frame} className="relative mt-2 h-[min(108vw,480px)] lg:absolute lg:inset-0 lg:mt-0 lg:h-auto">
        <canvas
          ref={canvas}
          role="img"
          aria-label={`3D model of an industrial site. ${effect[active.id]}`}
          className={`absolute inset-0 h-full w-full cursor-grab touch-pan-y transition-opacity duration-700 lg:[mask-image:linear-gradient(to_right,transparent_27%,#000_40%)] active:cursor-grabbing ${mode === '3d' ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        />
        {mode === '3d' &&
          services.map((s) => (
            <button
              key={s.id}
              ref={(node) => {
                markers.current[s.id] = node;
              }}
              type="button"
              tabIndex={-1}
              aria-hidden
              onClick={() => pick(s.id)}
              className="group absolute left-0 top-0 hidden h-11 w-11 place-items-center lg:grid"
            >
              <span
                className={`block rounded-full border-[3px] border-white shadow-lg transition-[width,height,background-color] duration-300 ${s.id === active.id ? 'h-6 w-6 bg-[#ffc53d]' : 'h-4 w-4 bg-cobalt group-hover:h-6 group-hover:w-6'}`}
              />
              <span className="pointer-events-none absolute bottom-[42px] whitespace-nowrap rounded-full bg-ink px-3 py-1 text-[15px] text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                {s.title}
              </span>
            </button>
          ))}
        {mode === 'flat' && (
          <div className="mx-auto max-w-[560px] px-5 lg:absolute lg:right-16 lg:top-1/2 lg:w-[48%] lg:-translate-y-1/2">
            <ServiceCurve id={active.id} label={active.curve} />
          </div>
        )}
      </div>

      <div className="wrap relative z-10 !max-w-[1360px] lg:pointer-events-none">
        <ul className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5 py-2 sm:-mx-8 sm:px-8 lg:pointer-events-auto lg:mx-0 lg:mt-7 lg:block lg:w-[350px] lg:overflow-visible lg:p-0">
          {services.map((s) => {
            const on = s.id === active.id;
            return (
              <li key={s.id} className="shrink-0 lg:border-b lg:border-ink/15">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={(event) => {
                    pick(s.id);
                    event.currentTarget.scrollIntoView?.({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                  }}
                  className={`press min-h-[46px] whitespace-nowrap rounded-full px-4 text-left font-semibold transition-colors duration-200 lg:w-full lg:rounded-none lg:px-0 lg:py-2.5 lg:text-xl ${on ? 'bg-ink text-white lg:bg-transparent lg:text-cobalt' : 'bg-white/80 lg:bg-transparent lg:hover:text-cobalt'}`}
                >
                  {s.title}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 min-h-[9.5rem] max-w-[36ch] lg:pointer-events-auto lg:min-h-[8.5rem]">
          <p key={active.id} aria-live="polite" className="rise text-lg">
            {active.short} {mode !== 'flat' && effect[active.id]}
          </p>
          <Link href="/services" className="link mt-3 inline-block">What each service includes</Link>
        </div>
        {mode === '3d' && (
          <div className="mt-2 text-[15px] text-ink-soft lg:absolute lg:bottom-0 lg:right-8 lg:mt-0">
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {key.map(([color, text]) => (
                <li key={text} className="flex items-center gap-2">
                  <span className={`h-3 w-3 rounded-sm ${color}`} />
                  {text}
                </li>
              ))}
            </ul>
            <p className="mt-1">The front bars sketch one day, hour by hour. They are not measurements.</p>
          </div>
        )}
      </div>
    </section>
  );
}
