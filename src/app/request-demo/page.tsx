import type { Metadata } from 'next';
import Link from 'next/link';
import ContactForm from '@/components/ContactForm';
import DemoDeck from '@/components/DemoDeck';

export const metadata: Metadata = {
  title: 'Request a demo',
  description: 'See how NovaCelik monitors and reduces energy use.',
};

export default function RequestDemoPage() {
  return (
    <div data-tone="dark" className="-mt-[76px] overflow-hidden bg-[#0a1230] bg-[radial-gradient(circle_at_24%_62%,#2348c4,#0a1230_62%)] text-white">
      <div className="wrap grid gap-x-16 gap-y-10 pb-20 pt-32 lg:grid-cols-[1fr_1.08fr] lg:grid-rows-[auto_1fr] lg:pt-36">
        <div>
          <h1 className="rise text-[clamp(2.7rem,6vw,5.4rem)] leading-[0.98] tracking-[-0.03em]">Request a demo</h1>
          <p className="mt-6 max-w-[44ch] text-lg text-[#dfe6ff]">
            We will show you how we monitor a site and where savings usually hide. Want a look first?{' '}
            <Link href="/dashboard" className="font-semibold underline underline-offset-4">Open the dashboard</Link>.
          </p>
        </div>
        <div className="rounded-3xl bg-white p-6 text-ink shadow-2xl sm:p-9 lg:row-span-2 lg:self-start">
          <ContactForm defaultSubject="Request a demo" />
        </div>
        <DemoDeck />
      </div>
    </div>
  );
}
