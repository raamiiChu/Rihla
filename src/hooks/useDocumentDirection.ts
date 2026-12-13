import { useSyncExternalStore } from "react";
import type { TextDirection } from "@/lib/camera/framing";

// Outside the hook, so its identity is stable (see usePrefersReducedMotion).
const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["dir"] });

  return () => observer.disconnect();
};

const getSnapshot = (): TextDirection =>
  document.documentElement.dir === "rtl" ? "rtl" : "ltr";

const getServerSnapshot = (): TextDirection => "ltr";

/**
 * The page's writing direction, from `<html dir>`, kept in step when a change
 * of language flips it. The scene reads this rather than the locale, so a
 * new language never rebuilds it. Client components only.
 */
export const useDocumentDirection = (): TextDirection => {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
};
