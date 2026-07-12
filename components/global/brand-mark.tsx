/** Shared gradient "B" logo mark — pink → purple → blue, rounded-square,
 * matching the brand's premium AI SaaS visual identity. Used everywhere the
 * app renders its logo (header, sidebar, auth pages) so the mark stays
 * pixel-identical across every surface. */
export function BrandMark({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      className={`gradient-brand flex shrink-0 items-center justify-center rounded-2xl font-extrabold text-white shadow-neon-pink ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.46 }}
      aria-hidden="true"
    >
      B
    </span>
  );
}
