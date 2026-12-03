import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { confirmAction } from './confirm';

/**
 * Asks before closing the tab or following a link while there are unsaved changes. Next.js has no
 * way to block its own back button, so that one is not covered.
 */
export function useUnsavedChangesGuard(hasChanges: boolean): void {
  const router = useRouter();

  useEffect(() => {
    if (!hasChanges) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    const onClick = (event: MouseEvent) => {
      const link =
        event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      const opensElsewhere = event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0;
      if (!link || opensElsewhere || link.origin !== window.location.origin) return;
      event.preventDefault();
      event.stopPropagation();
      void confirmAction({
        title: 'Leave without saving?',
        description: 'What you changed on this page will be lost.',
        confirmLabel: 'Leave',
        cancelLabel: 'Stay here',
      }).then((isConfirmed) => {
        if (isConfirmed) router.push(`${link.pathname}${link.search}`);
      });
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClick, { capture: true });
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClick, { capture: true });
    };
  }, [hasChanges, router]);
}
