import { WinstonLogger, WinstonModule } from 'nest-winston';
import { appConfig } from 'src/config/app.config';
import * as winston from 'winston';

// nest-winston spreads an Error's own enumerable properties onto the top level
// of a log record. For an axios error those include `config` (request headers
// carrying the session cookie), `request` (a circular socket object) and
// `response` (the upstream body). None of them may reach log output.
const SENSITIVE_ERROR_FIELDS = ['config', 'request', 'response'] as const;

const normalizeErrorField = (container: Record<string, unknown>) => {
  if (!('error' in container)) return;

  const error = container.error;
  delete container.error;

  if (error === undefined) return;

  if (error instanceof Error) {
    container.error_type = error.name;
    container.error_message = error.message;

    if (!container.stack && error.stack) {
      container.stack = error.stack;
    }

    for (const field of SENSITIVE_ERROR_FIELDS) {
      delete container[field];
    }

    return;
  }

  // Non-Error values can carry arbitrary payloads (e.g. request configs with
  // session cookies) — never serialize them, only record that something was there.
  container.error_type = 'unknown';
};

const normalizeNestMetadata = winston.format((info) => {
  if (Array.isArray(info.stack)) {
    const stack = info.stack.filter(Boolean).join('\n');
    if (stack) {
      info.stack = stack;
    } else {
      delete info.stack;
    }
  }

  normalizeErrorField(info);

  // When the static logger is wired directly to winston (bypassing the
  // nest-winston wrapper), the whole log payload is nested under
  // `info.message` — normalize error fields there, too.
  if (info.message && typeof info.message === 'object') {
    normalizeErrorField(info.message as Record<string, unknown>);
  }

  return info;
});

export function createNestLogger(): WinstonLogger {
  const config = appConfig();
  const appName = config.name;
  const { level } = config.logging;
  const transports: winston.transport[] = [
    new winston.transports.Console({
      level,
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json(),
      ),
    }),
  ];

  // nest-winston types createLogger() as LoggerService, but it actually
  // returns a WinstonLogger instance (see nest-winston winston.providers.js).
  return WinstonModule.createLogger({
    level,
    defaultMeta: {
      environment: process.env.NODE_ENV ?? 'development',
      service: appName,
    },
    format: winston.format.combine(
      winston.format.splat(),
      normalizeNestMetadata(),
    ),
    transports,
  }) as WinstonLogger;
}
