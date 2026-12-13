import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}) {
  if (totalItems === 0) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <div className="px-5 py-3.5 border-t border-[#EDF2F7] dark:border-[#263449] flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-[#151F32]">
      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
        Showing <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">{start}</span> to{' '}
        <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">{end}</span> of{' '}
        <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">{totalItems}</span> results
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#263449] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1B2940] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            aria-current={page === currentPage ? 'page' : undefined}
            className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-medium tabular-nums transition-all ${
              page === currentPage
                ? 'bg-[#5B5CE2] dark:bg-[#6366F1] text-white shadow-xs'
                : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2940] border border-transparent'
            }`}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#263449] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1B2940] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
