'use client';

import { useSearchParams } from 'next/navigation';
import ContactForm from '@/components/ContactForm';
import { estimateMessage } from '@/lib/estimate';

/** Carries the figures from the savings sliders into the message. */
export default function ContactPrefill() {
  const query = useSearchParams();
  return <ContactForm defaultMessage={estimateMessage(query.get('bill'), query.get('cut'))} />;
}
