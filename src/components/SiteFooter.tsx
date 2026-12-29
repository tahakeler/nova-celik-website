import Image from 'next/image';
import Link from 'next/link';
import { company, nav } from '@/lib/company';

const channels = [
  { label: 'WhatsApp', href: company.whatsapp },
  { label: 'LINE', href: company.line },
  { label: 'LinkedIn', href: company.linkedin },
];

export default function SiteFooter() {
  const item = 'inline-flex min-h-[40px] items-center underline-offset-4 hover:underline';
  return (
    <footer data-tone="dark" className="bg-ink text-white">
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-10 py-16 md:gap-12 md:grid-cols-[1.5fr_1fr_1fr_1.4fr]">
        <div className="col-span-2 md:col-span-1">
          <Image src="/brand/logo-white.svg" alt="NovaCelik" width={180} height={58} unoptimized />
          <p className="mt-4 max-w-[30ch] text-[#c6cfe8]">
            Energy efficiency for factories, buildings and infrastructure in Thailand.
          </p>
        </div>
        <nav aria-label="Footer">
          <h2 className="mb-2 text-base tracking-normal">Pages</h2>
          <ul>
            {nav.map((entry) => (
              <li key={entry.href}>
                <Link href={entry.href} className={item}>
                  {entry.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="mb-2 text-base tracking-normal">Message us</h2>
          <ul>
            {channels.map((entry) => (
              <li key={entry.href}>
                <a href={entry.href} target="_blank" rel="noopener noreferrer" className={item}>
                  {entry.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="col-span-2 md:col-span-1">
          <h2 className="mb-2 text-base tracking-normal">Office</h2>
          <address className="not-italic text-[#c6cfe8]">
            {company.address.map((lineText) => (
              <span key={lineText} className="block">
                {lineText}
              </span>
            ))}
          </address>
          <a href={`mailto:${company.email}`} className={`${item} mt-3`}>
            {company.email}
          </a>
          <br />
          <a href={company.phoneHref} className={item}>
            {company.phone}
          </a>
        </div>
      </div>
      <div className="border-t border-white/20">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-5 text-[15px] text-[#c6cfe8]">
          <p>
            © {new Date().getFullYear()} {company.legalName}
          </p>
          <Link href="/privacy-policy" className={item}>
            Privacy policy
          </Link>
        </div>
      </div>
    </footer>
  );
}
