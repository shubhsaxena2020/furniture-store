import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-display text-6xl font-bold text-indigo">404</p>
      <h1 className="mt-3 font-display text-2xl font-semibold">This page is not on our drawing board</h1>
      <p className="mt-2 text-graphite-2">The link may be old, or the piece is no longer sold online.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/" className="rounded bg-graphite px-5 py-3 font-medium text-white">
          Go to the home page
        </Link>
        <Link href="/search" className="rounded border border-graphite px-5 py-3 font-medium">
          Search
        </Link>
      </div>
    </div>
  );
}
