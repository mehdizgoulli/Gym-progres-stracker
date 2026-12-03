export interface ConfirmQuestion {
  title: string;
  description?: string;
  /** The verb of the action: "Delete", not "OK". */
  confirmLabel: string;
  cancelLabel?: string;
}

export interface PendingConfirm extends ConfirmQuestion {
  answer: (isConfirmed: boolean) => void;
}

let pending: PendingConfirm | null = null;
const listeners = new Set<() => void>();

function setPending(next: PendingConfirm | null): void {
  pending = next;
  for (const listener of listeners) listener();
}

/** Our own `window.confirm`: shown by ConfirmHost, resolves to true only if the user agrees. */
export function confirmAction(question: ConfirmQuestion): Promise<boolean> {
  pending?.answer(false);
  return new Promise((resolve) => {
    setPending({
      ...question,
      answer: (isConfirmed) => {
        setPending(null);
        resolve(isConfirmed);
      },
    });
  });
}

export const confirmStore = {
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getPending: () => pending,
};
