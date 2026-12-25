import { http, HttpResponse } from 'msw';
import { BoardsModule } from 'src/boards/boards.module';
import { PostsModule } from 'src/posts/posts.module';
import { PrivateMessagesModule } from 'src/private-messages/private-messages.module';
import { ThreadsModule } from 'src/threads/threads.module';
import { UsersModule } from 'src/users/users.module';
import { createTestContainer } from 'test/container/create-test-container';
import { TestContainer } from 'test/container/test-container';
import { fakeRequest } from 'test/helpers/fake-request';

const post = { threadId: '1', message: 'Hello' };

const routes: ['GET' | 'POST' | 'PUT' | 'DELETE', string, object?][] = [
  ['GET', '/boards/:id'],
  ['GET', '/threads/:id'],
  ['GET', '/users/:id'],
  ['GET', '/posts/:id?threadId=1'],
  ['GET', '/posts/:id/quote'],
  ['PUT', '/posts/:id', post],
  ['POST', '/posts/:id/report', { cause: 'Spam' }],
  ['GET', '/privateMessages/:id'],
  ['GET', '/privateMessages/:id/reply'],
  ['GET', '/privateMessages/:id/forward'],
  ['PUT', '/privateMessages/:id/markAsUnread'],
  ['PUT', '/privateMessages/:id/moveToFolder', { folder: 'inbound' }],
  ['DELETE', '/privateMessages/:id'],
];

describe('Upstream request parameters | e2e', () => {
  let container: TestContainer;
  let forumUrls: URL[];
  let forumBodies: string[];

  // The shared `afterEach` closes the mock server, so every test needs its own container.
  beforeEach(async () => {
    forumUrls = [];
    forumBodies = [];
    container = await createTestContainer({
      imports: [
        BoardsModule,
        PostsModule,
        PrivateMessagesModule,
        ThreadsModule,
        UsersModule,
      ],
      enableEndToEnd: true,
      requestHandlers: [
        http.all(/^https:\/\/(forum|my)\.mods\.de\//, async ({ request }) => {
          forumUrls.push(new URL(request.url));
          forumBodies.push(await request.text());
          return HttpResponse.text('');
        }),
      ],
    });
  });

  afterEach(async () => {
    await container.app.close();
  });

  describe.each(routes)('%s %s', (method, route, body) => {
    const send = (id: string) =>
      fakeRequest(container.app, method, route.replace(':id', id)).send(body);

    it.each(['1%26a%3D4%26mid%3D5', '1%23', '..%2Fadmin', '1%0A', 'abc'])(
      'should reject the id %s without contacting the forum',
      async (id) => {
        const response = await send(id);
        expect(forumUrls).toEqual([]);
        expect(response.statusCode).toBe(400);
      },
    );

    it('should forward a numeric id', async () => {
      await send('123');
      expect(`${forumUrls[0]} ${forumBodies[0]}`).toMatch(/\b123\b/);
    });
  });

  describe('GET /usernames', () => {
    it.each(['foo&v=bar#baz', 'Jürgen', '100% +1'])(
      'should send %s as a single parameter',
      async (startsWith) => {
        await fakeRequest(
          container.app,
          'GET',
          `/usernames?startsWith=${encodeURIComponent(startsWith)}`,
        ).send();
        expect(forumUrls).toHaveLength(1);
        expect([...forumUrls[0].searchParams]).toEqual([['v', startsWith]]);
      },
    );
  });
});
