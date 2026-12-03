import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface SortableCardProps {
  id: string;
  name: string;
  className?: string;
  children: (handle: ReactNode) => ReactNode;
}

/** A list item for SortableList. Place the given handle wherever it fits in the content. */
export function SortableCard({ id, name, className, children }: SortableCardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition } =
    useSortable({ id });

  return (
    <li
      ref={setNodeRef}
      // Only vertical movement makes sense in a single column.
      style={{
        transform: CSS.Translate.toString(transform && { ...transform, x: 0 }),
        transition,
      }}
      className={cn('rounded-xl bg-card', className)}
    >
      {children(
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="cursor-grab touch-none rounded-sm px-2 py-1 text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          {...attributes}
          {...listeners}
          aria-label={`Move ${name}`}
        >
          <GripVertical aria-hidden="true" className="size-5" />
        </button>,
      )}
    </li>
  );
}
