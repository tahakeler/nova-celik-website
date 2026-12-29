import type { Metadata } from 'next';
import Image from 'next/image';
import { Suspense } from 'react';
import ContactDetails from '@/components/ContactDetails';
import ContactForm from '@/components/ContactForm';
import ContactPrefill from '@/components/ContactPrefill';
import PageTitle from '@/components/PageTitle';

export const metadata: Metadata = { title: 'Contact', description: 'Email, call or message NovaCelik in Bangkok.' };

export default function ContactPage() {
  return (
    <>
      <PageTitle title="Talk to us about your site" />
      <div className="wrap grid items-start gap-14 pb-24 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <Suspense fallback={<ContactForm />}>
          <ContactPrefill />
        </Suspense>
        <aside className="overflow-hidden rounded-3xl bg-cobalt-pale">
          <div className="relative h-64">
            <Image
              src="/images/bangkok-river.jpg"
              alt="Sunset over central Bangkok and the Chao Phraya river"
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover object-[50%_88%]"
            />
          </div>
          <div className="p-6 sm:p-8">
            <ContactDetails />
          </div>
        </aside>
      </div>
    </>
  );
}
