import { ExecutionContext, HttpException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { LoginRateLimitGuard } from './login-rate-limit.guard';

describe('Auth | LoginRateLimitGuard', () => {
  const response = { setHeader: jest.fn() } as unknown as Response;

  beforeEach(() => jest.clearAllMocks());

  it('should allow attempts up to the limit, then send 429 with Retry-After', () => {
    const guard = createGuard({ AUTH_LOGIN_RATE_LIMIT_MAX: 2 });

    expect(guard.canActivate(createContext('127.0.0.1'))).toBe(true);
    expect(guard.canActivate(createContext('127.0.0.1'))).toBe(true);
    expect(() => guard.canActivate(createContext('127.0.0.1'))).toThrow(
      HttpException,
    );
    expect(response.setHeader).toHaveBeenCalledWith(
      'Retry-After',
      expect.any(Number),
    );
  });

  it('should keep separate buckets per IP address', () => {
    const guard = createGuard({ AUTH_LOGIN_RATE_LIMIT_MAX: 1 });

    expect(guard.canActivate(createContext('10.0.0.1'))).toBe(true);
    expect(guard.canActivate(createContext('10.0.0.2'))).toBe(true);
    expect(() => guard.canActivate(createContext('10.0.0.1'))).toThrow(
      HttpException,
    );
    expect(() => guard.canActivate(createContext('10.0.0.2'))).toThrow(
      HttpException,
    );
  });

  it('should fall back to the defaults when the configuration is invalid', () => {
    // Defaults: 10 attempts per 15 minutes per IP.
    const guard = createGuard({
      AUTH_LOGIN_RATE_LIMIT_WINDOW_MS: 'not-a-number',
      AUTH_LOGIN_RATE_LIMIT_MAX: -5,
    });

    for (let attempt = 0; attempt < 10; attempt++) {
      expect(guard.canActivate(createContext('127.0.0.1'))).toBe(true);
    }
    expect(() => guard.canActivate(createContext('127.0.0.1'))).toThrow(
      HttpException,
    );
  });

  function createGuard(overrides: Record<string, unknown> = {}) {
    return new LoginRateLimitGuard(
      new ConfigService({
        AUTH_LOGIN_RATE_LIMIT_WINDOW_MS: 60_000,
        AUTH_LOGIN_RATE_LIMIT_MAX: 100,
        ...overrides,
      }),
    );
  }

  function createContext(ip: string): ExecutionContext {
    const request = {
      ip,
      socket: { remoteAddress: ip },
    } as unknown as Request;
    return {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response,
      }),
    } as unknown as ExecutionContext;
  }
});
