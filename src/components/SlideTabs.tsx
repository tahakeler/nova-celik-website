'use client';

import { useLayoutEffect, useRef, useState } from 'react';

type Props<T extends string> = {
  readonly label: string;
  readonly options: { id: T; label: string }[];
  readonly value: T;
  readonly onChange: (id: T) => void;
};

/** Buttons with one highlight that slides to the picked option. */
export default function SlideTabs<T extends string>({ label, options, value, onChange }: Props<T>) {
  const group = useRef<HTMLDivElement>(null);
  const [mark, setMark] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const node = group.current;
    if (!node) return;
    const place = () => {
      const on = node.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (on) setMark({ left: on.offsetLeft, width: on.offsetWidth });
    };
    place();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(place);
    observer.observe(node);
    return () => observer.disconnect();
  }, [value]);

  return (
    <div className="no-bar -mx-1 max-w-full overflow-x-auto px-1">
      <div ref={group} role="group" aria-label={label} className="relative inline-flex rounded-full bg-white/[.08] p-1">
        {mark && (
          <span
            aria-hidden
            className="absolute inset-y-1 left-0 rounded-full bg-white transition-[transform,width] duration-500 ease-[cubic-bezier(.22,1,.36,1)]"
            style={{ width: mark.width, transform: `translateX(${mark.left}px)` }}
          />
        )}
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={o.id === value}
            onClick={() => onChange(o.id)}
            className="relative min-h-[40px] whitespace-nowrap rounded-full px-4 text-[15px] font-medium text-[#dbe3fb] transition-colors duration-300 hover:text-white aria-pressed:text-ink"
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
