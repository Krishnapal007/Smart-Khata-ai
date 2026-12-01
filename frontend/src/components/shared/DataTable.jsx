import { Skeleton, EmptyState } from './ui.jsx';
import { Inbox } from 'lucide-react';

/**
 * columns: [{ key, header, render?(row), className? }]
 */
export function DataTable({ columns, rows, loading, emptyTitle = 'Nothing here yet', emptyDescription, keyField = '_id' }) {
  if (loading) {
    return (
      <div className="space-y-2 p-4">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
      </div>
    );
  }
  if (!rows || rows.length === 0) {
    return <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} />;
  }
  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-ink-100 bg-ink-50/60">
            {columns.map((c) => (
              <th key={c.key} className={`whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-ink-500 ${c.className || ''}`}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[keyField]} className="border-b border-ink-50 last:border-0 hover:bg-ink-50/50">
              {columns.map((c) => (
                <td key={c.key} className={`px-4 py-3 align-middle text-ink-800 ${c.className || ''}`}>
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ meta, onPageChange }) {
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-ink-100 px-4 py-3 text-xs text-ink-500">
      <span>
        Page {meta.page} of {meta.totalPages} · {meta.total} total
      </span>
      <div className="flex gap-1.5">
        <button disabled={!meta.hasPrev} onClick={() => onPageChange(meta.page - 1)} className="rounded-md border border-ink-200 px-2.5 py-1 font-semibold text-ink-600 disabled:opacity-40">Prev</button>
        <button disabled={!meta.hasNext} onClick={() => onPageChange(meta.page + 1)} className="rounded-md border border-ink-200 px-2.5 py-1 font-semibold text-ink-600 disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}
