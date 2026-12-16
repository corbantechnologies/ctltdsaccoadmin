// Shown while a page loads: grey blocks in the shape of the page (title,
// summary tiles, a table), instead of a spinner.

const Bar = ({ className = "" }) => <div className={`rounded bg-stone-200/80 ${className}`} />;

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="overflow-hidden rounded-lg border border-stone-200 bg-white">
      <div className="flex gap-4 border-b border-stone-200 bg-stone-50 px-4 py-3">
        {Array.from({ length: cols }).map((_, i) => (
          <Bar key={i} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 border-b border-stone-100 px-4 py-3.5 last:border-0">
          {Array.from({ length: cols }).map((_, c) => (
            <Bar key={c} className={`h-3.5 flex-1 ${c === 0 ? "max-w-[30%]" : ""}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function PageSkeleton({ tiles = 4, rows = 6, cols = 5 }) {
  return (
    <div className="w-full animate-pulse space-y-6" role="status" aria-label="Loading">
      <div className="space-y-2">
        <Bar className="h-6 w-56" />
        <Bar className="h-3.5 w-80 max-w-full" />
      </div>
      {tiles > 0 && (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {Array.from({ length: tiles }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-lg border border-stone-200 bg-white p-4">
              <Bar className="h-3 w-24" />
              <Bar className="h-6 w-32" />
            </div>
          ))}
        </div>
      )}
      <TableSkeleton rows={rows} cols={cols} />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
