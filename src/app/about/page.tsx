import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import PageTitle from '@/components/PageTitle';

export const metadata: Metadata = {
  title: 'About',
  description: 'NovaCelik is an energy efficiency company founded in 2023 and based in Don Mueang, Bangkok.',
};

const facts = [
  ['Founded', '2023'],
  ['Based in', 'Don Mueang, Bangkok'],
  ['Recognition', 'Smart Start-Up program, recognized by the Thailand Investment and Expat Services Center (TIESC)'],
  ['Focus', 'Energy efficiency for the industrial sector'],
  ['Works with', 'International business partners in energy efficiency and energy engineering'],
  ['Also helps with', 'Preparing for Thailand’s Climate Change Act'],
];

export default function AboutPage() {
  return (
    <>
      <PageTitle title="Energy engineers, based in Bangkok">
        <p>
          NovaCelik is Thailand’s first process-oriented industrial energy efficiency start-up. We start with how
          a site works, then make it work with less energy.
        </p>
      </PageTitle>
      <div className="relative h-[clamp(300px,50vw,720px)] overflow-hidden">
        <Image
          src="/images/wat-arun.jpg"
          alt="Wat Arun temple in Bangkok under a blue sky"
          fill
          priority
          sizes="100vw"
          className="drift object-cover object-[50%_60%]"
        />
      </div>
      <section className="band" aria-labelledby="facts-title">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <h2 id="facts-title">The company in brief</h2>
          <dl className="border-b border-line">
            {facts.map(([term, detail]) => (
              <div key={term} className="grid gap-1 border-t border-line py-4 sm:grid-cols-[10rem_1fr]">
                <dt className="text-ink-soft">{term}</dt>
                <dd className="font-medium">{detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section data-tone="dark" className="bg-cobalt py-20 text-white md:py-28">
        <div className="wrap grid gap-14 md:grid-cols-2 md:gap-20">
          <div>
            <h2>What we want to see</h2>
            <p className="mt-5 text-lg text-[#e6ecff]">
              Industry that runs on efficient, sustainable energy, with new ideas put to practical use.
            </p>
          </div>
          <div>
            <h2>What we do about it</h2>
            <p className="mt-5 text-lg text-[#e6ecff]">
              We build energy strategies around each site and its data, so companies cut costs without
              giving up production quality, comfort or safety.
            </p>
          </div>
        </div>
      </section>
      <section className="band">
        <div className="wrap flex flex-wrap items-center justify-between gap-6">
          <h2 className="max-w-[22ch]">Want to know what your site could save?</h2>
          <Link href="/contact" className="btn-primary">Contact us</Link>
        </div>
      </section>
    </>
  );
}
