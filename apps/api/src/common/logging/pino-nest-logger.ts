import type { LoggerService } from '@nestjs/common';
import type { Logger } from 'pino';

/** Routes Nest's internal logger through pino so every log line is structured JSON. */
export class PinoNestLogger implements LoggerService {
  constructor(private readonly logger: Logger) {}

  log(message: unknown, ...optional: unknown[]): void {
    this.write('info', message, optional);
  }

  error(message: unknown, ...optional: unknown[]): void {
    this.write('error', message, optional);
  }

  warn(message: unknown, ...optional: unknown[]): void {
    this.write('warn', message, optional);
  }

  debug(message: unknown, ...optional: unknown[]): void {
    this.write('debug', message, optional);
  }

  verbose(message: unknown, ...optional: unknown[]): void {
    this.write('trace', message, optional);
  }

  fatal(message: unknown, ...optional: unknown[]): void {
    this.write('fatal', message, optional);
  }

  private write(
    level: 'info' | 'error' | 'warn' | 'debug' | 'trace' | 'fatal',
    message: unknown,
    optional: unknown[],
  ): void {
    // Nest passes the context name as the last string argument.
    const last = optional.at(-1);
    const context = typeof last === 'string' ? last : undefined;
    const bindings = context === undefined ? {} : { context };

    if (typeof message === 'object' && message !== null) {
      const [msg] = optional;
      this.logger[level](
        { ...bindings, ...message },
        typeof msg === 'string' && msg !== context ? msg : undefined,
      );
      return;
    }
    this.logger[level](bindings, String(message));
  }
}
