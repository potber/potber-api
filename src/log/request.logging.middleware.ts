import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

@Injectable()
export class RequestLoggingMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    if (req.originalUrl.startsWith('/healthz')) return next();

    Logger.verbose(
      {
        message: 'Incoming request.',
        method: req.method,
        origin: req.header('origin'),
        path: req.path,
      },
      'Request',
    );
    next();
  }
}
