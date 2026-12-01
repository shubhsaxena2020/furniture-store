"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

/** True after the first page has rendered: only client-side navigations animate. */
let navigated = false;

/**
 * Route transition: a short cross-fade and rise on client navigations (instant with reduced motion).
 * The first page load is never hidden, so server-rendered content paints at once (good LCP).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const [animate] = useState(() => navigated && !reduce);
  useEffect(() => {
    navigated = true;
  }, []);
  return (
    <motion.div initial={animate ? { opacity: 0, y: 8 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}
