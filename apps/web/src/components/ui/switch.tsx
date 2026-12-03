import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

/** A native checkbox that looks like a switch. */
function Switch({ className, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
  return (
    <input
      type="checkbox"
      data-slot="switch"
      className={cn(
        'relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-input outline-none transition-colors duration-200 before:absolute before:top-1 before:left-1 before:size-5 before:rounded-full before:bg-white before:transition-transform before:duration-200 before:ease-spring checked:bg-success checked:before:translate-x-5 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:opacity-60',
        className,
      )}
      {...props}
    />
  );
}

export { Switch };
