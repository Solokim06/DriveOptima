import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useMemo,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "../utils/cn";

export type SortDirection = "asc" | "desc";

export interface TableColumn<T> {
  id: string;
  header: ReactNode;
  accessor?: keyof T | ((row: T) => unknown);
  cell?: (row: T, index: number) => ReactNode;

  sortable?: boolean;
  sortValue?: (row: T) => string | number | null | undefined;

  align?: "left" | "center" | "right";
  width?: string;
  className?: string;
  headerClassName?: string;
}

export interface TableSort {
  columnId: string;
  direction: SortDirection;
}

interface TableContextValue {
  compact: boolean;
}

const TableContext = createContext<TableContextValue>({
  compact: false,
});

export interface TableProps<T>
  extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  columns: TableColumn<T>[];
  data: T[];

  getRowId: (row: T) => string;

  loading?: boolean;
  error?: string;
  emptyMessage?: string;
  loadingMessage?: string;

  sortable?: boolean;
  initialSort?: TableSort;
  onSortChange?: (sort: TableSort | null) => void;

  selectable?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (selectedIds: string[]) => void;

  onRowClick?: (row: T) => void;

  compact?: boolean;
  striped?: boolean;
  stickyHeader?: boolean;

  renderExpandedRow?: (row: T) => ReactNode;
  expandedRowId?: string | null;
}

function getValue<T>(
  row: T,
  accessor?: keyof T | ((row: T) => unknown),
): unknown {
  if (!accessor) return undefined;

  return typeof accessor === "function"
    ? accessor(row)
    : row[accessor];
}

