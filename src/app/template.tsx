"use client";

import { useEffect, useState } from "react";

/** True after the first page has rendered: only client-side navigations animate. */
let navigated = false;

/**
 * Route transition: a short CSS fade-and-rise on client navigations (none with reduced motion, see
 * globals.css). The first page load is never hidden, so server-rendered content paints at once.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const [animate] = useState(() => navigated);
  useEffect(() => {
    navigated = true;
  }, []);
  return <div className={animate ? "page-enter" : undefined}>{children}</div>;
}
