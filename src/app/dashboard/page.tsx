import type { Metadata } from 'next';
import Dashboard from '@/components/Dashboard';

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Explore four days of real electricity meter readings: power, current, voltage, power factor and frequency.',
};

export default function DashboardPage() {
  return (
    <div className="wrap pb-24 pt-10 md:pt-14">
      <h1 className="rise text-[clamp(2.2rem,5vw,4.2rem)]">One site’s electricity</h1>
      <p className="mb-8 mt-3 max-w-[70ch] text-lg text-ink-soft">
        Recorded from a single meter from 26 to 29 May 2025, shown as five-minute averages. This is a
        recording, not a live feed.
      </p>
      <Dashboard />
    </div>
  );
}
