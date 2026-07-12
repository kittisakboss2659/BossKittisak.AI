import type { ReactNode } from "react";

type Column<T extends Record<string, unknown>> = {
  header: string;
  accessor: keyof T;
  render?: (value: T[keyof T], item: T) => ReactNode;
  className?: string;
};

type DataTableProps<T extends Record<string, unknown>> = {
  title: string;
  description: string;
  columns: Column<T>[];
  rows: T[];
};

export function DataTable<T extends Record<string, unknown>>({
  title,
  description,
  columns,
  rows,
}: DataTableProps<T>) {
  return (
    <div className="glass-card overflow-hidden">
      <div className="border-b border-slate-900/[0.08] px-6 py-5">
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-900/[0.08] bg-white/[0.02] text-xs uppercase tracking-wider text-slate-500">
              {columns.map((column) => (
                <th key={String(column.accessor)} className="px-6 py-4 font-medium">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index} className="border-b border-slate-900/[0.05] last:border-0 hover:bg-white/[0.03]">
                {columns.map((column) => {
                  const value = row[column.accessor];
                  const content = column.render
                    ? column.render(value, row)
                    : (value as ReactNode);

                  return (
                    <td key={String(column.accessor)} className={`px-6 py-4 ${column.className ?? ""}`}>
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
