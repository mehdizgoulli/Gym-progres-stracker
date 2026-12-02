import type { FastifyRequest } from 'fastify';

/** Identity taken from the verified access token; the only trusted source of a user id. */
export interface AuthUser {
  id: string;
}

export type AuthenticatedRequest = FastifyRequest & { user?: AuthUser };
