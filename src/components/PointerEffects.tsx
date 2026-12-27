'use client';

import { useEffect } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

const REACH = 56;

/** Buttons lean towards a nearby mouse, and lit panels follow it. Does nothing on touch. */
export default function PointerEffects() {
  useEffect(() => {
    if (typeof window.matchMedia !== 'function' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const still = prefersReducedMotion();
    let frame = 0;
    let x = 0;
    let y = 0;

    const update = () => {
      frame = 0;
      document.querySelectorAll<HTMLElement>('.spot').forEach((node) => {
        const box = node.getBoundingClientRect();
        node.style.setProperty('--mx', `${x - box.left}px`);
        node.style.setProperty('--my', `${y - box.top}px`);
      });
      if (still) return;
      document.querySelectorAll<HTMLElement>('.btn-primary, .btn-light').forEach((node) => {
        const box = node.getBoundingClientRect();
        // Measure from the resting place, not from where the pull has moved it.
        const [tx = 0, ty = 0] = (node.dataset.pull ?? '').split(',').map(Number);
        const dx = x - (box.left - tx + box.width / 2);
        const dy = y - (box.top - ty + box.height / 2);
        const near = Math.abs(dx) < box.width / 2 + REACH && Math.abs(dy) < box.height / 2 + REACH;
        if (near) {
          const px = dx * 0.16;
          const py = dy * 0.22;
          node.dataset.pull = `${px},${py}`;
          node.style.translate = `${px}px ${py}px`;
        } else if (node.dataset.pull) {
          delete node.dataset.pull;
          node.style.translate = '';
        }
      });
    };
    const move = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
