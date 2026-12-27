import type { Metadata } from 'next';
import ContactDetails from '@/components/ContactDetails';
import ContactForm from '@/components/ContactForm';
import PageTitle from '@/components/PageTitle';

export const metadata: Metadata = { title: 'Contact', description: 'Email, call or message NovaCelik in Bangkok.' };

export default function ContactPage() {
  return (
    <>
      <PageTitle title="Talk to us about your site" />
      <div className="wrap grid gap-16 pb-24 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
        <ContactForm />
        <ContactDetails />
      </div>
    </>
  );
}
