import { change } from '@/lib/estimate';
import { averageKw, between, blocks, clock, days, meter, summary, toCsv } from '@/lib/meter';

describe('meter data', () => {
  test('every day is in one unit: power is plausible for the current drawn', () => {
    for (const day of days) {
      for (const r of meter[day]) {
        const apparent = (Math.sqrt(3) * r.v * ((r.i1 + r.i2 + r.i3) / 3)) / 1000;
        expect(r.kva / apparent).toBeGreaterThan(0.5);
        expect(r.kva / apparent).toBeLessThan(2);
      }
    }
  });

  test('energy from the counter agrees with average power', () => {
    const s = summary(meter['2025-05-28']);
    expect(s.energy / 24 / s.average).toBeCloseTo(1, 1);
  });

  test('blocks average readings and keep gaps out', () => {
    const make = (t: number, kw: number) => ({ ...meter['2025-05-28'][0], t, kw });
    expect(blocks([make(0, 10), make(5, 20), make(30, 40)], 15)).toEqual([
      { t: 0, kw: 15, readings: 2 },
      { t: 30, kw: 40, readings: 1 },
    ]);
  });

  test('the early morning of 28 May used far more than 27 May', () => {
    const at = (day: (typeof days)[number]) => averageKw(between(meter[day], 300, 540));
    expect(at('2025-05-28') / at('2025-05-27')).toBeGreaterThan(2.5);
  });

  test('the peak ignores blocks cut short by a gap', () => {
    expect(summary(meter['2025-05-26']).peak.t).not.toBe(945);
  });

  test('formats time and CSV', () => {
    expect(clock(545)).toBe('09:05');
    const csv = toCsv(meter['2025-05-28']).trim().split('\n');
    expect(csv).toHaveLength(meter['2025-05-28'].length + 1);
    expect(csv[1].split(',')).toHaveLength(csv[0].split(',').length);
  });
});

test('savings are laid out in coins without losing more than a thousand baht', () => {
  expect(change(558_000)).toEqual([0, 5, 5, 8]);
  expect(change(48_000_000)).toEqual([48, 0, 0, 0]);
  expect(change(2_400)).toEqual([0, 0, 0, 2]);
});
