import { http, HttpResponse } from 'msw';
import { forumConfig } from 'src/config/forum.config';
import { TestContainer, createTestContainer } from 'test/container';
import { fakeRequest } from 'test/helpers/fake-request';
import { defaultMockSession } from 'test/mocks/session';
import { BoardCategoriesModule } from '../board-categories.module';
import { boardOverviewXmlMockData } from '../services/board-categories.service.spec.includes';

describe('BoardCategories | Controller', () => {
  let container: TestContainer;
  let cookies: string[];

  beforeEach(async () => {
    cookies = [];
    container = await createTestContainer({
      imports: [BoardCategoriesModule],
      enableEndToEnd: true,
      requestHandlers: [
        http.get(`${forumConfig.API_URL}boards.php`, ({ request }) => {
          cookies.push(request.headers.get('cookie'));
          return HttpResponse.text(boardOverviewXmlMockData.full);
        }),
      ],
    });
  });

  describe('GET /boardCategories', () => {
    it("should return the categories visible to the user's session", async () => {
      const response = await fakeRequest(
        container.app,
        'GET',
        '/boardCategories',
      ).send();
      expect(response.statusCode).toBe(200);
      expect(response.body[0]).toMatchObject({ id: '6', name: 'Allgemeines' });
      expect(response.body[0].boards[1]).toMatchObject({
        id: '14',
        name: 'Public Offtopic',
        categoryId: '6',
      });
      expect(cookies).toEqual([defaultMockSession.cookie]);
    });

    it('should fail with 401 without contacting the forum', async () => {
      const response = await fakeRequest(
        container.app,
        'GET',
        '/boardCategories',
        { mockSession: false },
      ).send();
      expect(response.statusCode).toBe(401);
      expect(cookies).toEqual([]);
    });
  });
});
