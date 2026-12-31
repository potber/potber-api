import { TestContainer, createTestContainer } from 'test/container';
import { PostsModule } from './posts.module';
import { postsHandlers } from 'test/msw/handlers/posts/posts.handlers';
import { fakeRequest } from 'test/helpers/fake-request';
import { http, HttpResponse } from 'msw';
import { forumConfig } from 'src/config/forum.config';
import { ThreadsModule } from 'src/threads/threads.module';

describe('Posts | e2e', () => {
  let container: TestContainer;

  beforeEach(async () => {
    container = await createTestContainer({
      imports: [PostsModule, ThreadsModule],
      enableEndToEnd: true,
    });
  });

  describe.each([
    {
      route: 'POST /posts',
      method: 'POST' as const,
      path: '/posts',
      script: 'newreply.php' as const,
      query: '?TID=219501',
      prefix: 'post',
      status: 201,
      confirmation: 'Antwort erstellt',
    },
    {
      route: 'PUT /posts/:id',
      method: 'PUT' as const,
      path: '/posts/1250038718',
      script: 'editreply.php' as const,
      query: '?PID=1250038718',
      prefix: 'edit',
      status: 200,
      confirmation: 'Antwort wurde editiert',
    },
  ])('$route', (test) => {
    const link = "<a href='thread.php?TID=219501&PID=1250038718#reply'>";
    const post = { threadId: '219501', message: 'Hallo' };
    let submissions: { body: string; url: URL }[];

    const mockForum = (response: string) => {
      submissions = [];
      container.mockServer.use(
        ...postsHandlers.form(test.script, response, (body, url) =>
          submissions.push({ body, url }),
        ),
      );
    };
    const send = (body: object) =>
      fakeRequest(container.app, test.method, test.path).send(body);

    it('should save the post and return it', async () => {
      mockForum(`${test.confirmation} ${link}`);
      const response = await send({
        ...post,
        title: 'Für & wider 5 €',
        icon: '37',
        message: 'a=b & c+d 🦁',
        convertUrls: false,
        disableBbCode: true,
        disableEmojis: true,
      });

      expect(response.status).toBe(test.status);
      expect(response.body).toMatchObject({
        id: '1250038718',
        threadId: '219501',
        message: 'das ist der startpost',
      });
      expect(submissions).toHaveLength(1);
      expect(submissions[0].url.search).toBe(test.query);
      expect(submissions[0].body.split('&')).toEqual([
        'token=abc123',
        `${test.prefix}_title=F%FCr %26 wider 5 %A4`,
        `${test.prefix}_icon=37`,
        'message=a=b %26 c%2Bd %26%23129409%3B',
        `${test.prefix}_converturls=0`,
        `${test.prefix}_disablebbcode=1`,
        `${test.prefix}_disablesmilies=1`,
        'submit=Eintragen',
      ]);
    });

    it('should use the defaults for optional fields', async () => {
      mockForum(`${test.confirmation} ${link}`);
      await send(post);
      expect(submissions[0].body.split('&')).toEqual([
        'token=abc123',
        `${test.prefix}_title=`,
        `${test.prefix}_icon=0`,
        'message=Hallo',
        `${test.prefix}_converturls=1`,
        `${test.prefix}_disablebbcode=0`,
        `${test.prefix}_disablesmilies=0`,
        'submit=Eintragen',
      ]);
    });

    it.each([
      [429, 'Du postest zu viel in zu kurzer Zeit'],
      [403, 'Dieser Thread ist geschlossen'],
      [500, 'foo bar'],
    ])('should fail with %i for the response "%s"', async (status, text) => {
      mockForum(text);
      expect((await send(post)).status).toBe(status);
    });

    it('should not mistake a thread title for an error', async () => {
      mockForum(`${test.confirmation} ${link}Dieser Thread ist geschlossen`);
      expect((await send(post)).status).toBe(test.status);
    });

    it('should say that the post was saved if it cannot be located', async () => {
      mockForum(test.confirmation);
      const response = await send(post);
      expect(response.status).toBe(500);
      expect(response.body.message).toBe(
        'The post was saved, but could not be retrieved.',
      );
    });

    it('should fail with 403 without submitting if the user lacks permission', async () => {
      mockForum(test.confirmation);
      container.mockServer.use(
        http.get(`${forumConfig.FORUM_URL}${test.script}`, () =>
          HttpResponse.text('Nicht genug Privilegien'),
        ),
      );
      expect((await send(post)).status).toBe(403);
      expect(submissions).toEqual([]);
    });

    it.each([
      { message: 'Hallo' },
      { ...post, message: ' ' },
      { ...post, message: 'a'.repeat(15001) },
      { ...post, threadId: 'abc' },
      { ...post, icon: '9999' },
    ])('should fail with 400 for invalid input (%#)', async (body) => {
      mockForum(test.confirmation);
      expect((await send(body)).status).toBe(400);
      expect(submissions).toEqual([]);
    });
  });

  describe('GET /posts/:id/quote', () => {
    const quote = async (html: string) => {
      container.mockServer.use(
        http.get(`${forumConfig.FORUM_URL}newreply.php`, () =>
          HttpResponse.text(html),
        ),
      );
      return fakeRequest(container.app, 'GET', '/posts/1/quote').send();
    };

    it('should return the decoded quote', async () => {
      const response = await quote(
        "<textarea name='message' id='message'>[quote]&auml; &amp; b[/quote]</textarea>",
      );
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ message: '[quote]ä & b[/quote]' });
    });

    it('should fail with 404 if the post does not exist', async () => {
      expect((await quote('foo bar')).status).toBe(404);
    });
  });

  describe('POST :id/report', () => {
    it('should be successful', async () => {
      container.mockServer.use(...postsHandlers.report.success);
      const request = fakeRequest(container.app, 'POST', '/posts/123/report');
      const response = await request.send({
        cause: 'foo',
      });
      expect(response.status).toBe(201);
    });

    it('should fail with 401', async () => {
      const request = fakeRequest(container.app, 'POST', '/posts/123/report', {
        mockSession: false,
      });
      const response = await request.send({
        cause: 'foo',
      });
      expect(response.status).toBe(401);
    });

    it('should fail with 400 due to missing or invalid cause', async () => {
      const request = fakeRequest(container.app, 'POST', '/posts/123/report');
      let response = await request.send();
      expect(response.status).toBe(400);
      response = await request.send({
        cause: 123,
      });
      expect(response.status).toBe(400);
    });

    it('should fail with 404 due to invalid post id', async () => {
      container.mockServer.use(...postsHandlers.report.notFound);
      const request = fakeRequest(container.app, 'POST', '/posts/123/report');
      const response = await request.send({
        cause: 'foo',
      });
      expect(response.status).toBe(404);
    });

    it('should fail with 409 due to the post already having been reported', async () => {
      container.mockServer.use(...postsHandlers.report.alreadyReported);
      const request = fakeRequest(container.app, 'POST', '/posts/123/report');
      const response = await request.send({
        cause: 'foo',
      });
      expect(response.status).toBe(409);
    });

    it('should fail with 500 due to an unknown error', async () => {
      container.mockServer.use(...postsHandlers.report.unknownFailure);
      const request = fakeRequest(container.app, 'POST', '/posts/123/report');
      const response = await request.send({
        cause: 'foo',
      });
      expect(response.status).toBe(500);
    });
  });
});
