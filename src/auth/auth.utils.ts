/**
 * Minimum length (in characters) required for `AUTH_JWT_SECRET`. Short
 * secrets make the session JWT forgeable, so the API refuses to start with
 * a missing or short secret instead of issuing weakly signed tokens.
 */
export const MIN_JWT_SECRET_LENGTH = 32;

/**
 * Validates the configured JWT signing secret and returns it. Throws when
 * the secret is missing or too short so a weak configuration fails fast at
 * boot.
 */
export function resolveJwtSecret(secret: string | undefined): string {
  if (!secret || secret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(
      `AUTH_JWT_SECRET must be set to a string of at least ${MIN_JWT_SECRET_LENGTH} characters.`,
    );
  }
  return secret;
}

/** Whether the URL points to mods.de or one of its subdomains via HTTPS. */
export function isForumUrl(url: string): boolean {
  if (!URL.canParse(url)) return false;
  const { protocol, hostname } = new URL(url);
  return (
    protocol === 'https:' &&
    (hostname === 'mods.de' || hostname.endsWith('.mods.de'))
  );
}
