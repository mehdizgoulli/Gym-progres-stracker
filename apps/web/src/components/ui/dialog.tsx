'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface DialogProps {
  title: string;
  /** The button that opens it. Without one, focus returns to where it was. */
  trigger?: ReactNode;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  children: ReactNode;
  className?: string;
}

/** For a small form on top of the page. For yes or no questions, use `confirmAction()`. */
export function Dialog({ title, trigger, isOpen, onOpenChange, children, className }: DialogProps) {
  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={onOpenChange}>
      {trigger !== undefined && (
        <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
      )}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 grid place-items-end bg-ink/60 p-3 sm:place-items-center">
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className={cn(
              'surface w-full max-w-md animate-pop-in space-y-5 outline-none',
              className,
            )}
          >
            <DialogPrimitive.Title className="font-display text-3xl leading-none font-extrabold tracking-tight">
              {title}
            </DialogPrimitive.Title>
            {children}
          </DialogPrimitive.Content>
        </DialogPrimitive.Overlay>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
