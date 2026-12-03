'use client';

import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { useRef, useSyncExternalStore } from 'react';

import { Button } from '@/components/ui/button';
import { confirmStore } from '@/lib/confirm';

const nothingPending = () => null;

/** Rendered once, for every `confirmAction()`. */
export function ConfirmHost() {
  const pending = useSyncExternalStore(
    confirmStore.subscribe,
    confirmStore.getPending,
    nothingPending,
  );
  const openedFrom = useRef<Element | null>(null);

  return (
    <AlertDialog.Root
      open={pending !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) pending?.answer(false);
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 grid place-items-end bg-ink/60 p-3 sm:place-items-center">
          <AlertDialog.Content
            className="surface w-full max-w-md animate-pop-in space-y-6 outline-none"
            // There is no trigger to return the focus to, so remember where it was.
            onOpenAutoFocus={() => {
              openedFrom.current = document.activeElement;
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (openedFrom.current instanceof HTMLElement) openedFrom.current.focus();
            }}
            {...(pending?.description === undefined && { 'aria-describedby': undefined })}
          >
            <div className="space-y-2">
              <AlertDialog.Title className="font-display text-3xl leading-none font-extrabold tracking-tight break-words">
                {pending?.title}
              </AlertDialog.Title>
              {pending?.description !== undefined && (
                <AlertDialog.Description className="text-muted-foreground">
                  {pending.description}
                </AlertDialog.Description>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="destructive"
                className="flex-1"
                onClick={() => {
                  pending?.answer(true);
                }}
              >
                {pending?.confirmLabel}
              </Button>
              <AlertDialog.Cancel asChild>
                <Button variant="outline" className="flex-1">
                  {pending?.cancelLabel ?? 'Cancel'}
                </Button>
              </AlertDialog.Cancel>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Overlay>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
