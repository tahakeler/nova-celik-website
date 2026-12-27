const steps = [
  {
    title: 'Measure',
    text: 'We audit the site and read its meters, so the starting point is a number and not a guess.',
  },
  {
    title: 'Improve',
    text: 'We put the changes in place, from HVAC tuning and automation to renewable supply.',
  },
  {
    title: 'Keep watch',
    text: 'Monitoring stays on. If use creeps back up, it shows on the meter.',
  },
];

// One demand line through all three steps: high and restless, falling, then held low.
const height = (x: number) => {
  const fall = 1 / (1 + Math.exp(-(x - 600) / 62));
  const swing = Math.sin(x / 13) * 19 + Math.sin(x / 5.7) * 9 + Math.sin(x / 31) * 13;
  return 62 + fall * 146 + swing * (1 - fall * 0.8);
};
const line = Array.from({ length: 301 }, (_, i) => `${i ? 'L' : 'M'}${i * 4} ${height(i * 4).toFixed(1)}`).join('');

export default function ProcessLine() {
  return (
    <section className="overflow-hidden bg-dusk py-20 md:py-28" aria-labelledby="steps-title">
      <div className="wrap">
        <h2 id="steps-title" className="max-w-[16ch]">How we bring the line down, and keep it down</h2>
      </div>
      <svg viewBox="0 0 1200 270" preserveAspectRatio="none" className="mt-8 block h-[190px] w-full md:h-[300px]" aria-hidden>
        <path d={`${line}V270H0Z`} fill="#fff" fillOpacity=".5" />
        <path
          d={line}
          fill="none"
          stroke="#1d4ed8"
          strokeWidth="4"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className="draw-on-scroll"
        />
      </svg>
      <ol className="wrap grid gap-8 pt-10 md:grid-cols-3 md:gap-10">
        {steps.map((s) => (
          <li key={s.title}>
            <h3 className="text-[clamp(1.6rem,2.4vw,2rem)]">{s.title}</h3>
            <p className="mt-2 max-w-[36ch] text-lg">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
