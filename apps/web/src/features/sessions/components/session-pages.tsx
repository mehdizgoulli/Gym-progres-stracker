'use client';

import { todayInTimezone } from '@gym/shared';
import Link from 'next/link';

import { QueryError } from '@/components/query-error';
import { Skeleton } from '@/components/ui/skeleton';
import { useTemplate } from '@/features/templates';
import { isMissing } from '@/lib/api/retry';
import { useUserSettings } from '@/lib/auth/use-user-settings';

import { useWorkoutSession } from '../hooks';
import { fieldsForNewSession, fieldsFromSession } from '../session-form';

import { SessionDetail } from './session-detail';
import { SessionEditor } from './session-editor';

export function NewSession({ templateId }: { templateId: string | undefined }) {
  const { timezone } = useUserSettings();
  if (templateId !== undefined) return <NewSessionFromTemplate templateId={templateId} />;
  return <SessionEditor initialFields={fieldsForNewSession(today(timezone))} />;
}

function NewSessionFromTemplate({ templateId }: { templateId: string }) {
  const { timezone } = useUserSettings();
  const query = useTemplate(templateId);
  if (query.isPending) return <Skeleton className="h-64 w-full" />;
  if (query.isError) {
    return <LoadError what="template" error={query.error} onRetry={query.refetch} />;
  }
  return (
    <SessionEditor
      key={templateId}
      templateId={templateId}
      initialFields={fieldsForNewSession(today(timezone), query.data)}
    />
  );
}

export function EditSession({ id }: { id: string }) {
  const query = useWorkoutSession(id);
  if (query.isPending) return <Skeleton className="h-64 w-full" />;
  if (query.isError) {
    return <LoadError what="workout" error={query.error} onRetry={query.refetch} />;
  }
  return <SessionEditor key={id} sessionId={id} initialFields={fieldsFromSession(query.data)} />;
}

export function ViewSession({ id, friendId }: { id: string; friendId?: string }) {
  const query = useWorkoutSession(id, friendId);
  if (query.isPending) return <Skeleton className="h-64 w-full" />;
  if (query.isError) {
    return <LoadError what="workout" error={query.error} onRetry={query.refetch} />;
  }
  return <SessionDetail session={query.data} isReadOnly={friendId !== undefined} />;
}

interface LoadErrorProps {
  what: string;
  error: unknown;
  onRetry: () => unknown;
}

function LoadError({ what, error, onRetry }: LoadErrorProps) {
  if (!isMissing(error)) return <QueryError error={error} onRetry={onRetry} />;
  return (
    <p>
      This {what} does not exist.{' '}
      <Link href="/workouts" className="underline underline-offset-4">
        Back to workouts
      </Link>
    </p>
  );
}

const today = (timezone: string) => todayInTimezone(timezone, new Date());
