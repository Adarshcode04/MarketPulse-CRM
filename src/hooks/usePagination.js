import { useMemo, useState } from 'react';

/**
 * Reusable client-side pagination hook.
 */
export function usePagination(items = [], pageSize = 6) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedItems = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return items.slice(startIndex, startIndex + pageSize);
  }, [items, safePage, pageSize]);

  const goToPage = (page) => {
    const clamped = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(clamped);
  };

  const resetPage = () => setCurrentPage(1);

  return {
    currentPage: safePage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems,
    goToPage,
    resetPage,
  };
}
