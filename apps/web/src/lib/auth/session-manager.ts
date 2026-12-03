import { authSessionSchema } from '@gym/shared';
import type { AuthSession, UserProfile } from '@gym/shared';
import { z } from 'zod';

import type { ApiClient, RequestAuth } from '@/lib/api/api-client';
import { ApiError } from '@/lib/api/api-error';

export type SessionState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  /** The API could not be reached, so we do not know whether the user is logged in. */
  | { status: 'unavailable' }
  | { status: 'authenticated'; user: UserProfile };

/** Runs a task while no other tab of this browser runs one. */
export type ExclusiveRunner = <T>(task: () => Promise<T>) => Promise<T>;

const FORBIDDEN_OR_UNAUTHORIZED = [401, 403];

/**
 * Owns the access token, in memory only. The API ends a session when a refresh cookie is used
 * twice, so refreshes are shared within a tab and serialized across tabs.
 */
export class SessionManager implements RequestAuth {
  private state: SessionState = { status: 'loading' };
  private accessToken: string | null = null;
  private pendingRefresh: Promise<string | null> | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(
    /** Must not use this manager for auth, or a failed refresh would trigger another one. */
    private readonly client: ApiClient,
    private readonly runExclusive: ExclusiveRunner,
  ) {}

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getState = (): SessionState => this.state;

  getAccessToken(): string | null {
    return this.accessToken;
  }

  refreshAccessToken(): Promise<string | null> {
    this.pendingRefresh ??= this.refresh().finally(() => {
      this.pendingRefresh = null;
    });
    return this.pendingRefresh;
  }

  start(session: AuthSession): void {
    this.accessToken = session.accessToken;
    this.setState({ status: 'authenticated', user: session.user });
  }

  updateUser(user: UserProfile): void {
    if (this.state.status === 'authenticated') this.setState({ status: 'authenticated', user });
  }

  end(): void {
    this.accessToken = null;
    this.setState({ status: 'anonymous' });
  }

  /** Rejects if the API cannot be reached: the cookie would still be valid, so we must not lie. */
  async logout(): Promise<void> {
    await this.runExclusive(() =>
      this.client.request('/auth/logout', { method: 'POST', schema: z.undefined() }),
    );
    this.end();
  }

  private async refresh(): Promise<string | null> {
    try {
      const session = await this.runExclusive(() =>
        this.client.request('/auth/refresh', { method: 'POST', schema: authSessionSchema }),
      );
      this.start(session);
      return session.accessToken;
    } catch (error) {
      if (error instanceof ApiError && FORBIDDEN_OR_UNAUTHORIZED.includes(error.status)) {
        this.end();
      } else if (this.state.status === 'loading') {
        this.setState({ status: 'unavailable' });
      }
      return null;
    }
  }

  private setState(state: SessionState): void {
    this.state = state;
    this.listeners.forEach((listener) => {
      listener();
    });
  }
}
