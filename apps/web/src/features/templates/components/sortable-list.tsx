import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent, UniqueIdentifier } from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import type { ReactNode } from 'react';

interface SortableListProps {
  items: { id: string; name: string }[];
  onMove: (from: number, to: number) => void;
  children: ReactNode;
}

/** Drag with the mouse or touch, or focus a handle and use Space and the arrow keys. */
export function SortableList({ items, onMove, children }: SortableListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const indexOf = (id: UniqueIdentifier) => items.findIndex((item) => item.id === id);
  const describe = (id: UniqueIdentifier) => items[indexOf(id)]?.name ?? 'Exercise';
  const position = (id: UniqueIdentifier) => `position ${indexOf(id) + 1} of ${items.length}`;

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) onMove(indexOf(active.id), indexOf(over.id));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={{
        announcements: {
          onDragStart: ({ active }) => `Picked up ${describe(active.id)}`,
          onDragOver: ({ active, over }) =>
            over ? `${describe(active.id)} is over ${position(over.id)}` : undefined,
          onDragEnd: ({ active, over }) =>
            over ? `${describe(active.id)} dropped at ${position(over.id)}` : undefined,
          onDragCancel: ({ active }) => `Moving ${describe(active.id)} was cancelled`,
        },
      }}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}
