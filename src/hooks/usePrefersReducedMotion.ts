import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

// Outside the hook, so its identity is stable: a new `subscribe` on every
// render would make React unsubscribe and subscribe again each time.
const subscribe = (onChange: () => void) => {
  const mediaQuery = window.matchMedia(QUERY);
  mediaQuery.addEventListener("change", onChange);

  return () => mediaQuery.removeEventListener("change", onChange);
};

const getSnapshot = () => window.matchMedia(QUERY).matches;

// The server cannot know the setting. `false` renders the full experience;
// on the client React then re-renders with the real value if it differs.
const getServerSnapshot = () => false;

/**
 * Whether the system asks for reduced motion, kept in step with the setting:
 * a change (for instance from the DevTools Rendering panel) re-renders the
 * caller at once, with no reload. Client components only.
 */
export const usePrefersReducedMotion = (): boolean => {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
};
