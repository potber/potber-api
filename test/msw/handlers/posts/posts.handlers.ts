import { http, HttpResponse } from 'msw';
import { forumConfig } from 'src/config/forum.config';
import { readHandlerMockFile } from 'test/helpers/test-utils';

/**
 * Mocks the forms for creating (`newreply.php`) and editing (`editreply.php`) a post.
 * Only contains the parts of the forum's responses that the API reads. The saved post
 * is part of `threads/create/thread.xml`.
 */
const postForm = (
  script: 'newreply.php' | 'editreply.php',
  response: string,
  onSubmit?: (body: string, url: URL) => void,
) => [
  http.get(`${forumConfig.FORUM_URL}${script}`, () =>
    HttpResponse.text("<input type='hidden' name='token' value='abc123' />"),
  ),
  http.post(`${forumConfig.FORUM_URL}${script}`, async ({ request }) => {
    onSubmit?.(await request.text(), new URL(request.url));
    return HttpResponse.text(response);
  }),
  http.get(`${forumConfig.API_URL}thread.php`, () =>
    HttpResponse.text(readHandlerMockFile('threads/create/thread.xml')),
  ),
];

export const postsHandlers = {
  form: postForm,
  report: {
    success: [
      http.post(`${forumConfig.FORUM_URL}reportpost.php`, () => {
        const html = readHandlerMockFile('posts/report/report.success.html');
        return HttpResponse.text(html, { status: 200 });
      }),
    ],
    notFound: [
      http.post(`${forumConfig.FORUM_URL}reportpost.php`, () => {
        const html = readHandlerMockFile(
          'posts/report/report.failure-not-found.html',
        );
        return HttpResponse.text(html, { status: 200 });
      }),
    ],
    alreadyReported: [
      http.post(`${forumConfig.FORUM_URL}reportpost.php`, () => {
        const html = readHandlerMockFile(
          'posts/report/report.failure-already-reported.html',
        );
        return HttpResponse.text(html, { status: 200 });
      }),
    ],
    unknownFailure: [
      http.post(`${forumConfig.FORUM_URL}reportpost.php`, () => {
        return HttpResponse.text('foo bar', { status: 200 });
      }),
    ],
  },
};
