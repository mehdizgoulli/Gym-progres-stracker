import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/form-errors';

export function QueryError({ error, onRetry }: { error: unknown; onRetry: () => unknown }) {
  return (
    <div role="alert" className="space-y-2 text-sm">
      <p className="text-destructive">{errorMessage(error)}</p>
      <Button variant="outline" size="sm" onClick={() => void onRetry()}>
        Try again
      </Button>
    </div>
  );
}
