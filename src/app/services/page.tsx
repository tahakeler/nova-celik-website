import type { Metadata } from 'next';
import Link from 'next/link';
import PageTitle from '@/components/PageTitle';
import ServiceCurve from '@/components/ServiceCurve';
import { services } from '@/data/services';

export const metadata: Metadata = {
  title: 'Services',
  description: 'Energy audits and consulting, HVAC optimization, renewables, monitoring, automation and compliance.',
};

export default function ServicesPage() {
  return (
    <>
      <PageTitle title="Services that show up on the meter">
        <p>Each sketch below shows a day of electricity demand, and what the service does to it.</p>
      </PageTitle>
      <div className="wrap pb-20 md:pb-28">
        {services.map((s) => (
          <section
            key={s.id}
            id={s.id}
            aria-labelledby={`${s.id}-title`}
            className="grid gap-8 border-t border-ink py-12 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-20 md:py-24"
          >
            <ServiceCurve id={s.id} label={s.curve} />
            <div>
              <h2 id={`${s.id}-title`} className="text-[clamp(1.9rem,3.6vw,3rem)]">{s.title}</h2>
              <p className="mt-4 max-w-[58ch] text-lg">{s.description}</p>
              <ul className="mt-6 grid gap-x-8 gap-y-2 font-medium sm:grid-cols-2">
                {s.benefits.map((b) => (
                  <li key={b} className="flex gap-3">
                    <svg viewBox="0 0 20 20" className="mt-[5px] h-[18px] w-[18px] shrink-0" aria-hidden>
                      <path d="M3 10.5l4.5 4.5L17 5.5" fill="none" stroke="#267a1c" strokeWidth="2.6" />
                    </svg>
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>
      <section className="bg-dusk py-16 md:py-20">
        <div className="wrap flex flex-wrap items-center justify-between gap-6">
          <h2 className="max-w-[24ch]">Not sure which one you need? Start with an audit.</h2>
          <Link href="/contact" className="btn-primary">Ask for an audit</Link>
        </div>
      </section>
    </>
  );
}
