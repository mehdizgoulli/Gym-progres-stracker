import type { SVGProps } from 'react';

const COLORS = {
  tomato: ['#ff6b4a', '#e84f2d', '#ffdb4d'],
  /** For use on a tomato tile. */
  onTomato: ['#e84f2d', '#ff6b4a', '#ffdb4d'],
  leaf: ['#bfe8c0', '#8fcf92', '#ffffff'],
  party: ['#ff6b4a', '#9cd3ff', '#ffffff'],
} as const;

interface DiscProps extends SVGProps<SVGSVGElement> {
  color: keyof typeof COLORS;
}

/** A weight plate seen from the front: the signature shape of the design. Decoration only. */
export function Disc({ color, ...props }: DiscProps) {
  const [outer, middle, inner] = COLORS[color];
  return (
    <svg aria-hidden="true" viewBox="0 0 380 380" {...props}>
      <circle cx="190" cy="190" r="190" fill={outer} />
      <circle cx="190" cy="190" r="136" fill={middle} />
      <circle cx="190" cy="190" r="66" fill={inner} />
      <circle cx="190" cy="190" r="22" fill="#10302a" />
    </svg>
  );
}
