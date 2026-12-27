import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import ContactForm from '@/components/ContactForm';

export const metadata: Metadata = {
  title: 'Request a demo',
  description: 'See how NovaCelik monitors and reduces energy use.',
};

export default function RequestDemoPage() {
  return (
    <div className="grid lg:grid-cols-[1fr_1.35fr]">
      <div className="relative h-56 lg:h-auto">
        <Image
          src="/images/bangkok-river.jpg"
          alt="Sunset over central Bangkok and the Chao Phraya river"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 42vw"
          className="object-cover object-[50%_62%]"
        />
      </div>
      <div className="px-5 py-14 sm:px-8 lg:max-w-[820px] lg:px-16 lg:py-20">
        <h1 className="rise text-[clamp(2.4rem,5vw,4.2rem)]">Request a demo</h1>
        <p className="mb-10 mt-4 max-w-[56ch] text-lg text-ink-soft">
          We will show you how we monitor a site and where savings usually hide. Want a look first?{' '}
          <Link href="/dashboard" className="link">Open the dashboard</Link>.
        </p>
        <ContactForm defaultSubject="Request a demo" />
      </div>
    </div>
  );
}
