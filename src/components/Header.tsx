"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NAV } from "@/lib/site";
import { Icon } from "./Icon";
import { useStore } from "./store-provider";
import { useDialog } from "./use-dialog";

type Suggestion = { slug: string; name: string; price: string; type: string };

export function Header() {
  const { count, wishlist, ready } = useStore();
  const [menu, setMenu] = useState(false);
  const path = usePathname();
  // announce cart changes (not the first load) to screen readers
  const [cartNote, setCartNote] = useState("");
  const prevCount = useRef<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (prevCount.current !== null && prevCount.current !== count) setCartNote(`Cart updated: ${count} ${count === 1 ? "item" : "items"}`);
    prevCount.current = count;
  }, [count, ready]);
  const menuRef = useDialog<HTMLElement>(menu, () => setMenu(false));
  // close the mobile menu on navigation
  const [lastPath, setLastPath] = useState(path);
  if (lastPath !== path) {
    setLastPath(path);
    setMenu(false);
  }
  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-vellum/95 backdrop-blur supports-[backdrop-filter]:bg-vellum/80">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-3 px-4 md:gap-6 md:px-6">
        <button type="button" className="-ml-1 p-2 lg:hidden" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}>
          <Icon name="menu" />
        </button>
        <Link href="/" className="flex shrink-0 items-baseline gap-2">
          <span className="font-display text-[1.6rem] leading-none font-bold tracking-tight" style={{ fontStretch: "80%" }}>
            Darukala
          </span>
          <span lang="hi" className="hidden font-deva text-sm text-muted sm:inline">
            दारुकला
          </span>
          <span className="sr-only">Furniture, home</span>
        </Link>
        <nav aria-label="Categories" className="hidden min-w-0 flex-1 lg:block">
          <ul className="flex items-center gap-5 text-[0.9375rem]">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className={`whitespace-nowrap hover:text-indigo ${path.startsWith(n.href) ? "text-indigo underline decoration-2 underline-offset-[6px]" : ""}`}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1 md:gap-2">
          <SearchBox />
          <Link href="/wishlist" className="relative hidden p-2 hover:text-indigo sm:block" aria-label={`Wishlist${ready && wishlist.length ? `, ${wishlist.length} saved` : ""}`}>
            <Icon name="heart" />
            {ready && wishlist.length > 0 && <span className="absolute top-1 right-0.5 size-2 rounded-full bg-marigold" />}
          </Link>
          <Link href="/account" className="hidden p-2 hover:text-indigo sm:block" aria-label="Account and orders">
            <Icon name="user" />
          </Link>
          <Link href="/cart" className="relative p-2 hover:text-indigo" aria-label={`Cart, ${ready ? count : 0} items`} data-testid="cart-link">
            <Icon name="cart" />
            {ready && count > 0 && (
              <span key={count} className="pop num absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-indigo px-1 text-[11px] font-semibold text-white" data-testid="cart-count">
                {count}
              </span>
            )}
          </Link>
          <span className="sr-only" role="status" aria-live="polite" data-testid="cart-count-live">
            {cartNote}
          </span>
        </div>
      </div>
      {menu &&
        createPortal(
          <div className="fade-in fixed inset-0 z-50 lg:hidden">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-graphite/40" onClick={() => setMenu(false)} />
            <nav ref={menuRef} aria-label="Menu" className="slide-in-left absolute inset-y-0 left-0 flex w-[min(86vw,360px)] flex-col overflow-y-auto bg-sheet p-5">
              <div className="mb-6 flex items-center justify-between">
                <span className="font-display text-2xl font-bold">Darukala</span>
                <button type="button" className="p-2" aria-label="Close menu" onClick={() => setMenu(false)}>
                  <Icon name="close" />
                </button>
              </div>
              <ul className="space-y-1 text-lg">
                {NAV.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="block border-b border-rule-2 py-2.5">
                      {n.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <ul className="mt-6 space-y-2 text-[0.95rem] text-graphite-2">
                {[
                  ["/planner", "Plan my room"],
                  ["/style-quiz", "Find my style"],
                  ["/rooms", "Room ideas"],
                  ["/wishlist", "Wishlist"],
                  ["/compare", "Compare"],
                  ["/account", "Account & orders"],
                  ["/stores", "Visit the showroom"],
                  ["/contact", "Contact"],
                ].map(([h, l]) => (
                  <li key={h}>
                    <Link href={h} className="block py-1">
                      {l}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>,
          document.body,
        )}
    </header>
  );
}

function SearchBox() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [active, setActive] = useState(-1);
  // On a phone the open search is a full-width overlay: trap focus, close on Escape, and give focus back to the Search button.
  const form = useDialog<HTMLFormElement>(open, () => setOpen(false));

  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) return;
    const ctl = new AbortController();
    const id = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(t)}&limit=6`, { signal: ctl.signal })
        .then((r) => r.json())
        .then((j: { hits: Suggestion[] }) => {
          setItems(j.hits);
          setActive(-1);
        })
        .catch(() => {});
    }, 140);
    return () => {
      clearTimeout(id);
      ctl.abort();
    };
  }, [q]);

  const go = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (active >= 0 && items[active]) router.push(`/p/${items[active].slug}`);
    else if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
    setOpen(false);
  };
  const shown = q.trim().length >= 2 ? items : [];

  return (
    <div className="relative">
      <button type="button" className="p-2 hover:text-indigo md:hidden" aria-label="Search" onClick={() => setOpen(true)}>
        <Icon name="search" />
      </button>
      <form
        ref={form}
        role="search"
        onSubmit={go}
        className={`${open ? "fixed inset-x-0 top-0 z-50 flex h-16 items-center gap-2 border-b border-rule bg-sheet px-4" : "hidden"} md:static md:flex md:h-auto md:border-0 md:bg-transparent md:p-0`}
      >
        <label htmlFor="q" className="sr-only">
          Search furniture
        </label>
        <div className="relative w-full md:w-60 xl:w-72">
          <Icon name="search" size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input
            id="q"
            name="q"
            type="search"
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, shown.length - 1));
              else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, -1));
            }}
            placeholder="Try “almirah” or “king bed under 50k”"
            className="h-10 w-full rounded border border-rule bg-sheet pr-3 pl-9 text-[0.9375rem] placeholder:text-muted focus:border-indigo focus:outline-none"
            role="combobox"
            aria-expanded={shown.length > 0}
            aria-controls="search-suggestions"
            aria-activedescendant={active >= 0 ? `sugg-${active}` : undefined}
          />
          {shown.length > 0 && (
            <ul id="search-suggestions" role="listbox" className="absolute top-full right-0 left-0 z-50 mt-1 overflow-hidden rounded border border-rule bg-sheet shadow-lg md:left-auto md:w-96">
              {shown.map((s, i) => (
                <li key={s.slug} id={`sugg-${i}`} role="option" aria-selected={i === active}>
                  <Link href={`/p/${s.slug}`} onClick={() => setOpen(false)} className={`flex items-baseline justify-between gap-3 px-3 py-2 text-sm hover:bg-indigo-wash ${i === active ? "bg-indigo-wash" : ""}`}>
                    <span>
                      {s.name} <span className="text-muted">{s.type}</span>
                    </span>
                    <span className="num shrink-0">{s.price}</span>
                  </Link>
                </li>
              ))}
              <li>
                <button type="submit" className="w-full border-t border-rule-2 px-3 py-2 text-left text-sm text-indigo hover:bg-indigo-wash">
                  See all results for “{q.trim()}”
                </button>
              </li>
            </ul>
          )}
        </div>
        {open && (
          <button type="button" className="p-2 md:hidden" aria-label="Close search" onClick={() => setOpen(false)}>
            <Icon name="close" />
          </button>
        )}
      </form>
    </div>
  );
}
