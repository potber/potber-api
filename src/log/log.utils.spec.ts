import { getLogPath, sanitizeError } from './log.utils';

describe('getLogPath', () => {
  it.each([
    ['/threads?token=secret', '/threads'],
    ['https://forum.mods.de/thread.php?TID=123#post', '/thread.php'],
    ['/healthz', '/healthz'],
  ])('removes sensitive URL components from %s', (url, expected) => {
    expect(getLogPath(url)).toBe(expected);
  });

  it('preserves an absent URL', () => {
    expect(getLogPath()).toBeUndefined();
  });
});

describe('sanitizeError', () => {
  it('keeps only the name, message and stack of an Error', () => {
    const error = new Error('Request failed with status code 500');

    expect(sanitizeError(error)).toEqual({
      error_name: 'Error',
      error_message: 'Request failed with status code 500',
      error_stack: error.stack,
    });
  });

  it('never exposes own properties of an error such as axios request configs', () => {
    const error = Object.assign(
      new Error('Request failed with status code 500'),
      {
        config: {
          headers: {
            Cookie: 'woltlabBBSessionCookie=SECRET_COOKIE_VALUE_12345',
          },
          url: 'https://forum.mods.de/bb/xml/boards.php',
        },
        response: {
          data: '<html>SECRET_COOKIE_VALUE_12345</html>',
          status: 500,
        },
      },
    );

    const sanitized = sanitizeError(error);

    expect(Object.keys(sanitized)).toEqual([
      'error_name',
      'error_message',
      'error_stack',
    ]);
    expect(JSON.stringify(sanitized)).not.toContain(
      'SECRET_COOKIE_VALUE_12345',
    );
  });

  it.each([[{ config: {} }], ['a string'], [undefined], [null]])(
    'records non-Error values as unknown without serializing them (%s)',
    (value) => {
      expect(sanitizeError(value)).toEqual({ error_name: 'unknown' });
    },
  );
});
