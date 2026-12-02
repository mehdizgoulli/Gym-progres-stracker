import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

import { controlClasses } from './input';

function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(controlClasses, 'h-auto py-2', className)}
      {...props}
    />
  );
}

export { Textarea };
