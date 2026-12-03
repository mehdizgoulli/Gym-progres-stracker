import { cn } from '@/lib/utils';

const COLORS = ['bg-sky', 'bg-tomato', 'bg-leaf', 'bg-lemon'] as const;

const segmenter = new Intl.Segmenter();

/** The same name always gets the same colour. */
function colorOf(name: string): string {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) % 65_521;
  }
  return COLORS[hash % COLORS.length] ?? COLORS[0];
}

/** A whole character, also when it is an emoji or an accented letter. */
function initialOf(name: string): string {
  const [first] = segmenter.segment(name.trim());
  return first?.segment ?? '?';
}

/** Decoration next to a name, so it is hidden from assistive technology. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-full font-bold text-ink uppercase',
        colorOf(name),
        className,
      )}
    >
      {initialOf(name)}
    </span>
  );
}
