/**
 * Eased in-page scrolling for the landing nav. The browser's built-in
 * `behavior: 'smooth'` has a fixed, fairly linear feel; this runs an
 * ease-in-out curve instead and leaves room for a sticky header.
 */

export const SCROLL_DURATION_MS = 700;

/** easeInOutCubic: slow start, quick middle, soft landing. */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Height of a sticky/fixed page header that would cover the target, if any. */
function stickyHeaderOffset(): number {
  // AppShell makes a wrapper around the <header> sticky, not the header itself.
  for (let el = document.querySelector('header'); el && el !== document.body; el = el.parentElement) {
    const { position } = getComputedStyle(el);
    if (position === 'sticky' || position === 'fixed') return el.getBoundingClientRect().height;
  }
  return 0;
}

let frame = 0;

/**
 * Scrolls the window to the element matching `hash` (e.g. "#features").
 * Returns false if there is no such element, so callers can fall back to the
 * default link behaviour. Jumps straight there under reduced motion.
 */
export function scrollToHash(hash: string, duration = SCROLL_DURATION_MS): boolean {
  const id = decodeURIComponent(hash.replace(/^#/, ''));
  const target = id ? document.getElementById(id) : null;
  if (!target) return false;

  const start = window.scrollY;
  // Pages whose sticky bar isn't a <header> (e.g. the shared Nav) can reserve
  // room with CSS scroll-margin-top on the target instead.
  const offset = stickyHeaderOffset() || parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const end = Math.max(0, start + target.getBoundingClientRect().top - offset);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  cancelAnimationFrame(frame);
  if (reduce || duration <= 0 || Math.abs(end - start) < 2) {
    window.scrollTo(0, end);
  } else {
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      window.scrollTo(0, start + (end - start) * easeInOutCubic(t));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  history.pushState(null, '', `#${id}`);
  // Move focus for keyboard and screen-reader users without a second jump.
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  return true;
}
