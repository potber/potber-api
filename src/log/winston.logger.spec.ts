import { Logger } from '@nestjs/common';
import * as TransportStream from 'winston-transport';
import { createNestLogger } from './winston.logger';

const SECRET_COOKIE = 'woltlabBBSessionCookie=SECRET_COOKIE_VALUE_12345';

// Captures normalized log records via a winston Transport instead of spying on
// stdout: once a Nest application has booted in the same worker, stdout spies
// silently capture nothing, which makes order-dependent failures.
class CaptureTransport extends TransportStream {
  entries: Record<string, unknown>[] = [];

  log(info: Record<string, unknown>, next: () => void) {
    this.entries.push(info);
    next();
  }
}

// Builds a fresh logger pair (nest-winston wrapper + underlying winston
// instance) with the console transport silenced and a capture transport added.
const makeCapturingLoggers = () => {
  const capture = new CaptureTransport();
  const nestLogger = createNestLogger();
  const rawLogger = nestLogger.getWinstonLogger();

  for (const transport of rawLogger.transports) {
    if (transport.constructor.name === 'ConsoleTransport') {
      transport.silent = true;
    }
  }
  rawLogger.add(capture);

  return { capture, nestLogger, rawLogger };
};

const makeAxiosLikeError = () =>
  Object.assign(new Error('Request failed with status code 500'), {
    isAxiosError: true,
    config: {
      headers: { Cookie: SECRET_COOKIE },
      url: 'https://forum.mods.de/bb/xml/boards.php',
    },
    // Real axios errors carry a circular `request` (ClientRequest) object;
    // a plain stand-in is enough to prove the format layer strips it.
    request: { socket: { remoteAddress: '127.0.0.1' } },
    response: { data: `<html>${SECRET_COOKIE}</html>`, status: 500 },
  });

describe('Log | winston.logger', () => {
  let capture: CaptureTransport;
  let nestLogger: ReturnType<typeof createNestLogger>;

  beforeEach(() => {
    ({ capture, nestLogger } = makeCapturingLoggers());
    Logger.overrideLogger(nestLogger);
  });

  afterEach(() => {
    Logger.overrideLogger(undefined);
  });

  it('strips raw error objects from log records', () => {
    Logger.error(
      {
        duration_ms: 5,
        error: makeAxiosLikeError(),
        message: 'Request failed.',
        method: 'GET',
        path: '/threads/1',
        status_code: 500,
      },
      undefined,
      'Response',
    );

    const entry = capture.entries[0];

    expect(entry.error).toBeUndefined();
    expect(entry.config).toBeUndefined();
    expect(entry.response).toBeUndefined();
    expect(entry.error_type).toBe('Error');
    expect(entry.error_message).toBe('Request failed with status code 500');
    expect(typeof entry.stack).toBe('string');
    expect(JSON.stringify(entry)).not.toContain('SECRET_COOKIE_VALUE_12345');
  });

  it('drops top-level error props spread by nest-winston (ExceptionsHandler path)', () => {
    // Nest's default exception filter logs the raw error object via
    // `Logger.error(error, trace, 'ExceptionsHandler')`; nest-winston then
    // spreads the error's own enumerable props (config, request, response)
    // onto the top level of the log record.
    Logger.error(makeAxiosLikeError(), undefined, 'ExceptionsHandler');

    const entry = capture.entries[0];

    expect(entry.context).toBe('ExceptionsHandler');
    expect(entry.error).toBeUndefined();
    expect(entry.config).toBeUndefined();
    expect(entry.request).toBeUndefined();
    expect(entry.response).toBeUndefined();
    expect(entry.error_type).toBe('Error');
    expect(entry.error_message).toBe('Request failed with status code 500');
    expect(JSON.stringify(entry)).not.toContain('SECRET_COOKIE_VALUE_12345');
  });

  it('normalizes error fields in payloads nested under the log message', () => {
    // Wires winston directly, bypassing the nest-winston wrapper: the whole
    // payload then lands under `info.message` instead of `info.error`.
    const { capture: localCapture, rawLogger: localRaw } =
      makeCapturingLoggers();

    // Three args (msg, meta, ...): winston then nests the object payload
    // under `info.message` instead of treating it as the info record — the
    // shape produced when the static logger is wired directly to winston.
    // The cast is needed because winston's typings only allow a string
    // message alongside meta args, while the runtime accepts any payload.
    localRaw.error(
      {
        error: makeAxiosLikeError(),
        message: 'Request failed.',
      } as unknown as string,
      undefined,
      'Response',
    );

    const entry = localCapture.entries[0] as Record<string, unknown>;
    const payload = entry.message as Record<string, unknown>;

    expect(payload.error).toBeUndefined();
    expect(payload.config).toBeUndefined();
    expect(payload.response).toBeUndefined();
    expect(payload.error_type).toBe('Error');
    expect(JSON.stringify(entry)).not.toContain('SECRET_COOKIE_VALUE_12345');
  });

  it('drops non-Error error values instead of serializing them', () => {
    Logger.error(
      {
        error: { config: { headers: { Cookie: SECRET_COOKIE } } },
        message: 'Request failed.',
      },
      undefined,
      'Response',
    );

    const entry = capture.entries[0];

    expect(entry.error).toBeUndefined();
    expect(entry.error_type).toBe('unknown');
    expect(JSON.stringify(entry)).not.toContain('SECRET_COOKIE_VALUE_12345');
  });
});
