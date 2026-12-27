'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

/** Counts to a figure the first time it is scrolled to. The page itself always holds the final figure. */
export default function CountUp({ to, suffix = '' }: { readonly to: number; readonly suffix?: string }) {
  const node = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(to);

  useEffect(() => {
    if (!node.current || prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const began = performance.now();
        frame = requestAnimationFrame(function tick(now) {
          const x = Math.min(1, Math.max(0, (now - began) / 1400));
          setValue(Math.round(to * (1 - (1 - x) ** 4)));
          if (x < 1) frame = requestAnimationFrame(tick);
        });
      },
      { rootMargin: '0px 0px -15% 0px' }
    );
    observer.observe(node.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [to]);

  const show = (n: number) => `${n.toLocaleString('en-US')}${suffix}`;
  return (
    <span ref={node} className="relative inline-block whitespace-nowrap tabular-nums">
      <span className="sr-only">{show(to)}</span>
      <span aria-hidden className="invisible">{show(to)}</span>
      <span aria-hidden className="absolute inset-0">{show(value)}</span>
    </span>
  );
}
