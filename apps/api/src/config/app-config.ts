import type { Env } from './env.schema.js';

/** Typed, validated configuration. The only place the rest of the app reads env from. */
export class AppConfig {
  constructor(private readonly env: Env) {}

  get<K extends keyof Env>(key: K): Env[K] {
    return this.env[key];
  }

  get isProduction(): boolean {
    return this.env.NODE_ENV === 'production';
  }
}
