import { http, HttpResponse } from 'msw';
import { TestContainer, createTestContainer } from 'test/container';
import { fakeRequest } from 'test/helpers/fake-request';
import { BookmarksModule } from './bookmarks.module';

describe('Bookmarks | e2e', () => {
  let container: TestContainer;
  let forumRequests: number;

  beforeEach(async () => {
    forumRequests = 0;
    container = await createTestContainer({
      imports: [BookmarksModule],
      enableEndToEnd: true,
      requestHandlers: [
        http.all('https://forum.mods.de/*', () => {
          forumRequests++;
          return HttpResponse.text('');
        }),
      ],
    });
  });

  it.each([
    {},
    { postId: '1' },
    { postId: 'abc', threadId: '1' },
    { postId: '1', threadId: { foo: 'bar' } },
  ])('should reject the invalid bookmark %j', async (body) => {
    const response = await fakeRequest(
      container.app,
      'POST',
      '/bookmarks',
    ).send(body);
    expect(response.statusCode).toBe(400);
    expect(forumRequests).toBe(0);
  });

  it('should reject deleting a non-numeric bookmark id', async () => {
    const response = await fakeRequest(
      container.app,
      'DELETE',
      '/bookmarks/abc',
    ).send();
    expect(response.statusCode).toBe(400);
    expect(forumRequests).toBe(0);
  });

  it('should pass a valid bookmark on to the forum', async () => {
    await fakeRequest(container.app, 'POST', '/bookmarks').send({
      postId: '1',
      threadId: '2',
    });
    expect(forumRequests).toBe(1);
  });
});
