import type { Metadata } from 'next';
import { Plus } from 'lucide-react';
import ContactDetails from '@/components/ContactDetails';
import PageTitle from '@/components/PageTitle';
import { faq } from '@/data/faq';

export const metadata: Metadata = { title: 'FAQ', description: 'Common questions about NovaCelik and its services.' };

export default function FaqPage() {
  return (
    <>
      <PageTitle title="Questions people ask us" />
      <div className="wrap grid gap-16 pb-24 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
        <div className="border-b border-line">
          {faq.map(({ q, a }, i) => (
            <details key={q} open={i === 0} className="group border-t border-line">
              <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-6 py-4 text-xl font-semibold hover:text-cobalt">
                {q}
                <Plus aria-hidden className="shrink-0 transition-transform group-open:rotate-45" />
              </summary>
              <p className="max-w-[62ch] pb-6 text-lg text-ink-soft">{a}</p>
            </details>
          ))}
        </div>
        <aside aria-labelledby="ask-title">
          <h2 id="ask-title" className="mb-5 text-2xl">Ask us directly</h2>
          <ContactDetails />
        </aside>
      </div>
    </>
  );
}
