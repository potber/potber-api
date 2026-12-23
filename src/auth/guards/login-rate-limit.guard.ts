import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';

/**
 * Bounds how many login attempts a single IP may make within the window.
 * Login is unauthenticated, so without this control the endpoint can be
 * brute forced or abused to lock forum accounts. Limits are per process;
 * see the README for the environment variables that tune them.
 */
const DEFAULT_WINDOW_MS = 900_000;
const DEFAULT_MAX_ATTEMPTS = 10;
/** Caps tracked IPs so background scanning cannot grow the map forever. */
const MAX_TRACKED_IPS = 10_000;

@Injectable()
export class LoginRateLimitGuard implements CanActivate {
  private readonly attempts = new Map<string, number[]>();
  private readonly windowMs: number;
  private readonly maxAttempts: number;

  constructor(config: ConfigService) {
    this.windowMs = positiveInteger(
      config.get('AUTH_LOGIN_RATE_LIMIT_WINDOW_MS'),
      DEFAULT_WINDOW_MS,
    );
    this.maxAttempts = positiveInteger(
      config.get('AUTH_LOGIN_RATE_LIMIT_MAX'),
      DEFAULT_MAX_ATTEMPTS,
    );
  }

  canActivate(context: ExecutionContext): boolean {
    const { getRequest, getResponse } = context.switchToHttp();
    const request = getRequest<Request>();
    const response = getResponse<Response>();
    const key = request.ip || request.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const recent = (this.attempts.get(key) ?? []).filter(
      (timestamp) => timestamp > now - this.windowMs,
    );

    if (recent.length >= this.maxAttempts) {
      const retryAfterMs = recent[0] + this.windowMs - now;
      response.setHeader('Retry-After', Math.ceil(retryAfterMs / 1000));
      throw new HttpException(
        'Too many login attempts. Please try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    recent.push(now);
    this.attempts.set(key, recent);
    this.prune();
    return true;
  }

  /** Drops the least recently tracked IPs once the map exceeds its cap. */
  private prune() {
    if (this.attempts.size <= MAX_TRACKED_IPS) return;
    for (const key of this.attempts.keys()) {
      if (this.attempts.size <= MAX_TRACKED_IPS) break;
      this.attempts.delete(key);
    }
  }
}

function positiveInteger(value: unknown, fallback: number): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}
