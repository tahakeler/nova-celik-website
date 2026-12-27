import Image from 'next/image';
import Link from 'next/link';
import ContactDetails from '@/components/ContactDetails';
import NightGap from '@/components/NightGap';
import ServiceCurve from '@/components/ServiceCurve';
import { services } from '@/data/services';

const sites = [
  {
    name: 'Factories',
    need: 'Lower energy cost for every unit you make, with the same product quality.',
    src: '/images/machine-engineer.jpg',
    alt: 'Engineer with ear protection working on a machine in a factory',
    className: 'md:col-span-7',
  },
  {
    name: 'Commercial buildings',
    need: 'Offices, hospitals and universities that stay comfortable on less power.',
    src: '/images/office-towers.jpg',
    alt: 'Glass office towers seen from the street',
    className: 'md:col-span-5',
  },
  {
    name: 'Power plants',
    need: 'More efficiency on the way from energy production to consumption.',
    src: '/images/solar-engineers.jpg',
    alt: 'Two engineers in safety harnesses standing among solar panels',
    className: 'md:col-span-5',
  },
  {
    name: 'Homes',
    need: 'Smaller utility bills and more comfortable rooms.',
    src: '/images/home-energy.jpg',
    alt: 'Tablet on a living room table showing a home energy rating',
    className: 'md:col-span-7',
  },
];

const steps = [
  {
    title: 'Measure',
    text: 'We audit the site and read its meters, so the starting point is a number and not a guess.',
    curve: services[3],
  },
  {
    title: 'Improve',
    text: 'We put the changes in place, from HVAC tuning and automation to renewable supply.',
    curve: services[0],
  },
  {
    title: 'Keep watch',
    text: 'Monitoring stays on. If use creeps back up, it shows on the meter.',
    curve: services[5],
  },
];

export default function HomePage() {
  return (
    <>
      <section className="relative isolate flex min-h-[min(860px,calc(100svh-76px))] flex-col overflow-hidden">
        <Image
          src="/images/bangkok-dusk.jpg"
          alt="Bangkok at dusk, with lit office towers behind Lumphini Park"
          fill
          priority
          sizes="(max-width: 700px) 180vw, 100vw"
          className="-z-10 object-cover object-[38%_100%]"
        />
        <div className="wrap pb-[62vw] pt-12 sm:pb-80 md:pt-20">
          <h1 className="max-w-[15ch]">Use less energy. Keep everything running.</h1>
          <p className="mt-5 max-w-[44ch] text-xl leading-relaxed">
            NovaCelik finds and fixes wasted energy in factories, buildings and infrastructure
            across Thailand.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/request-demo" className="btn-primary">Request a demo</Link>
            <Link href="/services" className="btn-light">See our services</Link>
          </div>
        </div>
      </section>

      <section className="band" aria-label="Results so far">
        <div className="wrap">
          <p className="max-w-[29ch] text-[clamp(1.9rem,4.6vw,3.6rem)] font-semibold leading-[1.14] tracking-[-0.02em]">
            So far we have saved clients more than{' '}
            <span className="whitespace-nowrap">15 million THB</span> in energy and avoided over{' '}
            <span className="whitespace-nowrap">3,000 tons</span> of carbon.
          </p>
          <p className="mt-6 text-xl text-ink-soft">We have completed more than 15 energy audits.</p>
        </div>
      </section>

      <NightGap />

      <section className="band" aria-labelledby="services-title">
        <div className="wrap">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 id="services-title" className="max-w-[20ch]">Six ways we bring your energy use down</h2>
            <Link href="/services" className="link">What each service includes</Link>
          </div>
          <ul className="mt-10 border-t border-ink">
            {services.map((s) => (
              <li
                key={s.id}
                className="grid items-baseline gap-x-10 gap-y-1 border-b border-line py-5 md:grid-cols-[1fr_1fr]"
              >
                <h3 className="text-[clamp(1.35rem,2.4vw,1.8rem)]">{s.title}</h3>
                <p className="text-lg text-ink-soft">{s.short}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-dusk py-20 md:py-28" aria-labelledby="steps-title">
        <div className="wrap">
          <h2 id="steps-title">How we work with a site</h2>
          <ol className="mt-12 grid gap-12 md:grid-cols-3 md:gap-10">
            {steps.map((s) => (
              <li key={s.title}>
                <ServiceCurve id={s.curve.id} label={s.curve.curve} />
                <h3 className="mt-6 text-2xl">{s.title}</h3>
                <p className="mt-2">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band" aria-labelledby="sites-title">
        <div className="wrap">
          <h2 id="sites-title">Where we work</h2>
          <ul className="mt-10 grid gap-x-6 gap-y-10 md:grid-cols-12">
            {sites.map((s) => (
              <li key={s.name} className={s.className}>
                <div className="relative h-[clamp(230px,30vw,380px)] overflow-hidden rounded-xl">
                  <Image
                    src={s.src}
                    alt={s.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 58vw"
                    className="object-cover"
                  />
                </div>
                <h3 className="mt-4 text-2xl">{s.name}</h3>
                <p className="mt-1 max-w-[46ch] text-ink-soft">{s.need}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-ink py-20 text-white md:py-28" aria-labelledby="dash-title">
        <div className="wrap grid items-center gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <h2 id="dash-title" className="text-[clamp(2.2rem,5vw,4rem)]">Open the meter and look around</h2>
          <div>
            <p className="text-lg text-[#d6def5]">
              Our dashboard page holds four days of readings from a real site: power, current,
              voltage, power factor and frequency, every five minutes.
            </p>
            <Link href="/dashboard" className="btn-light mt-7">Open the dashboard</Link>
          </div>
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
        <div className="relative min-h-[300px] lg:min-h-[620px]">
          <Image
            src="/images/pipe-inspection.jpg"
            alt="Technician in a hard hat checking metal pipes with a handheld analyzer"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover object-[35%_50%]"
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
