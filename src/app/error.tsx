"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-semibold">Something went wrong loading this page</h1>
      <p className="mt-2 text-graphite-2">Our catalogue service may be busy. Try again in a moment, or call us on +91 90000 10001.</p>
      <button type="button" onClick={reset} className="mt-6 rounded bg-graphite px-5 py-3 font-medium text-white">
        Try again
      </button>
    </div>
  );
}
