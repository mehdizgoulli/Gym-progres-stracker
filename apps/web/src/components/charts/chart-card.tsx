import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface ChartCardProps {
  title: string;
  /** The colour of the tile. */
  className?: string;
  /** Doubles as the text alternative of the plot. */
  summary: string;
  /** New data is loading; the old chart stays in place, dimmed. */
  isStale: boolean;
  control: ReactNode;
  children: ReactNode;
  table: { columns: [string, string]; rows: [string, string][] };
}

export function ChartCard({
  title,
  className,
  summary,
  isStale,
  control,
  children,
  table,
}: ChartCardProps) {
  return (
    <section aria-label={title} className={cn('surface min-w-0 space-y-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="heading-card">{title}</h2>
        {control}
      </div>
      <div
        aria-busy={isStale}
        className={cn('space-y-4 transition-opacity', isStale && 'opacity-50')}
      >
        <p className="text-sm text-muted-foreground">{summary}</p>
        {children}
        {table.rows.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer text-muted-foreground">Show as table</summary>
            <div className="mt-2 max-h-64 overflow-y-auto">
              <table className="w-full max-w-sm">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    {table.columns.map((column) => (
                      <th key={column} scope="col" className="py-1 font-normal">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {table.rows.map(([label, value]) => (
                    <tr key={label} className="border-t">
                      <td className="py-1">{label}</td>
                      <td className="py-1">{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </div>
    </section>
  );
}

export function EmptyPlot({ children }: { children: ReactNode }) {
  return (
    <p className="flex h-64 items-center justify-center rounded-xl border-2 border-dashed p-6 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}
