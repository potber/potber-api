/**
 * The forum uses ISO-8859-15. It equals ISO-8859-1 except for these characters.
 */
const LATIN_9_BYTES: Record<string, number> = {
  '€': 0xa4,
  Š: 0xa6,
  š: 0xa8,
  Ž: 0xb4,
  ž: 0xb8,
  Œ: 0xbc,
  œ: 0xbd,
  Ÿ: 0xbe,
};

const LATIN_9_REPLACED_CODES = new Set(Object.values(LATIN_9_BYTES));

/** Characters that ISO-8859-15 does not contain, but that have a similar counterpart. */
const REPLACEMENTS: [pattern: RegExp, replacement: string][] = [
  [/\u00a0/g, ' '],
  [/[„“”]/g, '"'],
  [/[‚‘’´]/g, "'"],
  [/[–—]/g, '-'],
  [/…/g, '...'],
];

function getLatin9Byte(char: string): number | undefined {
  const code = char.codePointAt(0);
  if (code > 0xff) return LATIN_9_BYTES[char];
  return LATIN_9_REPLACED_CODES.has(code) ? undefined : code;
}

const toPercent = (byte: number) =>
  `%${byte.toString(16).toUpperCase().padStart(2, '0')}`;

function encodeCharacter(char: string): string {
  const byte = getLatin9Byte(char);
  // Browsers do the same if a form cannot contain a character
  if (byte === undefined) return `%26%23${char.codePointAt(0)}%3B`;
  if (byte > 0x7f || '%&+'.includes(char)) return toPercent(byte);
  return char;
}

/**
 * Encodes a text for which the forum does not convert codes such as `&#8364;`. This applies to
 * private messages and the titles of posts and threads, but not to the text of posts.
 */
export function encodePlainText(input: string): string {
  const text = REPLACEMENTS.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    input,
  );
  return [...text].map(encodeCharacter).join('');
}

/**
 * The forum shows codes such as `&#128512;` in private messages as text. Turns them back into the original characters. Codes of ASCII characters remain, because they
 * could otherwise become HTML.
 */
export function decodeCharacterCodes(input: string): string {
  return input.replace(/&#(\d{3,7});/g, (match, digits: string) => {
    const code = Number(digits);
    const isSurrogate = code >= 0xd800 && code <= 0xdfff;
    if (code < 0xa0 || code > 0x10ffff || isSurrogate) return match;
    return String.fromCodePoint(code);
  });
}
