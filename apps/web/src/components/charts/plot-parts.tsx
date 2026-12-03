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

const TICK_INTERVALS = 4;
const NICE_STEPS = [1, 2, 2.5, 5, 10];

/** Evenly spaced round numbers that enclose the values: 77, 78, 79 rather than 77.4, 78.3, 79.2. */
export function niceTicks(values: number[]): number[] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const roughStep = Math.max(max - min, 1) / TICK_INTERVALS;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const factor = NICE_STEPS.find((step) => step * magnitude >= roughStep) ?? 10;
  const step = factor * magnitude;
  const first = Math.floor(min / step);
  // A flat line gets room on both sides, instead of lying on the axis.
  const last = Math.max(Math.ceil(max / step), first + 1);
  return Array.from({ length: last - first + 1 }, (_, index) =>
    Number(((first + index) * step).toFixed(2)),
  );
}

export function PlotTooltip({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-md border bg-card px-3 py-2 text-sm shadow-sm">
      <p className="font-semibold">{value}</p>
      <p className="text-muted-foreground">{label}</p>
    </div>
  );
}
