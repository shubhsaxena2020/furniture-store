/** A product drawing loaded as an image file from /art (decoded off the main thread, cached by the CDN). */
export function ArtImg({ slug, sku, alt, className, priority }: { slug: string; sku: string; alt: string; className?: string; priority?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- SVG drawing, already the right size; next/image adds nothing here
    <img
      src={`/art/p/${slug}/${encodeURIComponent(sku)}`}
      alt={alt}
      width={800}
      height={600}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={`block h-full w-full object-contain ${className ?? ""}`}
    />
  );
}
