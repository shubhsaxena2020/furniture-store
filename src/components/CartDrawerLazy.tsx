"use client";

import dynamic from "next/dynamic";
import { useStore } from "./store-provider";

const CartDrawer = dynamic(() => import("./CartDrawer").then((m) => m.CartDrawer), { ssr: false });

/** The drawer (and its animation code) is only downloaded the first time something is added to the cart. */
export function CartDrawerLazy() {
  const { drawer } = useStore();
  return drawer.open ? <CartDrawer /> : null;
}
