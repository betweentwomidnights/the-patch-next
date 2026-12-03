'use client';

import { useEffect, useRef } from 'react';
import { setStageStatus } from './stage';
import { showInkNote } from './inkNote';

/**
 * The ink: one canvas over the whole site that never unmounts, so it carries
 * across page navigations. It ignores the pointer (links under it still work)
 * and sits above page content but below the header and the radio dock.
 *
 * React only renders an empty holder; the controller creates the canvas
 * inside it, because recovering from a lost GPU (or falling back from WebGPU
 * to WebGL) needs a brand new canvas.
 *
 * The engine is loaded after the page is interactive, and not at all for
 * people who ask for reduced motion; pages must look right without it.
 */
export default function VisualLayer() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    setStageStatus({ engine: 'pending', formedAt: null });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStageStatus({ engine: 'none' });
      showInkNote('ink off: your system asks for reduced motion.');
      return;
    }

    let cancelled = false;
    let stop: (() => void) | undefined;
    const boot = async () => {
      const { VisualController } = await import('./controller');
      if (cancelled) return;
      const controller = new VisualController(host);
      const ok = await controller.start();
      if (cancelled || !ok) {
        controller.stop();
        return;
      }
      stop = () => controller.stop();
    };
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
    const handle = idle(() => void boot());

    return () => {
      cancelled = true;
      (window.cancelIdleCallback ?? window.clearTimeout)(handle as number);
      stop?.();
    };
  }, []);

  return <div ref={hostRef} aria-hidden="true" />;
}
