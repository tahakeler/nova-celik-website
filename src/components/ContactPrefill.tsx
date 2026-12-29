'use client';

import { useSearchParams } from 'next/navigation';
import ContactForm from '@/components/ContactForm';
import { services } from '@/data/services';
import { estimateMessage } from '@/lib/estimate';

/** Carries the savings figures, or the service the visitor was reading about, into the message. */
export default function ContactPrefill() {
  const query = useSearchParams();
  const service = services.find((s) => s.id === query.get('service'));
  const message =
    estimateMessage(query.get('bill'), query.get('cut')) ??
    (service && `We would like to know more about this service: ${service.title}.\n\nOur site: `);
  const subject = { consulting: 'Energy audit', monitoring: 'Energy monitoring' }[service?.id as string];
  return <ContactForm defaultMessage={message} defaultSubject={subject ?? (service ? 'Something else' : undefined)} />;
}
