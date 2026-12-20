import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/** SPA navigation is silent to screen readers: move focus to the landmark so the new page is announced.
    Skips first load (browser already starts at the top) and hash-only changes (in-page anchors). */
export function useRouteFocus(targetId: string) {
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    document.getElementById(targetId)?.focus({ preventScroll: true });
  }, [pathname, targetId]);
}
