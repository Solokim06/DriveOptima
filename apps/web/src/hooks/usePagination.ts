import {
  useCallback,
  useMemo,
  useState,
} from "react";

export interface PaginationOptions {
  initialPage?: number;
  initialPageSize?: number;
  totalItems: number;
  pageSizeOptions?: number[];
}

export interface PaginationState {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  startItem: number;
  endItem: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  pageSizeOptions: number[];
}

function normalizePositiveInteger(
  value: number,
  fallback: number,
): number {
  if (
    !Number.isFinite(value) ||
    value < 1
  ) {
    return fallback;
  }

  return Math.floor(value);
}

export function usePagination(
  options: PaginationOptions,
) {
  const {
    initialPage = 1,
    initialPageSize = 25,
    totalItems,
    pageSizeOptions = [10, 25, 50, 100],
  } = options;

  const normalizedTotal = Math.max(
    0,
    Math.floor(
      Number.isFinite(totalItems)
        ? totalItems
        : 0,
    ),
  );

  const normalizedOptions = useMemo(
    () =>
      Array.from(
        new Set(
          pageSizeOptions
            .filter(
              (size) =>
                Number.isFinite(size) &&
                size > 0,
            )
            .map(Math.floor),
        ),
      ).sort((a, b) => a - b),
    [pageSizeOptions],
  );

  const fallbackPageSize =
    normalizedOptions[0] ?? 25;

  const [page, setPage] = useState(() =>
    normalizePositiveInteger(initialPage, 1),
  );

  const [pageSize, setPageSize] = useState(
    () =>
      normalizePositiveInteger(
        initialPageSize,
        fallbackPageSize,
      ),
  );

  const totalPages = Math.max(
    1,
    Math.ceil(normalizedTotal / pageSize),
  );

  const currentPage = Math.min(
    Math.max(1, page),
    totalPages,
  );

  const startIndex =
    (currentPage - 1) * pageSize;

  const endIndex = Math.min(
    startIndex + pageSize,
    normalizedTotal,
  );

  const state: PaginationState = {
    page: currentPage,
    pageSize,
    totalItems: normalizedTotal,
    totalPages,
    startIndex,
    endIndex,
    startItem:
      normalizedTotal === 0
        ? 0
        : startIndex + 1,
    endItem: endIndex,
    hasPreviousPage: currentPage > 1,
    hasNextPage: currentPage < totalPages,
    pageSizeOptions: normalizedOptions,
  };

  const goToPage = useCallback(
    (nextPage: number) => {
      if (!Number.isFinite(nextPage)) {
        return;
      }

      setPage(
        Math.min(
          Math.max(1, Math.floor(nextPage)),
          totalPages,
        ),
      );
    },
    [totalPages],
  );

  const nextPage = useCallback(() => {
    setPage((current) =>
      Math.min(current + 1, totalPages),
    );
  }, [totalPages]);

  const previousPage = useCallback(() => {
    setPage((current) =>
      Math.max(1, current - 1),
    );
  }, []);

  const firstPage = useCallback(() => {
    setPage(1);
  }, []);

  const lastPage = useCallback(() => {
    setPage(totalPages);
  }, [totalPages]);

  const changePageSize = useCallback(
    (nextPageSize: number) => {
      if (
        !Number.isFinite(nextPageSize) ||
        nextPageSize < 1
      ) {
        return;
      }

      const normalizedSize =
        Math.floor(nextPageSize);

      setPageSize(normalizedSize);
      setPage(1);
    },
    [],
  );

  const resetPagination = useCallback(() => {
    setPage(1);
    setPageSize(
      normalizePositiveInteger(
        initialPageSize,
        fallbackPageSize,
      ),
    );
  }, [
    initialPageSize,
    fallbackPageSize,
  ]);

  const getPageNumbers = useCallback(
    (siblingCount = 1): number[] => {
      const siblings = Math.max(
        0,
        Math.floor(siblingCount),
      );

      const start = Math.max(
        1,
        currentPage - siblings,
      );

      const end = Math.min(
        totalPages,
        currentPage + siblings,
      );

      return Array.from(
        { length: end - start + 1 },
        (_, index) => start + index,
      );
    },
    [currentPage, totalPages],
  );

  return {
    ...state,
    goToPage,
    nextPage,
    previousPage,
    firstPage,
    lastPage,
    changePageSize,
    resetPagination,
    getPageNumbers,
  };
}

export default usePagination;
