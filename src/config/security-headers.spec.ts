import { NestExpressApplication } from '@nestjs/platform-express';
import { AppController } from 'src/app.controller';
import { createTestContainer } from 'test/container';
import { fakeRequest } from 'test/helpers/fake-request';
import { applySecurityHeaders } from './security-headers';

describe('Config | applySecurityHeaders', () => {
  it('should send security headers and hide the framework', async () => {
    const { module } = await createTestContainer({
      controllers: [AppController],
      enableEndToEnd: true,
    });
    const app = module.createNestApplication<NestExpressApplication>();
    applySecurityHeaders(app);
    await app.init();

    const { headers } = await fakeRequest(app, 'GET', '/healthz').send();
    await app.close();

    expect(headers['x-powered-by']).toBeUndefined();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['content-security-policy']).toContain(
      "frame-ancestors 'none'",
    );
  });
});
