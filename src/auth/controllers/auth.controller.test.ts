import { AuthController } from './auth.controller';
import { AuthService } from '../services/auth.service';
import { fakeRequest } from 'test/helpers/fake-request';
import { XmlApiModule } from 'src/xml-api/xml-api.module';
import { EncodingModule } from 'src/encoding/encoding.module';
import { UsersModule } from 'src/users/users.module';
import { UsersService } from 'src/users/services/users.service';
import { HttpModule } from 'src/http/http.module';
import { authHandlers } from 'test/msw/handlers/auth/auth.handlers';
import { defaultMockSession } from 'test/mocks/session';
import { TestContainer, createTestContainer } from 'test/container';
import { http, HttpResponse } from 'msw';
import { forumConfig } from 'src/config/forum.config';

describe('Auth | AuthController', () => {
  let container: TestContainer;

  beforeEach(async () => {
    container = await createTestContainer({
      imports: [HttpModule, EncodingModule, XmlApiModule, UsersModule],
      controllers: [AuthController],
      providers: [AuthService, UsersService],
      enableEndToEnd: true,
    });
  });

  afterEach(() => {
    container.mockServer.close();
  });

  describe('/auth/login', () => {
    it('should be successful', async () => {
      container.mockServer.use(...authHandlers.login.success);
      const request = fakeRequest(container.app, 'POST', '/auth/login');
      const response = await request.send({
        username: 'Foo',
        password: 'Bar',
        lifetime: 3600,
      });
      expect(response.statusCode).toBe(200);
      expect(response.body.access_token).toBeDefined();
    });

    it('should fail with 401', async () => {
      container.mockServer.use(...authHandlers.login.failure);
      const request = fakeRequest(container.app, 'POST', '/auth/login');
      const response = await request.send({
        username: 'Foo',
        password: 'Bar',
        lifetime: 3600,
      });
      expect(response.statusCode).toBe(401);
      expect(response.body).toStrictEqual({
        error: 'Unauthorized',
        message: 'Login failed (possibly due to wrong credentials).',
        statusCode: 401,
      });
    });

    it.each([
      '//evil.example/SSO.php',
      '//forum.mods.de.evil.example/SSO.php',
      '//evilmods.de/SSO.php',
      '//forum.mods.de@evil.example/SSO.php',
      '//127.0.0.1/SSO.php',
      '/SSO.php',
    ])('should not request a session cookie from %s', async (src) => {
      const requestedHosts: string[] = [];
      container.mockServer.use(
        http.post(forumConfig.LOGIN_URL, () =>
          HttpResponse.text(`Erfolgreich eingeloggt <iframe src='${src}'>`),
        ),
        http.get('*/SSO.php', ({ request }) => {
          requestedHosts.push(new URL(request.url).host);
          return new HttpResponse(null);
        }),
      );
      const response = await fakeRequest(
        container.app,
        'POST',
        '/auth/login',
      ).send({ username: 'Foo', password: 'Bar', lifetime: 3600 });
      expect(requestedHosts).toEqual([]);
      expect(response.statusCode).toBe(500);
    });

    it('should not return internal error details', async () => {
      container.mockServer.use(
        http.get(`${forumConfig.API_URL}boards.php`, () =>
          HttpResponse.text('', { status: 503 }),
        ),
        ...authHandlers.login.success,
      );
      const response = await fakeRequest(
        container.app,
        'POST',
        '/auth/login',
      ).send({ username: 'Foo', password: 'Bar', lifetime: 3600 });
      expect(response.statusCode).toBe(401);
      expect(response.body.message).toBe('Unable to create a session.');
    });

    // potber-auth logs users in server-side, so all of them share one IP address.
    it('should not lock out users that share an IP address', async () => {
      const login = () =>
        fakeRequest(container.app, 'POST', '/auth/login').send({
          username: 'Foo',
          password: 'Bar',
          lifetime: 3600,
        });
      container.mockServer.use(...authHandlers.login.failure);
      for (let attempt = 0; attempt < 15; attempt++) await login();

      container.mockServer.use(...authHandlers.login.success);
      expect((await login()).statusCode).toBe(200);
    });

    it('should fail with 403 if the user account has been locked permanently', async () => {
      container.mockServer.use(...authHandlers.login.lockedPermanently);
      const request = fakeRequest(container.app, 'POST', '/auth/login');
      const response = await request.send({
        username: 'Foo',
        password: 'Bar',
        lifetime: 3600,
      });
      expect(response.statusCode).toBe(403);
      expect(response.body).toStrictEqual({
        error: 'Forbidden',
        message:
          'The account has been locked permanently. potber-api does not support permanently locked accounts logging in.',
        statusCode: 403,
      });
    });

    it('should succeed if the user account has been locked termporarily', async () => {
      container.mockServer.use(...authHandlers.login.lockedTemporarily);
      const request = fakeRequest(container.app, 'POST', '/auth/login');
      const response = await request.send({
        username: 'Foo',
        password: 'Bar',
        lifetime: 3600,
      });
      expect(response.statusCode).toBe(200);
      expect(response.body.access_token).toBeDefined();
    });

    it.each([
      ['below the minimum', 30],
      ['above the maximum', 31_536_001],
      ['absurdly large (multi-millennium token)', 99_999_999_999],
    ])('should reject a lifetime %s with 400', async (_label, lifetime) => {
      const request = fakeRequest(container.app, 'POST', '/auth/login');
      const response = await request.send({
        username: 'Foo',
        password: 'Bar',
        lifetime,
      });
      expect(response.statusCode).toBe(400);
    });
  });

  describe('/auth/session', () => {
    it('should return the session details', async () => {
      const request = fakeRequest(container.app, 'GET', '/auth/session');
      const response = await request.send();
      expect(response.statusCode).toBe(200);
      expect(response.body).toStrictEqual(defaultMockSession);
    });

    it('should fail with 401', async () => {
      const request = fakeRequest(container.app, 'GET', '/auth/session', {
        mockSession: false,
      });
      const response = await request.send();
      expect(response.statusCode).toBe(401);
      expect(response.body).toStrictEqual({
        message: 'Unauthorized',
        statusCode: 401,
      });
    });
  });
});
