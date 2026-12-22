export function getLogPath(url?: string): string | undefined {
  if (!url) return undefined;

  try {
    return new URL(url, 'http://localhost').pathname;
  } catch {
    return url.split(/[?#]/, 1)[0];
  }
}

export interface SanitizedError {
  error_name?: string;
  error_message?: string;
  error_stack?: string;
}

/**
 * Reduces an unknown thrown value to a loggable shape.
 *
 * Error objects must never be handed to the logger wholesale: axios errors
 * carry `config.headers` (session cookies) and `response.data` (forum HTML
 * that can contain user content), and nest-winston spreads an error's own
 * enumerable properties onto the log record when an Error is passed as the
 * message. Only the name, message and stack are safe to keep.
 */
export function sanitizeError(error: unknown): SanitizedError {
  if (!(error instanceof Error)) return { error_name: 'unknown' };

  return {
    error_name: error.name,
    error_message: error.message,
    error_stack: error.stack,
  };
}
