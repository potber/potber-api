import { http, HttpResponse } from 'msw';
import { forumConfig } from 'src/config/forum.config';
import { readHandlerMockFile } from 'test/helpers/test-utils';

/**
 * Responds to `GET pm/?a=<action>` with the given body. Any other action
 * returns 404 so tests fail loudly when the service calls an unexpected URL.
 * The body is sent as ISO-8859-15 (latin1) bytes, like the real forum.
 */
const pmGet = (action: string, body: () => string) =>
  http.get(`${forumConfig.FORUM_URL}pm`, ({ request }) => {
    const searchParams = new URL(request.url).searchParams;
    if (searchParams.get('a') !== action)
      return new HttpResponse(null, { status: 404 });
    return new HttpResponse(Buffer.from(body(), 'latin1'), {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=iso-8859-15' },
    });
  });

const fixture = (path: string) => () =>
  readHandlerMockFile(`private-messages/${path}`);

export const privateMessagesHandlers = {
  list: {
    success: [pmGet('0', fixture('list/success.html'))],
    corruptedItem: [pmGet('0', fixture('list/corrupted-item.html'))],
  },
  findById: {
    systemWithSender: [pmGet('2', fixture('message/system-with-sender.html'))],
    inboundImportantFromSystem: [
      pmGet('2', fixture('message/inbound-important-from-system.html')),
    ],
    outboundWithRecipient: [
      pmGet('2', fixture('message/outbound-with-recipient.html')),
    ],
    notFound: [pmGet('2', fixture('message/not-found.html'))],
    unknown: [pmGet('2', fixture('message/unknown.html'))],
  },
  // The service only checks these responses for a confirmation phrase.
  markAsUnread: {
    success: [
      pmGet(
        '22',
        () => 'Die markierten Nachrichten wurden als ungelesen markiert.',
      ),
    ],
    notFound: [pmGet('22', () => 'Fehler: PM nicht gefunden')],
    unknown: [pmGet('22', () => '')],
  },
  moveToFolder: {
    success: [pmGet('20', () => 'Die Nachricht wurde verschoben.')],
    notFound: [pmGet('20', () => 'Fehler: Falsche ID')],
    unknown: [pmGet('20', () => '')],
  },
  delete: {
    success: [pmGet('4', () => 'Die Nachricht wird gel&ouml;scht... fertig.')],
    notFound: [pmGet('4', () => 'Fehler: Falsche ID')],
    unknown: [pmGet('4', () => '')],
  },
  send: {
    success: [
      http.post(`${forumConfig.FORUM_URL}pm`, ({ request }) => {
        const searchParams = new URL(request.url).searchParams;
        if (searchParams.get('a') !== '6')
          return new HttpResponse(null, { status: 404 });
        return HttpResponse.text(
          readHandlerMockFile('private-messages/send/success.html'),
          { status: 200 },
        );
      }),
    ],
    invalidUser: [
      http.post(`${forumConfig.FORUM_URL}pm`, ({ request }) => {
        const searchParams = new URL(request.url).searchParams;
        if (searchParams.get('a') !== '6')
          return new HttpResponse(null, { status: 404 });
        return HttpResponse.text(
          readHandlerMockFile('private-messages/send/invalid-user.html'),
          { status: 200 },
        );
      }),
    ],
    unknown: [
      http.post(`${forumConfig.FORUM_URL}pm`, ({ request }) => {
        const searchParams = new URL(request.url).searchParams;
        if (searchParams.get('a') !== '6')
          return new HttpResponse(null, { status: 404 });
        return HttpResponse.text(
          readHandlerMockFile('private-messages/send/unknown.html'),
          { status: 200 },
        );
      }),
    ],
  },
  replyOrForward: {
    success: [
      http.get(`${forumConfig.FORUM_URL}pm`, ({ request }) => {
        const searchParams = new URL(request.url).searchParams;
        if (searchParams.get('a') !== '5' || !searchParams.get('reply'))
          return new HttpResponse(null, { status: 404 });
        return HttpResponse.text(
          readHandlerMockFile('private-messages/reply-or-forward/success.html'),
          { status: 200 },
        );
      }),
    ],
    notFound: [
      http.get(`${forumConfig.FORUM_URL}pm`, ({ request }) => {
        const searchParams = new URL(request.url).searchParams;
        if (searchParams.get('a') !== '5' || !searchParams.get('reply'))
          return new HttpResponse(null, { status: 404 });
        return HttpResponse.text(
          readHandlerMockFile(
            'private-messages/reply-or-forward/not-found.html',
          ),
          { status: 200 },
        );
      }),
    ],
    unknown: [
      http.get(`${forumConfig.FORUM_URL}pm`, () => {
        return HttpResponse.text(
          readHandlerMockFile('private-messages/reply-or-forward/unknown.html'),
          { status: 200 },
        );
      }),
    ],
  },
};
