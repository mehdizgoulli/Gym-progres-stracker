import { PLATE_SETS, platesFor } from '@gym/shared';
import type { UnitSystem } from '@gym/shared';

import { weightUnit } from '@/lib/weight';

/** Competition colours, so the plate on screen looks like the one in the rack. */
const PLATE_STYLES: Record<number, { color: string; height: number; width: number }> = {
  25: { color: 'bg-[#d8342b]', height: 100, width: 22 },
  45: { color: 'bg-[#d8342b]', height: 100, width: 22 },
  20: { color: 'bg-[#2a6fdb]', height: 100, width: 20 },
  35: { color: 'bg-[#2a6fdb]', height: 100, width: 20 },
  15: { color: 'bg-lemon', height: 90, width: 18 },
  10: { color: 'bg-leaf-deep', height: 78, width: 16 },
  5: { color: 'bg-white', height: 58, width: 13 },
  2.5: { color: 'bg-[#d8342b]', height: 46, width: 10 },
  1.25: { color: 'bg-[#9fa3a6]', height: 38, width: 9 },
};

interface PlateBarProps {
  weightKg: number;
  units: UnitSystem;
}

/** Which plates to load on each side of a standard bar, drawn and said in words. */
export function PlateBar({ weightKg, units }: PlateBarProps) {
  const { perSide, missingPerSide } = platesFor(weightKg, units);
  const unit = weightUnit(units);
  const { barWeight } = PLATE_SETS[units];
  const words =
    perSide.length === 0
      ? `The bar alone, ${barWeight} ${unit}`
      : `Each side: ${perSide.join(' + ')} ${unit}`;

  return (
    <figure className="space-y-2">
      <div aria-hidden="true" className="flex h-24 items-center">
        <span className="h-3 w-5 rounded-l-sm bg-ink/40" />
        <span className="flex h-full flex-row-reverse items-center gap-0.5">
          {perSide.map((plate, index) => {
            const style = PLATE_STYLES[plate] ?? PLATE_STYLES[1.25];
            return (
              <span
                key={`${plate}-${index}`}
                className={`rounded-sm shadow-[inset_-3px_0_rgb(0_0_0/0.2)] ring-1 ring-ink/15 ${style?.color ?? ''}`}
                style={{ height: `${style?.height ?? 40}%`, width: style?.width ?? 9 }}
              />
            );
          })}
        </span>
        <span className="h-7 w-2 rounded-xs bg-ink/50" />
        <span className="h-2.5 flex-1 bg-ink/40" />
      </div>
      <figcaption className="text-sm font-semibold">
        {words}
        {missingPerSide > 0 && `, plus ${missingPerSide} ${unit} that standard plates cannot make`}
      </figcaption>
    </figure>
  );
}
