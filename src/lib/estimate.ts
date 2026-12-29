/** Slider positions are 0 to 100 on a log scale, so small and large bills are both easy to pick. */
const LOW = 20_000;
const HIGH = 10_000_000;

export function billAt(position: number) {
  const raw = LOW * (HIGH / LOW) ** (position / 100);
  const size = 10 ** (Math.floor(Math.log10(raw)) - 1);
  return Math.round(raw / size) * size;
}

export const yearlySaving = (bill: number, cut: number) => Math.round((bill * 12 * cut) / 100);

export const thb = (value: number) => `${value.toLocaleString('en-US')} THB`;

/** Largest first. A yearly amount is laid out in these coins, like counting cash. */
const COINS = [1_000_000, 100_000, 10_000, 1_000];

/** How many of each coin make up the amount, rounded down to the thousand. */
export function change(amount: number) {
  let left = amount;
  return COINS.map((value) => {
    const count = Math.floor(left / value);
    left -= count * value;
    return count;
  });
}

/** Text for the contact form. Returns undefined unless both figures are sensible. */
export function estimateMessage(bill: string | null, cut: string | null) {
  const b = Number(bill);
  const c = Number(cut);
  if (!bill || !cut || !(b > 0 && b <= HIGH) || !(c > 0 && c <= 100)) return undefined;
  return `Our electricity bill is about ${thb(b)} a month. We would like to know if a ${c}% cut (about ${thb(yearlySaving(b, c))} a year) is realistic for our site.\n\nOur site: `;
}
