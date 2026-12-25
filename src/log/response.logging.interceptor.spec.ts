import {
  Controller,
  ExecutionContext,
  Get,
  INestApplication,
  Logger,
  LoggerService,
  Module,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { http, HttpResponse } from 'msw';
import { of, throwError } from 'rxjs';
import * as TransportStream from 'winston-transport';
import { forumConfig } from 'src/config/forum.config';
import { HttpModule } from 'src/http/http.module';
import { HttpService } from 'src/http/http.service';
import { fakeRequest } from 'test/helpers/fake-request';
import { createMockServer } from 'test/msw/create-mock-server';
import { ResponseLoggingInterceptor } from './response.logging.interceptor';
import { createNestLogger } from './winston.logger';

const SECRET_COOKIE = 'woltlabBBSessionCookie=SECRET_COOKIE_VALUE_12345';

const makeAxiosLikeError = () =>
  Object.assign(new Error('Request failed with status code 500'), {
    isAxiosError: true,
    code: 'ERR_BAD_RESPONSE',
    config: {
      headers: { Cookie: SECRET_COOKIE },
      url: `${forumConfig.API_URL}boards.php`,
    },
    response: { data: `<html>${SECRET_COOKIE}</html>`, status: 500 },
    status: 500,
  });

const buildContext = (
  request: { originalUrl: string; method: string; path: string },
  response: { statusCode: number },
): ExecutionContext =>
  ({
    getArgByIndex: (index: number) => (index === 0 ? request : response),
  }) as unknown as ExecutionContext;

const REQUEST_CONTEXT = {
  originalUrl: '/threads/1',
  method: 'GET',
  path: '/threads/1',
};

class CaptureTransport extends TransportStream {
  public entries: unknown[] = [];

  log(info: Record<string, unknown>, next: () => void) {
    this.entries.push(info);
    next();
  }
}

describe('Log | ResponseLoggingInterceptor', () => {
  // Overrides the static logger instance instead of spying on Logger.error, so
  // the static method is never replaced and stays usable by other suites.
  let fakeLogger: LoggerService & { error: jest.Mock; verbose: jest.Mock };

  beforeEach(() => {
    fakeLogger = {
      error: jest.fn(),
      verbose: jest.fn(),
      log: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
      fatal: jest.fn(),
    };
    Logger.overrideLogger(fakeLogger);
  });

  afterEach(() => {
    Logger.overrideLogger(undefined);
  });

  const interceptWithError = (error: unknown) =>
    new ResponseLoggingInterceptor()
      .intercept(buildContext(REQUEST_CONTEXT, { statusCode: 500 }), {
        handle: () => throwError(() => error),
      })
      .subscribe({ error: () => undefined });

  describe('error handling', () => {
    it('never logs the raw error object', () => {
      interceptWithError(makeAxiosLikeError());

      expect(fakeLogger.error).toHaveBeenCalledTimes(1);
      const payload = fakeLogger.error.mock.calls[0][0];

      expect(payload).not.toHaveProperty('error');
      expect(JSON.stringify(payload)).not.toContain(
        'SECRET_COOKIE_VALUE_12345',
      );
    });

    it('logs the sanitized error details', () => {
      interceptWithError(makeAxiosLikeError());

      const payload = fakeLogger.error.mock.calls[0][0];

      expect(payload).toMatchObject({
        error_name: 'Error',
        error_message: 'Request failed with status code 500',
        message: 'Request failed.',
        method: 'GET',
        path: '/threads/1',
        status_code: 500,
      });
      expect(payload.error_stack).toContain(
        'Request failed with status code 500',
      );
      expect(typeof payload.duration_ms).toBe('number');
    });

    it('uses the status carried by the error', () => {
      interceptWithError(
        Object.assign(new Error('Access denied.'), { status: 403 }),
      );

      expect(fakeLogger.error.mock.calls[0][0].status_code).toBe(403);
    });

    it('falls back to status 500 when the error carries no status', () => {
      interceptWithError(new Error('boom'));

      expect(fakeLogger.error.mock.calls[0][0].status_code).toBe(500);
    });
  });

  describe('fulfilled requests', () => {
    it('logs the request at verbose level', () => {
      new ResponseLoggingInterceptor()
        .intercept(buildContext(REQUEST_CONTEXT, { statusCode: 200 }), {
          handle: () => of('data'),
        })
        .subscribe({ error: () => undefined });

      expect(fakeLogger.verbose).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Request fulfilled.',
          method: 'GET',
          path: '/threads/1',
          status_code: 200,
        }),
        'Response',
      );
    });

    it('skips logging for /healthz', () => {
      const originalUrl = '/healthz';
      const handle = jest.fn(() => of('data'));

      new ResponseLoggingInterceptor()
        .intercept(
          buildContext(
            { originalUrl, method: 'GET', path: originalUrl },
            { statusCode: 200 },
          ),
          { handle },
        )
        .subscribe({ error: () => undefined });

      expect(handle).toHaveBeenCalledTimes(1);
      expect(fakeLogger.verbose).not.toHaveBeenCalled();
      expect(fakeLogger.error).not.toHaveBeenCalled();
    });
  });
});

