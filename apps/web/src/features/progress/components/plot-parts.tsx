/** Shared by the Recharts plots. Axes and grid stay quiet; only the data uses colour. */
export const PLOT_HEIGHT = 256;
export const PLOT_MARGIN = { top: 8, right: 12, bottom: 0, left: 0 };
export const AXIS_PROPS = {
  stroke: 'var(--border)',
  tick: { fill: 'var(--muted-foreground)', fontSize: 12 },
  tickLine: false,
} as const;
export const GRID_PROPS = { vertical: false, stroke: 'var(--border)' } as const;

const COMPACT_FROM = 10_000;

/** One style per axis: "5K, 10K" once the largest value needs it, never "5,000, 10K". */
export function axisNumberFormatter(values: number[]): (value: number) => string {
  const format = new Intl.NumberFormat('en', {
    notation: Math.max(0, ...values) >= COMPACT_FROM ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  });
  return (value) => format.format(value);
}

export function PlotTooltip({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-md border bg-card px-3 py-2 text-sm shadow-sm">
      <p className="font-semibold">{value}</p>
      <p className="text-muted-foreground">{label}</p>
    </div>
  );
}
