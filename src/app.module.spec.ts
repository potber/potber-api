import { createTestContainer } from 'test/container';
import { fakeRequest } from 'test/helpers/fake-request';
import { AppModule } from './app.module';

describe('App | AppModule', () => {
  it('should not expose process metrics', async () => {
    const { app } = await createTestContainer({
      imports: [AppModule],
      enableEndToEnd: true,
    });
    const response = await fakeRequest(app, 'GET', '/metrics').send();
    await app.close();
    expect(response.statusCode).toBe(404);
  });
});
