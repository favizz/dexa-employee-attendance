import { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface Column<T> { key: string; header: string; render: (row: T) => ReactNode; width?: string; align?: 'left' | 'right' | 'center';
  /** Phone layout: 'hide' drops the column, 'badge' pins it to the row's top-right corner, 'wide' gives it a full line. */
  phone?: 'hide' | 'badge' | 'wide' }

interface Props<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  empty?: ReactNode;
  onRowClick?: (row: T) => void;
  page?: number; limit?: number; total?: number; onPage?: (page: number) => void;
}

// Talenta-style table: sticky header, row hover, skeleton rows while loading, and "1-10 of 42" pagination.
// On phones each row turns into a card; data-label carries the column name for that layout.
export function DataTable<T>({ columns, rows, rowKey, loading, empty, onRowClick, page = 1, limit = 10, total, onPage }: Props<T>) {
  const pages = total !== undefined ? Math.max(1, Math.ceil(total / limit)) : 1;
  return (
    <div className="table-card">
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>{columns.map((c) => <th key={c.key} style={{ width: c.width, textAlign: c.align }}>{c.header}</th>)}</tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 5 }, (_, i) => (
                  <tr key={`s${i}`} className="skeleton-row">{columns.map((c) => <td key={c.key}><span className="skeleton" /></td>)}</tr>
                ))
              : rows.map((r) => (
                  <tr key={rowKey(r)} className={onRowClick ? 'clickable' : ''} onClick={onRowClick ? () => onRowClick(r) : undefined}
                    tabIndex={onRowClick ? 0 : undefined} onKeyDown={onRowClick ? (e) => e.key === 'Enter' && onRowClick(r) : undefined}>
                    {columns.map((c) => <td key={c.key} data-label={c.header} className={c.phone ? `ph-${c.phone}` : undefined} style={{ textAlign: c.align }}>{c.render(r)}</td>)}
                  </tr>
                ))}
          </tbody>
        </table>
        {!loading && rows.length === 0 && empty}
      </div>
      {total !== undefined && onPage && total > 0 && (
        <div className="table-foot">
          <span className="muted">{(page - 1) * limit + 1}-{Math.min(page * limit, total)} of {total}</span>
          <div className="pager">
            <button className="icon-btn" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button>
            <span>Page {page} of {pages}</span>
            <button className="icon-btn" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={18} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
