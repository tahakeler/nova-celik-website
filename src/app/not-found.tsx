import Link from 'next/link';
import PageTitle from '@/components/PageTitle';

export default function NotFound() {
  return (
    <>
      <PageTitle title="We can’t find that page">
        <p>The address may be wrong, or the page may have moved.</p>
      </PageTitle>
      <div className="wrap pb-28">
        <Link href="/" className="btn-primary">Go to the homepage</Link>
      </div>
    </>
  );
}
