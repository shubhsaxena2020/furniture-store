"use client";

import { createContext, Suspense, useContext, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

type V = { sku: string; setSku: (s: string) => void };
const Ctx = createContext<V | null>(null);

/** Selected variant shared by the gallery and the buy box, mirrored in the URL (`?v=SKU`) for sharing. */
export function VariantProvider({ skus, initial, children }: { skus: string[]; initial: string; children: React.ReactNode }) {
  const [sku, setSkuState] = useState(initial);
  const setSku = (s: string) => {
    setSkuState(s);
    try {
      const u = new URL(window.location.href);
      u.searchParams.set("v", s);
      window.history.replaceState(window.history.state, "", u.toString());
    } catch {
      /* ignore */
    }
  };
  return (
    <Ctx.Provider value={{ sku, setSku }}>
      {children}
      <Suspense fallback={null}>
        <AdoptUrlVariant skus={skus} current={sku} adopt={setSkuState} />
      </Suspense>
    </Ctx.Provider>
  );
}

/** Reads `?v=` once after hydration (inside its own Suspense boundary so the page stays static). */
function AdoptUrlVariant({ skus, current, adopt }: { skus: string[]; current: string; adopt: (s: string) => void }) {
  const params = useSearchParams();
  const v = params.get("v");
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (done) return;
    if (v && skus.includes(v) && v !== current) adopt(v);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time adoption of the URL variant
    setDone(true);
  }, [done, v, skus, current, adopt]);
  return null;
}

export function useVariant(): V {
  const v = useContext(Ctx);
  if (!v) throw new Error("useVariant outside VariantProvider");
  return v;
}
