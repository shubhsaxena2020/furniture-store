/**
 * Scroll-linked effects in pure CSS (scroll-driven animations; browsers without support show the end
 * state). No JavaScript, so they cost nothing on the main thread.
 */
export function ScrollProgressLine({ className }: { className?: string }) {
  return (
    <div className={`scroll-line relative h-0.5 bg-rule ${className ?? ""}`} aria-hidden="true">
      <div className="scroll-line-fill absolute inset-0 origin-left bg-indigo" />
    </div>
  );
}

/** Gentle parallax for a drawn room. */
export function Parallax({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <div className="parallax">{children}</div>
    </div>
  );
}
