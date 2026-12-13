import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import EmptyState from '../common/EmptyState';

export default function DataTable({
  columns = [],
  data = [],
  keyField = 'id',
  sortConfig,
  onSort,
  emptyTitle,
  emptyDescription,
  emptyAction,
}) {
  if (!data || data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC] dark:bg-[#1B2940]">
            {columns.map((col) => {
              const isSorted = sortConfig?.key === col.key;
              const ariaSort = col.sortable
                ? isSorted
                  ? sortConfig.direction === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none'
                : undefined;
              return (
                <th
                  key={col.key}
                  aria-sort={ariaSort}
                  className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  } ${col.headerClassName || ''}`}
                >
                  {col.sortable && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-[#0F172A] dark:hover:text-[#F1F5F9] transition-colors"
                    >
                      <span>{col.label}</span>
                      {isSorted ? (
                        sortConfig.direction === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-[#5B5CE2] dark:text-[#818CF8]" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-[#5B5CE2] dark:text-[#818CF8]" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 opacity-40" />
                      )}
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EDF2F7] dark:divide-[#263449] bg-white dark:bg-[#151F32]">
          {data.map((row, index) => (
            <tr
              key={row[keyField] ?? row._id ?? row.id ?? index}
              className="hover:bg-[#F8FAFC] dark:hover:bg-[#1B2940]/70 transition-colors duration-150"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-4 py-3 text-[13px] text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  } ${col.cellClassName || ''}`}
                >
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
