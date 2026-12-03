const SIZE = 96;
const STROKE = 8;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Decoration for numbers that are also shown as text, so it is hidden from assistive technology. */
export function ProgressRing({ share }: { share: number }) {
  const filled = Math.min(Math.max(share, 0), 1) * CIRCUMFERENCE;
  const circle = {
    cx: SIZE / 2,
    cy: SIZE / 2,
    r: RADIUS,
    fill: 'none',
    stroke: 'var(--chart-1)',
    strokeWidth: STROKE,
  };
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full -rotate-90">
      <circle {...circle} opacity={0.15} />
      {filled > 0 && (
        <circle {...circle} strokeLinecap="round" strokeDasharray={`${filled} ${CIRCUMFERENCE}`} />
      )}
    </svg>
  );
}