function compareValues(
  left: string | number | null | undefined,
  right: string | number | null | undefined,
): number {
  if (left == null && right == null) return 0;
  if (left == null) return 1;
  if (right == null) return -1;

  if (typeof left === "number" && typeof right === "number") {
    return left - right;
  }

  return String(left).localeCompare(String(right), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

function SortIndicator({
  direction,
}: {
  direction?: SortDirection;
}) {
  return (
    <span
      aria-hidden="true"
      className="ml-2 inline-flex text-xs text-muted-foreground"
    >
      {direction === "asc"
        ? "↑"
        : direction === "desc"
          ? "↓"
          : "↕"}
    </span>
  );
}

function TableEmptyState({
  message,
}: {
  message: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <span
        className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18M9 9v11" />
        </svg>
      </span>
      <p className="text-sm font-medium text-foreground">
        {message}
      </p>
    </div>
  );
}

function TableSkeleton({
  columnCount,
  rowCount = 5,
}: {
  columnCount: number;
  rowCount?: number;
}) {
  return (
    <div className="space-y-4 p-4" aria-hidden="true">
      {Array.from({ length: rowCount }, (_, row) => (
        <div
          key={row}
          className="flex items-center gap-4"
        >
          {Array.from({ length: columnCount }, (_, column) => (
            <div
              key={column}
              className="h-4 flex-1 animate-pulse rounded bg-muted"
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function Table<T>({
  columns,
  data,
  getRowId,
  loading = false,
  error,
  emptyMessage = "No records found.",
  loadingMessage = "Loading records",
  sortable = true,
  initialSort,
  onSortChange,
  selectable = false,
  selectedIds,
  onSelectionChange,
  onRowClick,
  compact = false,
  striped = false,
  stickyHeader = false,
  renderExpandedRow,
  expandedRowId,
  className,
  ...props
}: TableProps<T>) {
  const [internalSort, setInternalSort] = useState<TableSort | null>(
    initialSort ?? null,
  );

  const [internalSelection, setInternalSelection] = useState<string[]>(
    [],
  );

  const activeSort = internalSort;
  const activeSelection = selectedIds ?? internalSelection;

  const updateSort = useCallback(
    (nextSort: TableSort | null) => {
      setInternalSort(nextSort);
      onSortChange?.(nextSort);
    },
    [onSortChange],
  );

  const updateSelection = useCallback(
    (nextSelection: string[]) => {
      if (selectedIds === undefined) {
        setInternalSelection(nextSelection);
      }

      onSelectionChange?.(nextSelection);
    },
    [selectedIds, onSelectionChange],
  );

  const sortedData = useMemo(() => {
    if (!activeSort) return data;

    const column = columns.find(
      (item) => item.id === activeSort.columnId,
    );

    if (!column?.sortable) return data;

    return [...data].sort((left, right) => {
      const leftValue =
        column.sortValue?.(left) ??
        getValue(left, column.accessor);

      const rightValue =
        column.sortValue?.(right) ??
        getValue(right, column.accessor);

      const comparison = compareValues(
        leftValue as string | number | null | undefined,
        rightValue as string | number | null | undefined,
      );

      return activeSort.direction === "asc"
        ? comparison
        : -comparison;
    });
  }, [activeSort, columns, data]);

  const visibleIds = useMemo(
    () => data.map(getRowId),
    [data, getRowId],
  );

  const allSelected =
    visibleIds.length > 0 &&
    visibleIds.every((id) => activeSelection.includes(id));

  const someSelected =
    visibleIds.some((id) => activeSelection.includes(id));

  const toggleAll = () => {
    const next = allSelected
      ? activeSelection.filter((id) => !visibleIds.includes(id))
      : Array.from(new Set([...activeSelection, ...visibleIds]));

    updateSelection(next);
  };

  const toggleRow = (id: string) => {
    const next = activeSelection.includes(id)
      ? activeSelection.filter((item) => item !== id)
      : [...activeSelection, id];

    updateSelection(next);
  };

  const handleSort = (columnId: string) => {
    const nextSort: TableSort =
      activeSort?.columnId === columnId
        ? {
            columnId,
            direction:
              activeSort.direction === "asc" ? "desc" : "asc",
          }
        : {
            columnId,
            direction: "asc",
          };

    updateSort(nextSort);
  };

  const contextValue = useMemo(
    () => ({ compact }),
    [compact],
  );

  return (
    <TableContext.Provider value={contextValue}>
      <div
        className={cn(
          "w-full overflow-hidden rounded-xl border border-border bg-card",
          className,
        )}
        {...props}
      >
        {error ? (
          <div
            role="alert"
            className="p-6 text-center text-sm text-destructive"
          >
            {error}
          </div>
        ) : loading ? (
          <div
            role="status"
            aria-label={loadingMessage}
          >
            <TableSkeleton columnCount={columns.length} />
          </div>
        ) : data.length === 0 ? (
          <TableEmptyState message={emptyMessage} />
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead
                className={cn(
                  "bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground",
                  stickyHeader && "sticky top-0 z-10",
                )}
              >
                <tr className="border-b border-border">
                  {selectable && (
                    <th
                      scope="col"
                      className="w-12 px-4 py-3"
                    >
                      <input
                        type="checkbox"
                        aria-label="Select all visible rows"
                        checked={allSelected}
                        ref={(element) => {
                          if (element) {
                            element.indeterminate =
                              someSelected && !allSelected;
                          }
                        }}
                        onChange={toggleAll}
                        className="h-4 w-4 rounded border-border accent-primary"
                      />
                    </th>
                  )}

                  {columns.map((column) => {
                    const direction =
                      activeSort?.columnId === column.id
                        ? activeSort.direction
                        : undefined;

                    const canSort =
                      sortable && column.sortable === true;

                    return (
                      <th
                        key={column.id}
                        scope="col"
                        style={{ width: column.width }}
                        className={cn(
                          compact ? "px-3 py-2" : "px-4 py-3",
                          column.align === "center" && "text-center",
                          column.align === "right" && "text-right",
                          column.headerClassName,
                        )}
                      >
                        {canSort ? (
                          <button
                            type="button"
                            onClick={() => handleSort(column.id)}
                            aria-label={`Sort by ${String(column.header)}`}
                            aria-sort={
                              direction === "asc"
                                ? "ascending"
                                : direction === "desc"
                                  ? "descending"
                                  : "none"
                            }
                            className={cn(
                              "inline-flex items-center font-semibold",
                              "hover:text-foreground focus-visible:outline-none",
                              "focus-visible:ring-2 focus-visible:ring-ring",
                              column.align === "center" && "justify-center",
                              column.align === "right" && "justify-end",
                            )}
                          >
                            {column.header}
                            <SortIndicator direction={direction} />
                          </button>
                        ) : (
                          column.header
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {sortedData.map((row, index) => {
                  const id = getRowId(row);
                  const selected = activeSelection.includes(id);
                  const expanded = expandedRowId === id;

                  return (
                    <FragmentRow
                      key={id}
                      row={row}
                      rowId={id}
                      index={index}
                      columns={columns}
                      selectable={selectable}
                      selected={selected}
                      expanded={expanded}
                      striped={striped}
                      compact={compact}
                      onToggle={toggleRow}
                      onRowClick={onRowClick}
                      renderExpandedRow={renderExpandedRow}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {selectable && !loading && !error && data.length > 0 && (
          <div className="flex items-center justify-between border-t border-border bg-muted/20 px-4 py-2 text-xs text-muted-foreground">
            <span>
              {activeSelection.length} selected
            </span>
            <span>
              {data.length} {data.length === 1 ? "record" : "records"}
            </span>
          </div>
        )}
      </div>
    </TableContext.Provider>
  );
}

function FragmentRow<T>({
  row,
  rowId,
  index,
  columns,
  selectable,
  selected,
  expanded,
  striped,
  compact,
  onToggle,
  onRowClick,
  renderExpandedRow,
}: {
  row: T;
  rowId: string;
  index: number;
  columns: TableColumn<T>[];
  selectable: boolean;
  selected: boolean;
  expanded: boolean;
  striped: boolean;
  compact: boolean;
  onToggle: (id: string) => void;
  onRowClick?: (row: T) => void;
  renderExpandedRow?: (row: T) => ReactNode;
}) {
  return (
    <>
      <tr
        onClick={() => onRowClick?.(row)}
        aria-selected={selectable ? selected : undefined}
        className={cn(
          "transition-colors",
          striped && index % 2 === 1 && "bg-muted/20",
          selected && "bg-primary/5",
          onRowClick && "cursor-pointer hover:bg-muted/50",
        )}
      >
        {selectable && (
          <td
            className={cn(
              "w-12 px-4",
              compact ? "py-2" : "py-3",
            )}
            onClick={(event) => event.stopPropagation()}
          >
            <input
              type="checkbox"
              aria-label={`Select row ${rowId}`}
              checked={selected}
              onChange={() => onToggle(rowId)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
          </td>
        )}

        {columns.map((column) => {
          const value = getValue(row, column.accessor);

          return (
            <td
              key={column.id}
              className={cn(
                compact ? "px-3 py-2" : "px-4 py-3",
                "text-foreground",
                column.align === "center" && "text-center",
                column.align === "right" && "text-right",
                column.className,
              )}
            >
              {column.cell
                ? column.cell(row, index)
                : value == null
                  ? "—"
                  : String(value)}
            </td>
          );
        })}
      </tr>

      {expanded && renderExpandedRow && (
        <tr>
          <td
            colSpan={columns.length + (selectable ? 1 : 0)}
            className="border-t border-border bg-muted/20 px-4 py-4"
          >
            {renderExpandedRow(row)}
          </td>
        </tr>
      )}
    </>
  );
}

export const TableContainer = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("w-full overflow-x-auto", className)}
    {...props}
  />
));

TableContainer.displayName = "TableContainer";

export const TableHead = forwardRef<
  HTMLTableSectionElement,
  HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn("bg-muted/60", className)}
    {...props}
  />
));

TableHead.displayName = "TableHead";

export const TableBody = forwardRef<
  HTMLTableSectionElement,
  HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn("divide-y divide-border", className)}
    {...props}
  />
));

TableBody.displayName = "TableBody";

export const TableRow = forwardRef<
  HTMLTableRowElement,
  HTMLAttributes<HTMLTableRowElement>
>(({ className, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn("transition-colors hover:bg-muted/30", className)}
    {...props}
  />
));

TableRow.displayName = "TableRow";

export const TableCell = forwardRef<
  HTMLTableCellElement,
  HTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn("px-4 py-3 text-sm", className)}
    {...props}
  />
));

TableCell.displayName = "TableCell";

export const TableHeaderCell = forwardRef<
  HTMLTableCellElement,
  HTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground",
      className,
    )}
    {...props}
  />
));

TableHeaderCell.displayName = "TableHeaderCell";
