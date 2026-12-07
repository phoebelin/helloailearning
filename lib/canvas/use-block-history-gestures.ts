'use client';

import { useEffect } from 'react';

/** True when `el` (or an ancestor) can still scroll sideways in the wheel's direction. */
function canScrollX(target: EventTarget | null, deltaX: number): boolean {
  for (let el = target instanceof Element ? target : null; el && el !== document.body; el = el.parentElement) {
    const { overflowX } = getComputedStyle(el);
    if ((overflowX === 'auto' || overflowX === 'scroll') && el.scrollWidth > el.clientWidth) {
      if (deltaX < 0 ? el.scrollLeft > 0 : el.scrollLeft + el.clientWidth < el.scrollWidth - 1) return true;
    }
  }
  return false;
}

const BACK_FORWARD_BUTTONS = new Set([3, 4]);

/**
 * While the canvas is open, stop the browser's back/forward gestures from
 * hijacking a pan: the trackpad's two-finger sideways swipe and the mouse's
 * back/forward buttons. Sideways scrolling inside a scrollable region still works
 * until that region reaches its edge.
 */
export function useBlockHistoryGestures(): void {
  useEffect(() => {
    const roots = [document.documentElement, document.body];
    const previous = roots.map((el) => el.style.overscrollBehaviorX);
    // Chrome, Edge and Firefox start swipe navigation from root overscroll; this turns it off.
    roots.forEach((el) => (el.style.overscrollBehaviorX = 'none'));

    // Safari ignores overscroll-behavior for swipe navigation, so also cancel sideways
    // wheel events that nothing on the page would scroll.
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      if (canScrollX(e.target, e.deltaX)) return;
      e.preventDefault();
    };
    const onMouseButton = (e: MouseEvent) => {
      if (BACK_FORWARD_BUTTONS.has(e.button)) e.preventDefault();
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    for (const type of ['mousedown', 'mouseup', 'auxclick'] as const) window.addEventListener(type, onMouseButton);
    return () => {
      roots.forEach((el, i) => (el.style.overscrollBehaviorX = previous[i]));
      window.removeEventListener('wheel', onWheel);
      for (const type of ['mousedown', 'mouseup', 'auxclick'] as const) window.removeEventListener(type, onMouseButton);
    };
  }, []);
}
