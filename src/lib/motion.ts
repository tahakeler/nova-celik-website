'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** True once the element has been on screen. Stays true. */
export function useSeen<T extends Element>(ref: RefObject<T | null>, margin = '0px 0px -20% 0px') {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { rootMargin: margin }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, margin]);
  return seen;
}

const easeOut = (x: number) => 1 - (1 - x) ** 3;

/** Moves a list of numbers to a new target. Can be redirected halfway. */
export function useTween(target: number[], duration = 700) {
  const [values, setValues] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const start = current.current;
    if (start === target) return;
    if (prefersReducedMotion() || start.length !== target.length) {
      current.current = target;
      setValues(target);
      return;
    }
    const began = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const share = easeOut(Math.min(1, Math.max(0, (now - began) / duration)));
      const next = share === 1 ? target : target.map((v, i) => start[i] + (v - start[i]) * share);
      current.current = next;
      setValues(next);
      if (share < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return values;
}
