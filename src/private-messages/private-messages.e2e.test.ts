import { TestContainer, createTestContainer } from 'test/container';
import { PrivateMessagesModule } from './private-messages.module';
import { privateMessagesHandlers } from 'test/msw/handlers/private-messages/private-messages.handlers';
import { fakeRequest } from 'test/helpers/fake-request';
import { forumConfig } from 'src/config/forum.config';
import { http, HttpResponse } from 'msw';

describe('Private Messages | e2e', () => {
  let container: TestContainer;

  beforeEach(async () => {
    container = await createTestContainer({
      imports: [PrivateMessagesModule],
      enableEndToEnd: true,
    });
  });

  /** Records the forum URLs the API calls during a test. */
  const recordForumRequests = () => {
    const urls: URL[] = [];
    container.mockServer.events.on('request:start', ({ request }) => {
      if (request.url.startsWith(forumConfig.FORUM_URL)) {
        urls.push(new URL(request.url));
      }
    });
    return urls;
  };

  describe('GET /privateMessages', () => {
    it('should return the messages of a single folder', async () => {
      container.mockServer.use(...privateMessagesHandlers.list.success);
      const forumRequests = recordForumRequests();
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages?folder=inbound',
      ).send();
      expect(response.status).toBe(200);
      expect(forumRequests.map((url) => url.searchParams.get('cid'))).toEqual([
        '1',
      ]);
      expect(response.body).toEqual([
        {
          id: '123',
          title: 'Ungelesene Nachricht',
          date: '22:23 8.4.2023',
          folder: 'inbound',
          important: false,
          unread: true,
          sender: { id: '1268185', name: 'Ameisenfutter' },
        },
        {
          id: '456',
          title: 'Gelesene Nachricht 1',
          date: '16:01 31.3.2023',
          folder: 'inbound',
          important: false,
          unread: false,
          sender: { id: '1268185', name: 'Ameisenfutter' },
        },
        {
          id: '789',
          title: 'Gelesene Nachricht 2',
          date: '15:59 31.3.2023',
          folder: 'inbound',
          important: false,
          unread: false,
          sender: { id: '1268185', name: 'Ameisenfutter' },
        },
      ]);
    });

    it('should set the recipient instead of the sender for outbound messages', async () => {
      container.mockServer.use(...privateMessagesHandlers.list.success);
      const forumRequests = recordForumRequests();
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages?folder=outbound',
      ).send();
      expect(response.status).toBe(200);
      expect(forumRequests[0].searchParams.get('cid')).toBe('2');
      expect(response.body[0].sender).toBeUndefined();
      expect(response.body[0].recipient).toEqual({
        id: '1268185',
        name: 'Ameisenfutter',
      });
    });

    it('should query all three folders when no folder is given', async () => {
      container.mockServer.use(...privateMessagesHandlers.list.success);
      const forumRequests = recordForumRequests();
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages',
      ).send();
      expect(response.status).toBe(200);
      expect(forumRequests.map((url) => url.searchParams.get('cid'))).toEqual([
        '1',
        '2',
        '3',
      ]);
      expect(response.body).toHaveLength(9);
      expect(
        response.body.map((message: { folder: string }) => message.folder),
      ).toEqual([
        ...Array(3).fill('inbound'),
        ...Array(3).fill('outbound'),
        ...Array(3).fill('system'),
      ]);
    });

    it('should only return unread messages', async () => {
      container.mockServer.use(...privateMessagesHandlers.list.success);
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages?folder=inbound&unread=true',
      ).send();
      expect(response.status).toBe(200);
      expect(response.body.map((m: { id: string }) => m.id)).toEqual(['123']);
    });

    it('should only return read messages', async () => {
      container.mockServer.use(...privateMessagesHandlers.list.success);
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages?folder=inbound&unread=false',
      ).send();
      expect(response.status).toBe(200);
      expect(response.body.map((m: { id: string }) => m.id)).toEqual([
        '456',
        '789',
      ]);
    });

    it('should skip list items that cannot be parsed', async () => {
      container.mockServer.use(...privateMessagesHandlers.list.corruptedItem);
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages?folder=inbound',
      ).send();
      expect(response.status).toBe(200);
      expect(response.body.map((m: { id: string }) => m.id)).toEqual([
        '456',
        '789',
      ]);
    });

    it('should return 400 due to an invalid folder', async () => {
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages?folder=trash',
      ).send();
      expect(response.status).toBe(400);
    });

    it('should return 401', async () => {
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages',
        { mockSession: false },
      ).send();
      expect(response.status).toBe(401);
    });
  });

  describe('GET /privateMessages/:id', () => {
    it('should parse a system-folder message with sender and avatar', async () => {
      container.mockServer.use(
        ...privateMessagesHandlers.findById.systemWithSender,
      );
      const forumRequests = recordForumRequests();
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages/123',
      ).send();
      expect(response.status).toBe(200);
      expect(forumRequests[0].searchParams.get('mid')).toBe('123');
      expect(response.body).toEqual({
        id: '123',
        title: 'hello world',
        content: 'hello ameisenfutter!',
        unread: false,
        date: '22:23 8.4.2023',
        important: false,
        folder: 'system',
        sender: {
          id: '1342460',
          name: '[potber]äöü²',
          avatarUrl: 'https://forum.mods.de/bb/avatare/arctic.gif',
        },
      });
    });

    it('should parse an important inbound message sent by the system', async () => {
      container.mockServer.use(
        ...privateMessagesHandlers.findById.inboundImportantFromSystem,
      );
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages/999065',
      ).send();
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id: '999065',
        date: '20:44 23.12.2022',
        folder: 'inbound',
        important: true,
        unread: false,
        title: 'Hochgeladener CB wurde freigeschaltet',
        content: `Der CB den du hochgeladen hattest, wurde soeben von einem Admin freigeschaltet.<br />
      <br />
      Du kannst den neuen CB nun in deinem Profil auswählen.<br />
      `,
      });
    });

    it('should parse an outbound message with recipient', async () => {
      container.mockServer.use(
        ...privateMessagesHandlers.findById.outboundWithRecipient,
      );
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages/999430',
      ).send();
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id: '999430',
        date: '16:01 7.1.2023',
        title: 'Foo',
        folder: 'outbound',
        recipient: { id: '33690', name: 'dantoX' },
        important: false,
        unread: false,
        content: 'Foo bar',
      });
    });

    it('should return 404 due to an invalid message id', async () => {
      container.mockServer.use(...privateMessagesHandlers.findById.notFound);
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages/123',
      ).send();
      expect(response.status).toBe(404);
    });

    it('should return 500 due to an unknown error', async () => {
      container.mockServer.use(...privateMessagesHandlers.findById.unknown);
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages/123',
      ).send();
      expect(response.status).toBe(500);
    });

    it('should return 401', async () => {
      const response = await fakeRequest(
        container.app,
        'GET',
        '/privateMessages/123',
        { mockSession: false },
      ).send();
      expect(response.status).toBe(401);
    });
  });

  describe('PUT /privateMessages/:id/markAsUnread', () => {
    it('should succeed', async () => {
      container.mockServer.use(...privateMessagesHandlers.markAsUnread.success);
      const forumRequests = recordForumRequests();
      const response = await fakeRequest(
        container.app,
        'PUT',
        '/privateMessages/123/markAsUnread',
      ).send();
      expect(response.status).toBe(200);
      expect(forumRequests[0].searchParams.get('mid1')).toBe('123');
      expect(forumRequests[0].searchParams.get('sel')).toBe('mur');
    });

    it('should return 404 due to an invalid message id', async () => {
      container.mockServer.use(
        ...privateMessagesHandlers.markAsUnread.notFound,
      );
      const response = await fakeRequest(
        container.app,
        'PUT',
        '/privateMessages/123/markAsUnread',
      ).send();
      expect(response.status).toBe(404);
    });

    it('should return 500 due to an unknown error', async () => {
      container.mockServer.use(...privateMessagesHandlers.markAsUnread.unknown);
      const response = await fakeRequest(
        container.app,
        'PUT',
        '/privateMessages/123/markAsUnread',
      ).send();
      expect(response.status).toBe(500);
    });
  });

  describe('PUT /privateMessages/:id/moveToFolder', () => {
    it.each([
      ['inbound', '1'],
      ['outbound', '2'],
      ['system', '3'],
    ])('should move the message to %s (cid=%s)', async (folder, cid) => {
      container.mockServer.use(...privateMessagesHandlers.moveToFolder.success);
      const forumRequests = recordForumRequests();
      const response = await fakeRequest(
        container.app,
        'PUT',
        '/privateMessages/123/moveToFolder',
      ).send({ folder });
      expect(response.status).toBe(200);
      expect(forumRequests[0].searchParams.get('mid')).toBe('123');
      expect(forumRequests[0].searchParams.get('cid')).toBe(cid);
    });

    it('should return 400 due to an invalid folder', async () => {
      const response = await fakeRequest(
        container.app,
        'PUT',
        '/privateMessages/123/moveToFolder',
      ).send({ folder: 'trash' });
      expect(response.status).toBe(400);
    });

    it('should return 404 due to an invalid message id', async () => {
      container.mockServer.use(
        ...privateMessagesHandlers.moveToFolder.notFound,
      );
      const response = await fakeRequest(
        container.app,
        'PUT',
        '/privateMessages/123/moveToFolder',
      ).send({ folder: 'inbound' });
      expect(response.status).toBe(404);
    });

    it('should return 500 due to an unknown error', async () => {
      container.mockServer.use(...privateMessagesHandlers.moveToFolder.unknown);
      const response = await fakeRequest(
        container.app,
        'PUT',
        '/privateMessages/123/moveToFolder',
      ).send({ folder: 'inbound' });
      expect(response.status).toBe(500);
    });
  });

  describe('DELETE /privateMessages/:id', () => {
    it('should succeed', async () => {
      container.mockServer.use(...privateMessagesHandlers.delete.success);
      const forumRequests = recordForumRequests();
      const response = await fakeRequest(
        container.app,
        'DELETE',
        '/privateMessages/123',
      ).send();
      expect(response.status).toBe(200);
      expect(forumRequests[0].searchParams.get('mid')).toBe('123');
    });

    it('should succeed when the message does not exist', async () => {
      container.mockServer.use(...privateMessagesHandlers.delete.notFound);
      const response = await fakeRequest(
        container.app,
        'DELETE',
        '/privateMessages/123',
      ).send();
      expect(response.status).toBe(200);
    });

    it('should return 500 due to an unknown error', async () => {
      container.mockServer.use(...privateMessagesHandlers.delete.unknown);
      const response = await fakeRequest(
        container.app,
        'DELETE',
        '/privateMessages/123',
      ).send();
      expect(response.status).toBe(500);
    });
  });

  describe('POST /privateMessages', () => {
    it('should be successful', async () => {
      container.mockServer.use(...privateMessagesHandlers.send.success);
      const request = fakeRequest(container.app, 'POST', '/privateMessages');
      const response = await request.send({
        recipientName: '[potber]Kantholz',
        title: 'Hello World!',
        content: 'This is Houston!',
      });
      expect(response.status).toBe(201);
    });

    it('should return 401', async () => {
      const request = fakeRequest(container.app, 'POST', '/privateMessages', {
        mockSession: false,
      });
      const response = await request.send({
        recipientName: '[potber]Kantholz',
        title: 'Hello World!',
        content: 'This is Houston!',
      });
      expect(response.status).toBe(401);
    });

    it('should send the text to the forum unchanged', async () => {
      const bodies: string[] = [];
      container.mockServer.use(
        http.post(`${forumConfig.FORUM_URL}pm`, async ({ request }) => {
          bodies.push(await request.text());
          return HttpResponse.text('gesendet... fertig.');
        }),
      );
      await fakeRequest(container.app, 'POST', '/privateMessages').send({
        recipientName: 'Foo',
        title: '50%20',
        content: 'https://example.com/a%20b',
      });
      expect(bodies[0].split('&')).toEqual([
        'rcpts=0',
        'rcpt=Foo',
        'subj=50%2520',
        'msg=https://example.com/a%2520b',
        'mf_sc=0',
        'submit=Senden %BB',
      ]);
    });

    it('should return 400 due to a too long recipient name', async () => {
      const request = fakeRequest(container.app, 'POST', '/privateMessages');
      const response = await request.send({
        recipientName: 'a'.repeat(256),
        title: 'Hello World!',
        content: 'This is Houston!',
      });
      expect(response.status).toBe(400);
    });

    it('should return 400 due to missing title', async () => {
      const request = fakeRequest(container.app, 'POST', '/privateMessages');
      const response = await request.send({
        recipientName: '[potber]Kantholz',
        title: '',
        content: 'This is Houston!',
      });
      expect(response.status).toBe(400);
      expect(response.body.message).toContain('title should not be empty');
    });

    it('should return 400 due to missing content', async () => {
      const request = fakeRequest(container.app, 'POST', '/privateMessages');
      const response = await request.send({
        recipientName: '[potber]Kantholz',
        title: 'Hello World!',
        content: '',
      });
      expect(response.status).toBe(400);
      expect(response.body.message).toContain('content should not be empty');
    });

    it('should return 400 due to missing recipient name', async () => {
      const request = fakeRequest(container.app, 'POST', '/privateMessages');
      const response = await request.send({
        recipientName: '',
        title: 'Hello World!',
        content: 'This is Houston!',
      });
      expect(response.status).toBe(400);
      expect(response.body.message).toContain(
        'recipientName should not be empty',
      );
    });

    it('should send special characters in the encoding of the forum', async () => {
      const bodies: string[] = [];
      container.mockServer.use(
        http.post(`${forumConfig.FORUM_URL}pm`, async ({ request }) => {
          bodies.push(await request.text());
          return HttpResponse.text('gesendet... fertig.');
        }),
      );
      await fakeRequest(container.app, 'POST', '/privateMessages').send({
        recipientName: 'Müller',
        title: '5 € 😀',
        content: '„Zitat“ …',
      });
      const fields = bodies[0].split('&');
      expect(fields).toContain('rcpt=M%FCller');
      expect(fields).toContain('subj=5 %A4 %26%23128512%3B');
      expect(fields).toContain('msg="Zitat" ...');
    });

    it('should return 400 due to an invalid recipient name', async () => {
      container.mockServer.use(...privateMessagesHandlers.send.invalidUser);
      const request = fakeRequest(container.app, 'POST', '/privateMessages');
      const response = await request.send({
        recipientName: 'non-existant-user',
        title: 'Hello World!',
        content: 'This is Houston!',
      });
      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Recipient does not exist.');
    });
  });

  describe('GET /privateMessages/:id/reply', () => {
    it('should succeed', async () => {
      container.mockServer.use(
        ...privateMessagesHandlers.replyOrForward.success,
      );
      const request = fakeRequest(
        container.app,
        'GET',
        '/privateMessages/123/reply',
      );
      const response = await request.send();
      expect(response.status).toBe(200);
      expect(response.body.recipientName).toBe('[potber]Kantholz');
      expect(response.body.title).toContain('Hello World!');
      expect(response.body.content).toContain(
        '\n------------------------\n[potber]Kantholz schrieb am 26. October 2023 um 17:46:58:',
      );
    });

    it('should return 401', async () => {
      const request = fakeRequest(
        container.app,
        'GET',
        '/privateMessages/123/reply',
        { mockSession: false },
      );
      const response = await request.send();
      expect(response.status).toBe(401);
    });

    it('should return 404 due to invalid message id', async () => {
      container.mockServer.use(
        ...privateMessagesHandlers.replyOrForward.notFound,
      );
      const request = fakeRequest(
        container.app,
        'GET',
        '/privateMessages/123/reply',
      );
      const response = await request.send();
      expect(response.status).toBe(404);
    });

    it('should return 500 due to an unknown error', async () => {
      container.mockServer.use(
        ...privateMessagesHandlers.replyOrForward.unknown,
      );
      const request = fakeRequest(
        container.app,
        'GET',
        '/privateMessages/123/reply',
      );
      const response = await request.send();
      expect(response.status).toBe(500);
    });
  });

  describe('GET /privateMessages/:id/forward', () => {
    it('should succeed', async () => {
      container.mockServer.use(
        ...privateMessagesHandlers.replyOrForward.success,
      );
      const request = fakeRequest(
        container.app,
        'GET',
        '/privateMessages/123/forward',
      );
      const response = await request.send();
      expect(response.status).toBe(200);
      expect(response.body.recipientName).toBe('');
      expect(response.body.title).toContain('Hello World!');
      expect(response.body.content).toContain(
        '\n------------------------\n[potber]Kantholz schrieb am 26. October 2023 um 17:46:58:',
      );
    });

    it('should return 401', async () => {
      const request = fakeRequest(
        container.app,
        'GET',
        '/privateMessages/123/forward',
        { mockSession: false },
      );
      const response = await request.send();
      expect(response.status).toBe(401);
    });
  });
});
