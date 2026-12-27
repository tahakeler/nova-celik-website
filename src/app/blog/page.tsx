import type { Metadata } from 'next';
import PageTitle from '@/components/PageTitle';
import { news } from '@/data/news';

export const metadata: Metadata = { title: 'Energy news', description: 'Energy stories from around the web.' };

const date = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

export default function NewsPage() {
  return (
    <>
      <PageTitle title="Energy news">
        <p>Stories from other publishers. Links open on their websites.</p>
      </PageTitle>
      <ul className="wrap pb-24">
        {news.map((item) => (
          <li key={item.link} className="grid gap-3 border-t border-line py-8 md:grid-cols-[14rem_1fr] md:gap-10">
            <p className="text-ink-soft">
              {item.source}
              <br />
              <time dateTime={item.date}>{date(item.date)}</time>
            </p>
            <div>
              <h2 className="text-[1.6rem]">
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-line decoration-2 underline-offset-4 hover:text-cobalt hover:decoration-current"
                >
                  {item.title}
                </a>
              </h2>
              <p className="mt-3 max-w-[68ch] text-ink-soft">{item.summary}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