describe('Log | ResponseLoggingInterceptor (end to end)', () => {
  @Controller('session-request')
  class SessionRequestController {
    constructor(private readonly httpService: HttpService) {}

    @Get()
    async fetchBoards() {
      return this.httpService.get(`${forumConfig.API_URL}boards.php`, {
        cookie: SECRET_COOKIE,
      });
    }
  }

  @Module({ imports: [HttpModule], controllers: [SessionRequestController] })
  class SessionRequestModule {}

  let app: INestApplication;
  let mockServer: ReturnType<typeof createMockServer>;
  let capture: CaptureTransport;

  beforeAll(async () => {
    mockServer = createMockServer([
      http.get(`${forumConfig.API_URL}boards.php`, () => {
        return new HttpResponse(null, { status: 500 });
      }),
    ]);

    const moduleRef = await Test.createTestingModule({
      imports: [SessionRequestModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalInterceptors(new ResponseLoggingInterceptor());
    await app.init();

    // The override must happen AFTER boot: Nest's application boot resets the
    // static logger, so installing the logger first would be undone. Routing it
    // into an in-memory transport keeps the production logger format (incl.
    // normalizeNestMetadata) in the loop without relying on stdout capture.
    capture = new CaptureTransport();
    const winstonLogger = createNestLogger();
    const rawLogger = winstonLogger.getWinstonLogger();
    rawLogger.clear();
    rawLogger.add(capture);
    Logger.overrideLogger(winstonLogger);
  });

  afterAll(async () => {
    await app.close();
    mockServer.close();
    Logger.overrideLogger(undefined);
  });

  it('does not leak the session cookie into logs when the upstream request fails', async () => {
    await fakeRequest(app, 'GET', '/session-request').send();

    const entries = capture.entries as Record<string, unknown>[];

    // Nest's default ExceptionsHandler logs the raw axios error separately
    // from the interceptor — both records must be free of the cookie and of
    // the sensitive axios props (config/request/response) nest-winston spreads.
    const exceptionHandlerEntry = entries.find(
      (entry) => entry.context === 'ExceptionsHandler',
    );
    expect(exceptionHandlerEntry).toBeDefined();
    expect(exceptionHandlerEntry.config).toBeUndefined();
    expect(exceptionHandlerEntry.request).toBeUndefined();
    expect(exceptionHandlerEntry.response).toBeUndefined();
    expect(exceptionHandlerEntry.error).toBeUndefined();
    expect(exceptionHandlerEntry.error_type).toBe('AxiosError');

    const logs = JSON.stringify(entries);

    expect(logs).not.toContain('SECRET_COOKIE_VALUE_12345');
    expect(logs).toContain('"message":"Request failed."');
    expect(logs).toContain('"status_code":500');
    expect(logs).toContain(
      '"error_message":"Request failed with status code 500"',
    );
  });
});
