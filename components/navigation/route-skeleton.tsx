/** Shared route-level loading skeleton, used by each route's loading.tsx so
 * navigating between pages shows a themed placeholder instead of a blank
 * screen while the next route segment loads. Reuses the same
 * `glass-card animate-pulse` pattern already used elsewhere in the app
 * (e.g. the Dashboard's own loading state) rather than inventing new
 * visual language. */
export function RouteSkeleton() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-8 w-48 animate-pulse rounded-full bg-slate-900/[0.03]" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="glass-card h-28 animate-pulse p-5" />
          ))}
        </div>
        <div className="glass-card h-80 animate-pulse" />
      </div>
    </div>
  );
}
