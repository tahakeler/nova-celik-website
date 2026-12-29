import type { Metadata } from 'next';
import Dashboard from '@/components/Dashboard';

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Explore four days of real electricity meter readings: power, current, voltage, power factor and frequency.',
};

export default function DashboardPage() {
  return (
    <div data-tone="dark" className="-mt-[76px] bg-[#0a1230] pt-[76px] text-white">
      <div className="mx-auto max-w-[1440px] px-3 pb-24 pt-10 sm:px-5 md:pt-12 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-x-12 gap-y-3 px-1">
          <h1 className="rise text-[clamp(2.2rem,4.6vw,3.9rem)]">One site’s electricity</h1>
          <p className="max-w-[48ch] text-[#c3cff2]">
            Recorded from a single meter from 26 to 29 May 2025, shown as five-minute averages. This is a
            recording, not a live feed.
          </p>
        </div>
        <Dashboard />
      </div>
    </div>
  );
}
