'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { useSeen } from '@/lib/motion';

const canDraw3d = () => {
  if (typeof WebGL2RenderingContext === 'undefined') return false;
  const context = document.createElement('canvas').getContext('webgl2');
  context?.getExtension('WEBGL_lose_context')?.loseContext();
  return Boolean(context);
};

/**
 * Builds a 3D scene once the visitor comes near it, and removes it on leaving the page.
 * `load` must import the scene itself, so that pages without 3D stay light.
 */
export function useScene<T extends { dispose: () => void }>(
  canvas: RefObject<HTMLCanvasElement | null>,
  load: () => Promise<(surface: HTMLCanvasElement) => T>,
  margin: string
) {
  const scene = useRef<T | null>(null);
  const loader = useRef(load);
  const [state, setState] = useState<'wait' | '3d' | 'flat'>('wait');
  const near = useSeen(canvas, margin);

  useEffect(() => {
    if (!near) return;
    if (!canDraw3d()) {
      setState('flat');
      return;
    }
    let gone = false;
    loader
      .current()
      .then((create) => {
        if (gone || !canvas.current) return;
        scene.current = create(canvas.current);
        setState('3d');
      })
      .catch(() => !gone && setState('flat'));
    return () => {
      gone = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [near, canvas]);

  return [scene, state] as const;
}
