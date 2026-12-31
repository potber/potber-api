import {
  decodeCharacterCodes,
  encodePrivateMessage,
} from './private-message.encoding';

describe('Encoding | private messages', () => {
  it.each([
    ['ASCII characters', 'Hello (World)!\n', 'Hello (World)!\n'],
    ['form control characters', '100% a+b & %20', '100%25 a%2Bb %26 %2520'],
    ['umlauts', 'äöüß»', '%E4%F6%FC%DF%BB'],
    ['ISO-8859-15 characters', '€ŠšŽžŒœŸ', '%A4%A6%A8%B4%B8%BC%BD%BE'],
    ['characters missing in ISO-8859-15', '½¤', '%26%23189%3B%26%23164%3B'],
    ['emojis', '😀', '%26%23128512%3B'],
    ['typographic characters', '„a“ ‚b‘ c’s – d…', `"a" 'b' c's - d...`],
    ['non-breaking spaces', 'a\u00a0b', 'a b'],
  ])('should encode %s', (_name, input, expected) => {
    expect(encodePrivateMessage(input)).toBe(expected);
  });

  it('should decode the codes of characters that the forum cannot store', () => {
    expect(decodeCharacterCodes('&#128512; &#189; &#8222;')).toBe('😀 ½ „');
  });

  it.each([
    '&#60;',
    '&#060;',
    '&#0000060;',
    '&#150;',
    '&#55357;',
    '&#9999999;',
  ])('should not decode %s', (code) => {
    expect(decodeCharacterCodes(code)).toBe(code);
  });
});
