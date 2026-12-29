import { prefersReducedMotion } from '@/lib/motion';

export const SPRING =
  'linear(0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017 19.4%, 1.067 22.5%, 1.079 26%, 1.066 30%, 1.017 40%, 0.994 48%, 0.991 56%, 1 75%, 1)';
const GLIDE = 'cubic-bezier(.22,1,.36,1)';

const canAnimate = (node: Element) => typeof node.animate === 'function' && !prefersReducedMotion();

export type Rects = Map<string, DOMRect>;

/** Where every [data-flip] item is right now, even if it is still moving. */
export function measure(root: HTMLElement | null, name: string): Rects {
  const rects: Rects = new Map();
  root?.querySelectorAll<HTMLElement>(`[data-flip="${name}"]`).forEach((node) => {
    rects.set(node.dataset.key ?? '', node.getBoundingClientRect());
  });
  return rects;
}

/** Glides items from where they were to where they are. New items grow in. */
export function glide(root: HTMLElement | null, name: string, before: Rects, skip?: string) {
  root?.querySelectorAll<HTMLElement>(`[data-flip="${name}"]`).forEach((node) => {
    const key = node.dataset.key ?? '';
    if (key === skip || !canAnimate(node)) return;
    node.getAnimations().forEach((a) => a.id === 'flip' && a.cancel());
    const old = before.get(key);
    if (!old) {
      node.animate([{ opacity: 0, scale: '.9' }, { opacity: 1, scale: '1' }], { duration: 420, easing: GLIDE, id: 'flip' });
      return;
    }
    const now = node.getBoundingClientRect();
    const x = old.left - now.left;
    const y = old.top - now.top;
    if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
    node.animate([{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }], { duration: 480, easing: GLIDE, id: 'flip' });
  });
}

/** New content comes in from the side the person is heading to. */
export function slideIn(nodes: Iterable<Element>, direction: number) {
  for (const node of nodes) {
    if (!canAnimate(node)) continue;
    node.animate(
      [{ translate: `${direction * 56}px 0`, opacity: 0 }, { translate: '0 0', opacity: 1 }],
      { duration: 460, easing: GLIDE }
    );
  }
}

/** Resizes a fixed box between two rectangles. */
export function growBox(node: HTMLElement, from: DOMRect, to: DOMRect, done?: () => void) {
  if (!canAnimate(node)) {
    done?.();
    return;
  }
  const frame = (r: DOMRect) => ({ top: `${r.top}px`, left: `${r.left}px`, width: `${r.width}px`, height: `${r.height}px` });
  node.getAnimations().forEach((a) => a.id === 'grow' && a.cancel());
  const animation = node.animate([frame(from), frame(to)], { duration: 440, easing: GLIDE, id: 'grow', fill: done ? 'forwards' : 'none' });
  if (done)
    animation.onfinish = () => {
      animation.cancel();
      done();
    };
}

export function shrinkAway(node: Element | null | undefined, done: () => void) {
  if (!node || !canAnimate(node)) return done();
  node.animate([{ opacity: 1, scale: '1' }, { opacity: 0, scale: '.9' }], { duration: 170, easing: 'ease-in' }).onfinish = done;
}
