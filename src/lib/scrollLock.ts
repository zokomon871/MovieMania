let lockCount = 0;
let previousOverflow: string | null = null;

/**
 * Reference-counted body scroll lock so nested overlays (e.g. shortcuts modal over live player)
 * never release scroll prematurely or lose original overflow state.
 */
export function acquireBodyScrollLock(): () => void {
  if (typeof document === 'undefined') return () => {};
  if (lockCount === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  lockCount += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0 && typeof document !== 'undefined') {
      document.body.style.overflow = previousOverflow ?? '';
      previousOverflow = null;
    }
  };
}
