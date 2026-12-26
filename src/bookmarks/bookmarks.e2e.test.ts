import { http, HttpResponse } from 'msw';
import { TestContainer, createTestContainer } from 'test/container';
import { fakeRequest } from 'test/helpers/fake-request';
import { forumConfig } from 'src/config/forum.config';
import { BookmarksModule } from './bookmarks.module';
import { bookmarksMockData } from './services/bookmarks.service.spec.includes';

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

  describe('POST /bookmarks', () => {
    // Matches the first bookmark in `bookmarksMockData`.
    const bookmarked = { postId: '1249805857', threadId: '199729' };
    let setBookmarkUrls: URL[];

    const mockForum = (threadPage: string) => {
      setBookmarkUrls = [];
      container.mockServer.use(
        http.get(`${forumConfig.FORUM_URL}thread.php`, () =>
          HttpResponse.text(threadPage),
        ),
        http.get(`${forumConfig.FORUM_URL}async/set-bookmark.php`, (info) => {
          setBookmarkUrls.push(new URL(info.request.url));
          return HttpResponse.text('OK');
        }),
        http.get(`${forumConfig.API_URL}bookmarks.php`, () =>
          HttpResponse.text(bookmarksMockData.normal),
        ),
      );
    };

    const create = (body: object) =>
      fakeRequest(container.app, 'POST', '/bookmarks').send(body);

    it('should create a bookmark', async () => {
      mockForum(`<a onclick="setBookmark(1249805857, 'abc123')">`);
      const response = await create(bookmarked);
      expect(response.statusCode).toBe(201);
      expect(response.body).toMatchObject({ id: '1', postId: '1249805857' });
      expect(setBookmarkUrls.map((url) => url.search)).toEqual([
        '?PID=1249805857&token=abc123',
      ]);
    });

    it('should return the existing bookmark if the post is already bookmarked', async () => {
      mockForum('<html>no bookmark link</html>');
      const response = await create(bookmarked);
      expect(response.statusCode).toBe(201);
      expect(response.body).toMatchObject({ id: '1', postId: '1249805857' });
      expect(setBookmarkUrls).toEqual([]);
    });

    it.each([
      ['another post of a bookmarked thread', { ...bookmarked, postId: '5' }],
      ['a post in another thread', { ...bookmarked, threadId: '5' }],
    ])('should fail with 400 for %s without a link', async (_name, body) => {
      mockForum('<html>no bookmark link</html>');
      const response = await create(body);
      expect(response.statusCode).toBe(400);
      expect(response.body.message).toEqual([
        'post does not exist or cannot be bookmarked',
      ]);
    });
  });
});
