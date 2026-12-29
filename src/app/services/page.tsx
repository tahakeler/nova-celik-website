import type { Metadata } from 'next';
import Link from 'next/link';
import PageTitle from '@/components/PageTitle';
import ServiceTour from '@/components/ServiceTour';

export const metadata: Metadata = {
  title: 'Services',
  description: 'Energy audits and consulting, HVAC optimization, renewables, monitoring, automation and compliance.',
};

export default function ServicesPage() {
  return (
    <>
      <PageTitle wide title="Services that show up on the meter">
        <p>Scroll through one site and see what each service changes.</p>
      </PageTitle>
      <ServiceTour />
      <section className="relative z-20 bg-dusk py-16 md:py-20">
        <div className="wrap flex flex-wrap items-center justify-between gap-6">
          <h2 className="max-w-[24ch]">Not sure which one you need? Start with an audit.</h2>
          <Link href="/contact" className="btn-primary">Ask for an audit</Link>
        </div>
      </section>
    </>
  );
}
