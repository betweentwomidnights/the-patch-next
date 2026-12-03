// The `?inkdebug` readout: a small fixed box in the corner, for checking what
// the ink is doing on a real device. Shared by the controller (live numbers)
// and the visual layer (why there's no ink at all).

const STYLE =
  'position:fixed;right:8px;top:72px;z-index:9999;pointer-events:none;white-space:pre;' +
  'font:11px/1.35 ui-monospace,monospace;color:#f90000;background:rgba(0,0,0,.8);padding:6px 8px;border:1px solid #f90000';

export function inkDebugRequested(): boolean {
  return new URLSearchParams(window.location.search).has('inkdebug');
}

/** A new readout element (only when `?inkdebug` is in the URL). */
export function makeInkReadout(): HTMLDivElement | null {
  if (!inkDebugRequested()) return null;
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = STYLE;
  document.body.appendChild(el);
  return el;
}

/** A one-off message in the readout, e.g. why the ink isn't running. */
export function showInkNote(text: string): void {
  const el = makeInkReadout();
  if (el) el.textContent = text;
}
