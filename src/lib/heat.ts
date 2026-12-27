const stops = [
  [15, [38, 52, 110]],
  [55, [45, 92, 235]],
  [82, [112, 176, 255]],
  [98, [232, 236, 255]],
  [112, [255, 196, 70]],
] as const;

/** Colour for a power reading, from dark blue (low) to yellow (high). */
export function heat(kw: number): readonly number[] {
  if (kw <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [low, a] = stops[i - 1];
    const [high, b] = stops[i];
    if (kw <= high) {
      const share = (kw - low) / (high - low);
      return a.map((v, k) => Math.round(v + (b[k] - v) * share));
    }
  }
  return stops[stops.length - 1][1];
}
