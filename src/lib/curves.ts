import type { ServiceId } from '@/data/services';

/** Sketched days of demand, 0 to 100, one point every half hour. Not measurements. */
export const POINTS = 49;
const hours = Array.from({ length: POINTS }, (_, i) => i / 2);
const bump = (h: number, centre: number, width: number) => Math.exp(-(((h - centre) / width) ** 2));

export const demand = hours.map(
  (h) => 24 + 48 * bump(h, 10.5, 3.6) + 50 * bump(h, 15, 2.7) + 14 * bump(h, 20, 1.8) + 1.6 * Math.sin(h * 5)
);

type Shape = { use: number[]; solar: number[]; dots: number; limit: number };
const none = hours.map(() => 0);
const plain: Shape = { use: demand, solar: none, dots: 0, limit: 0 };

const shapes: Record<ServiceId, Shape> = {
  consulting: { ...plain, use: demand.map((d) => 9 + d * 0.62) },
  hvac: { ...plain, use: demand.map((d, i) => d - 34 * bump(hours[i], 15, 2.6)) },
  renewables: { ...plain, solar: hours.map((h, i) => Math.min(demand[i] - 6, 64 * bump(h, 12.6, 3))) },
  monitoring: { ...plain, dots: 1 },
  automation: {
    ...plain,
    use: hours.map((h, i) => {
      const plan = h < 6 ? 9 : h < 8 ? 38 : h < 12 ? 66 : h < 13 ? 34 : h < 17 ? 74 : h < 21 ? 30 : 9;
      return Math.min(plan, demand[i] - 2);
    }),
  },
  compliance: { ...plain, use: demand.map((d) => Math.min(d, 58 + (d - 58) * 0.08)), limit: 1 },
};

const flatten = (s: Shape) => [...s.use, ...s.solar, s.dots, s.limit];
export const plainShape = flatten(plain);
export const shapeOf = Object.fromEntries(
  Object.entries(shapes).map(([id, s]) => [id, flatten(s)])
) as Record<ServiceId, number[]>;

export const unpack = (v: number[]): Shape => ({
  use: v.slice(0, POINTS),
  solar: v.slice(POINTS, POINTS * 2),
  dots: v[POINTS * 2],
  limit: v[POINTS * 2 + 1],
});
