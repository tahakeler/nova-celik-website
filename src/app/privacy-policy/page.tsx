import type { Metadata } from 'next';
import PageTitle from '@/components/PageTitle';
import { company } from '@/lib/company';

export const metadata: Metadata = { title: 'Privacy policy' };

export default function PrivacyPage() {
  return (
    <>
      <PageTitle title="Privacy policy" />
      <div className="wrap max-w-page space-y-8 pb-24 text-lg [&_h2]:mb-2 [&_h2]:text-2xl [&_p]:max-w-[68ch]">
        <section>
          <h2>What this website collects</h2>
          <p>This website sets no cookies and uses no analytics or advertising trackers.</p>
        </section>
        <section>
          <h2>When you write to us</h2>
          <p>
            Our forms do not send anything to this website. They open a message in your own email app,
            and you decide whether to send it. If you do, we receive what you wrote and your email
            address.
          </p>
        </section>
        <section>
          <h2>Links to other services</h2>
          <p>
            WhatsApp, LINE, LinkedIn, Google Maps and news links lead to other companies’ services.
            Their own privacy policies apply there.
          </p>
        </section>
        <section>
          <h2>Questions</h2>
          <p>
            Email <a className="link" href={`mailto:${company.email}`}>{company.email}</a> to ask what we
            hold about you, or to have it corrected or deleted.
          </p>
        </section>
      </div>
    </>
  );
}
