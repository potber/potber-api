import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

/**
 * Adds security headers to all responses. Must be called before Swagger is set up,
 * otherwise its pages are served without them.
 */
export function applySecurityHeaders(app: NestExpressApplication) {
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          frameAncestors: ["'none'"],
          // Would break Swagger on local environments without HTTPS.
          upgradeInsecureRequests: null,
        },
      },
    }),
  );
}
