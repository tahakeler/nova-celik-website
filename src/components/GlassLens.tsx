'use client';

import { useEffect, useRef, useState } from 'react';

const RIM = 20;

/** Paints how far each point of a rounded bar bends the light: only near its rim. */
function lensMap(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const image = context.createImageData(width, height);
  const r = height / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cx = Math.min(width - r, Math.max(r, x));
      const dx = x - cx;
      const dy = y - r;
      const distance = Math.hypot(dx, dy) || 1;
      const depth = Math.max(0, 1 - (r - distance) / RIM);
      const bend = Math.min(1, depth) ** 2;
      const i = (y * width + x) * 4;
      image.data[i] = 128 - (dx / distance) * bend * 127;
      image.data[i + 1] = 128 - (dy / distance) * bend * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/**
 * The glass behind the menu. Every browser gets blur, tint and a lit rim.
 * Chromium can also bend the page at the rim, which other engines cannot do yet.
 */
export default function GlassLens() {
  const node = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState<{ url: string; width: number; height: number } | null>(null);

  useEffect(() => {
    const glass = node.current;
    if (!glass || !('userAgentData' in navigator) || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      const width = glass.offsetWidth;
      const height = glass.offsetHeight;
      if (!width || !height) return;
      const url = lensMap(width, height);
      if (url) setLens({ url, width, height });
    });
    observer.observe(glass);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        ref={node}
        aria-hidden
        className="glass absolute inset-0 rounded-full"
        style={lens ? { backdropFilter: 'url(#glass-lens) blur(3px) saturate(1.7)' } : undefined}
      />
      {lens && (
        <svg aria-hidden className="absolute h-0 w-0">
          <filter id="glass-lens" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage href={lens.url} x="0" y="0" width={lens.width} height={lens.height} result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale="52" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
    </>
  );
}
