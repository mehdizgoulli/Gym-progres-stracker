'use client';

import { CircleAlert, CircleCheck } from 'lucide-react';
import { Toaster as Sonner } from 'sonner';

/** Short messages after an action. Call `toast.success('…')` from `sonner` anywhere. */
export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      containerAriaLabel="Messages"
      duration={5000}
      offset={28}
      // Above the tab bar of the phone layout.
      mobileOffset={{ bottom: 92 }}
      icons={{
        success: <CircleCheck aria-hidden="true" className="size-5 text-leaf-deep" />,
        error: <CircleAlert aria-hidden="true" className="size-5 text-tomato" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex min-h-14 w-full items-center gap-3 rounded-full bg-ink py-2 pr-2 pl-5 font-sans text-sm font-semibold text-white shadow-xl ring-1 ring-white/10',
          content: 'min-w-0 flex-1 pr-3 break-words',
          actionButton:
            'h-10 shrink-0 rounded-full bg-lemon px-4 font-semibold text-ink outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-white',
        },
      }}
    />
  );
}
