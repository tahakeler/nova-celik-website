import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About',
  description: 'NovaCelik is an energy efficiency company founded in 2023 and based in Don Mueang, Bangkok.',
};

export default function AboutPage() {
  return (
    <>
      <section data-tone="dark" className="relative isolate -mt-[76px] flex min-h-[max(560px,88svh)] items-end overflow-hidden bg-ink text-white">
        <Image
          src="/images/wat-arun.jpg"
          alt="Wat Arun temple in Bangkok under a blue sky"
          fill
          priority
          sizes="(max-width: 700px) 200vw, 100vw"
          className="drift -z-20 object-cover object-[50%_70%]"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(#101a3a80,#101a3a33_30%,#101a3ae6_88%)]" />
        <div className="wrap pb-14 pt-40 md:pb-20">
          <h1 className="rise max-w-[14ch] text-[clamp(2.7rem,6.8vw,6.4rem)] leading-[0.98] tracking-[-0.03em]">
            Energy engineers, based in Bangkok
          </h1>
          <p className="rise mt-6 max-w-[54ch] text-xl leading-relaxed [animation-delay:90ms]">
            NovaCelik is Thailand’s first process-oriented industrial energy efficiency start-up. We
            start with how a site works, then make it work with less energy.
          </p>
        </div>
      </section>
      <section className="band" aria-labelledby="facts-title">
        <div className="wrap">
          <h2 id="facts-title">The company in brief</h2>
          <dl className="mt-10 grid gap-4 md:grid-cols-6">
            <div className="flex min-h-[220px] flex-col justify-between rounded-3xl bg-dusk p-7 md:col-span-2">
              <dt className="text-lg">Founded</dt>
              <dd className="text-[clamp(4rem,8vw,6.5rem)] font-semibold leading-none tracking-[-0.04em]">2023</dd>
            </div>
            <div className="flex min-h-[220px] flex-col justify-between rounded-3xl bg-ink p-7 text-white md:col-span-4">
              <dt className="text-lg text-[#c6cfe8]">Recognition</dt>
              <dd className="max-w-[32ch] text-[clamp(1.4rem,2.5vw,2.1rem)] font-semibold leading-tight">
                Smart Start-Up program, recognized by the Thailand Investment and Expat Services Center (TIESC)
              </dd>
            </div>
            <div className="flex min-h-[200px] flex-col justify-between rounded-3xl bg-cobalt-pale p-7 md:col-span-3">
              <dt className="text-lg text-ink-soft">Based in</dt>
              <dd className="text-[clamp(1.6rem,3vw,2.6rem)] font-semibold leading-tight">Don Mueang, Bangkok</dd>
            </div>
            <div className="flex min-h-[200px] flex-col justify-between rounded-3xl bg-cobalt-pale p-7 md:col-span-3">
              <dt className="text-lg text-ink-soft">Focus</dt>
              <dd className="text-[clamp(1.6rem,3vw,2.6rem)] font-semibold leading-tight">Energy efficiency for the industrial sector</dd>
            </div>
            <div className="border-t border-line pt-5 md:col-span-3">
              <dt className="text-ink-soft">Works with</dt>
              <dd className="mt-1 max-w-[44ch] text-lg font-medium">International business partners in energy efficiency and energy engineering</dd>
            </div>
            <div className="border-t border-line pt-5 md:col-span-3">
              <dt className="text-ink-soft">Also helps with</dt>
              <dd className="mt-1 text-lg font-medium">Preparing for Thailand’s Climate Change Act</dd>
            </div>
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
