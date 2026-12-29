import Image from 'next/image';
import Link from 'next/link';
import CityHero from '@/components/CityHero';
import ContactDetails from '@/components/ContactDetails';
import CountUp from '@/components/CountUp';
import Estimator from '@/components/Estimator';
import HeatStrip from '@/components/HeatStrip';
import NightGap from '@/components/NightGap';
import ProcessLine from '@/components/ProcessLine';
import ServiceExplorer from '@/components/ServiceExplorer';
import SitePanels from '@/components/SitePanels';

export default function HomePage() {
  return (
    <>
      <CityHero />

      <section className="band" aria-label="Results so far">
        <div className="wrap">
          <p className="max-w-[24ch] text-[clamp(2rem,5.6vw,5rem)] font-semibold leading-[1.08] tracking-[-0.03em]">
            So far we have saved clients more than{' '}
            <span className="whitespace-nowrap text-cobalt"><CountUp to={15} /> million THB</span> in
            energy and avoided over{' '}
            <span className="whitespace-nowrap text-leaf"><CountUp to={3000} /> tons</span> of carbon.
          </p>
          <p className="mt-8 text-xl text-ink-soft">
            We have completed more than 15 energy audits since 2023.
          </p>
        </div>
      </section>

      <NightGap />

      <ServiceExplorer />

      <ProcessLine />

      <SitePanels />

      <Estimator />

      <section data-tone="dark" className="bg-ink py-20 text-white md:py-28" aria-labelledby="dash-title">
        <div className="wrap">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <h2 id="dash-title" className="max-w-[14ch] text-[clamp(2.2rem,5vw,4.2rem)]">Four days of one site, at a glance</h2>
            <Link href="/dashboard" className="btn-light">Open the full dashboard</Link>
          </div>
          <HeatStrip />
        </div>
      </section>

      <section aria-labelledby="academy-title" className="grid lg:grid-cols-2">
        <div className="flex flex-col justify-center px-5 py-16 sm:px-8 lg:ml-auto lg:w-full lg:max-w-[620px] lg:py-24 lg:pr-16">
          <h2 id="academy-title">Efficiency Academy</h2>
          <p className="mt-5 text-lg text-ink-soft">
            We also teach what we do. Our training combines theory with practical examples, for
            companies, working professionals and students.
          </p>
          <ul className="mt-6 text-xl font-semibold">
            <li className="border-t border-line py-3">Hands-on workshops</li>
            <li className="border-t border-line py-3">Live demonstrations</li>
            <li className="border-y border-line py-3">Expert-led lectures</li>
          </ul>
          <Link href="/contact" className="btn-line mt-8 self-start">Ask about the Academy</Link>
        </div>
        <div className="relative min-h-[340px] overflow-hidden lg:min-h-[680px]">
          <Image
            src="/images/pipe-inspection.jpg"
            alt="Technician in a hard hat checking metal pipes with a handheld analyzer"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="drift object-cover object-[35%_50%]"
          />
        </div>
      </section>

      <section className="bg-cobalt-pale py-20 md:py-28" aria-labelledby="contact-title">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <div>
            <h2 id="contact-title">Tell us about your site</h2>
            <p className="mt-5 max-w-[46ch] text-lg">
              Send us what you run, where it is and what your energy costs worry you about. A recent
              electricity bill is a good start.
            </p>
            <Link href="/contact" className="btn-primary mt-7">Write a message</Link>
          </div>
          <ContactDetails />
        </div>
      </section>
    </>
  );
}
