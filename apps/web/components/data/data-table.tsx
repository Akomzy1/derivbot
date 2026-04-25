"use client";

import { useMemo, useState, type ReactNode } from "react";
import { EmptyState, ErrorState, LoadingState } from "../ui/primitives";

export interface DataColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: "left" | "right";
  sortValue?: (row: T) => string | number;
}

export function DataTable<T>({
  columns,
  rows,
  emptyTitle,
  emptyDescription,
  loading = false,
  error
}: {
  columns: Array<DataColumn<T>>;
  rows: T[];
  emptyTitle: string;
  emptyDescription: string;
  loading?: boolean;
  error?: string;
}) {
  const [sortKey, setSortKey] = useState<string>("");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const sortedRows = useMemo(() => {
    const column = columns.find((item) => item.key === sortKey);
    if (!column?.sortValue) return rows;
    return [...rows].sort((a, b) => {
      const left = column.sortValue!(a);
      const right = column.sortValue!(b);
      const result = typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right));
      return sortDirection === "asc" ? result : -result;
    });
  }, [columns, rows, sortDirection, sortKey]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  if (rows.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />;

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table>
        <thead className="bg-white/[0.035]">
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" aria-sort={sortKey === column.key ? (sortDirection === "asc" ? "ascending" : "descending") : "none"} className={column.align === "right" ? "text-right" : undefined}>
                {column.sortValue ? (
                  <button
                    className="inline-flex items-center gap-1 text-inherit hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                    type="button"
                    onClick={() => {
                      setSortKey(column.key);
                      setSortDirection((current) => (sortKey === column.key && current === "asc" ? "desc" : "asc"));
                    }}
                  >
                    {column.header}
                    <span className="text-[10px] text-muted-foreground">{sortKey === column.key ? (sortDirection === "asc" ? "ASC" : "DESC") : ""}</span>
                  </button>
                ) : (
                  column.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {columns.map((column) => (
                <td key={column.key} className={column.align === "right" ? "text-right" : undefined}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
