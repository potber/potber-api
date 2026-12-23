import { MIN_JWT_SECRET_LENGTH, resolveJwtSecret } from './auth.utils';

describe('Auth | resolveJwtSecret', () => {
  it('returns the secret when it meets the minimum length', () => {
    const secret = 'a'.repeat(MIN_JWT_SECRET_LENGTH);

    expect(resolveJwtSecret(secret)).toBe(secret);
  });

  it.each([
    ['undefined', undefined],
    ['empty string', ''],
    ['short secret', 'imnotarealsecret'],
    [
      'secret one character below the minimum',
      'a'.repeat(MIN_JWT_SECRET_LENGTH - 1),
    ],
  ])('throws for %s', (_label, secret) => {
    expect(() => resolveJwtSecret(secret)).toThrow(
      new RegExp(`at least ${MIN_JWT_SECRET_LENGTH} characters`),
    );
  });
});
