import { company } from '@/lib/company';

const row = 'grid gap-1 border-t border-line py-4 sm:grid-cols-[7rem_1fr]';

export default function ContactDetails() {
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(company.mapQuery)}`;
  return (
    <dl className="self-start border-b border-line">
      <div className={row}>
        <dt className="text-ink-soft">Email</dt>
        <dd>
          <a className="link break-words" href={`mailto:${company.email}`}>{company.email}</a>
        </dd>
      </div>
      <div className={row}>
        <dt className="text-ink-soft">Phone</dt>
        <dd>
          <a className="link" href={company.phoneHref}>{company.phone}</a>
        </dd>
      </div>
      <div className={row}>
        <dt className="text-ink-soft">Message</dt>
        <dd className="flex gap-5">
          <a className="link" href={company.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <a className="link" href={company.line} target="_blank" rel="noopener noreferrer">LINE</a>
        </dd>
      </div>
      <div className={row}>
        <dt className="text-ink-soft">Office</dt>
        <dd>
          <address className="not-italic">
            {company.address.map((part) => (
              <span key={part} className="block">{part}</span>
            ))}
          </address>
          <a className="link mt-2 inline-block" href={maps} target="_blank" rel="noopener noreferrer">
            Open in Google Maps
          </a>
        </dd>
      </div>
    </dl>
  );
}
