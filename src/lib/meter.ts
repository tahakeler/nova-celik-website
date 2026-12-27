import raw from '@/data/meter.json';

/** One five-minute average. `t` is minutes after midnight, `kwh` the counter. */
export type Reading = {
  t: number;
  kw: number;
  kva: number;
  i1: number;
  i2: number;
  i3: number;
  v: number;
  hz: number;
  kwh: number;
};

export type Day = keyof typeof raw;

export const meter: Record<Day, Reading[]> = raw;
export const days = Object.keys(raw).sort() as Day[];

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

export function clock(minutes: number) {
  const hours = Math.floor(minutes / 60);
  return `${String(hours).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function dayLabel(day: string) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

export function between(readings: Reading[], from: number, to: number) {
  return readings.filter((r) => r.t >= from && r.t < to);
}

export function averageKw(readings: Reading[]) {
  return mean(readings.map((r) => r.kw));
}

/** Averages over fixed blocks. Demand is normally billed on 15-minute blocks. */
export function blocks(readings: Reading[], size: number) {
  const groups = new Map<number, number[]>();
  for (const r of readings) {
    const start = r.t - (r.t % size);
    groups.set(start, [...(groups.get(start) ?? []), r.kw]);
  }
  return [...groups].map(([t, kw]) => ({ t, kw: mean(kw), readings: kw.length })).sort((a, b) => a.t - b.t);
}

export function summary(readings: Reading[]) {
  // Blocks cut short by a recording gap would overstate the peak.
  const demand = blocks(readings, 15).filter((b) => b.readings === 3);
  const peak = demand.reduce((a, b) => (b.kw > a.kw ? b : a));
  const average = averageKw(readings);
  return {
    energy: readings[readings.length - 1].kwh - readings[0].kwh,
    peak,
    average,
    loadFactor: average / peak.kw,
    powerFactor: mean(readings.map((r) => r.kw)) / mean(readings.map((r) => r.kva)),
    from: readings[0].t,
    to: readings[readings.length - 1].t + 5,
  };
}

export function toCsv(readings: Reading[]) {
  const header =
    'time,power_kw,apparent_power_kva,power_factor,current_l1_a,current_l2_a,current_l3_a,voltage_v,frequency_hz,energy_counter_kwh';
  const rows = readings.map((r) =>
    [clock(r.t), r.kw, r.kva, (r.kw / r.kva).toFixed(3), r.i1, r.i2, r.i3, r.v, r.hz, r.kwh].join(',')
  );
  return [header, ...rows].join('\n') + '\n';
}
