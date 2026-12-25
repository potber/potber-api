import { Transform } from 'class-transformer';

/**
 * Implicit conversion does not properly convert boolean strings, so we need to
 * handle those manually. A missing value stays `undefined` so optional filters
 * can tell "not provided" apart from "false".
 */
export function TransformBooleanString(key: string) {
  return Transform(({ obj }) => {
    if (typeof obj[key] === 'boolean') return obj[key];
    else if (typeof obj[key] === 'undefined') return undefined;
    else if (typeof obj[key] === 'string')
      return obj[key].toLowerCase() === 'true';
  });
}
