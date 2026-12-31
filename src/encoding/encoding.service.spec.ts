import { Test } from '@nestjs/testing';
import { EncodingService } from './encoding.service';

describe('Encoding | EncodingService', () => {
  let encodingService: EncodingService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [],
      providers: [EncodingService],
    }).compile();
    encodingService = await moduleRef.resolve(EncodingService);
  });

  describe('encodeLoginCredentials', () => {
    it('should properly output a username that does not require encoding', () => {
      const username = 'Ameisenfutter';
      const expected = 'Ameisenfutter';
      expect(encodingService.encodeLoginCredentials(username)).toStrictEqual(
        expected,
      );
    });

    it('should properly convert a username that does require encoding', () => {
      const username = '[potber]äöü²';
      const expected = '[potber]%E4%F6%FC%B2';
      expect(encodingService.encodeLoginCredentials(username)).toStrictEqual(
        expected,
      );
    });
  });

  describe('encodeText', () => {
    it('should properly encode a string that does not contain any special characters', () => {
      const input = 'Hello World';
      const expected = 'Hello World';
      expect(encodingService.encodeText(input)).toStrictEqual(expected);
    });

    it('should properly encode a string that does contain special characters', () => {
      const input = '[potber] äöü² äöü² 🦁 &#129409; & lorem ipsum';
      const expected =
        '[potber] %E4%F6%FC%B2 %E4%F6%FC%B2 %26%23129409%3B %26#129409; %26 lorem ipsum';
      expect(encodingService.encodeText(input)).toStrictEqual(expected);
    });
  });

  it('should send characters that ISO-8859-15 does not contain as codes', () => {
    const codes = [...'¤¦¨´¸¼½¾']
      .map((char) => `%26%23${char.codePointAt(0)}%3B`)
      .join('');
    expect(encodingService.encodeText('¤¦¨´¸¼½¾')).toBe(codes);
  });

  describe('percent signs', () => {
    /** Decodes a form value like the forum does. */
    const receive = (value: string) =>
      value.replace(/%([0-9a-f]{2})/gi, (_match, hex) =>
        String.fromCharCode(parseInt(hex, 16)),
      );

    it.each([
      'https://example.com/a%20b?c=%C3%BC',
      '100%',
      '100%25',
      'p%41ss&w+rd',
      '%26 & %2B +',
    ])('should reach the forum unchanged: %p', (input) => {
      expect(receive(encodingService.encodeText(input))).toBe(input);
      expect(receive(encodingService.encodeLoginCredentials(input))).toBe(
        input,
      );
    });
  });

  describe('decodeText', () => {
    it('should properly decode a string containing special characters', () => {
      const input = '[potber]&auml;&ouml;&uuml;&sup2;&#129409;';
      const expected = '[potber]äöü²🦁';
      expect(encodingService.decodeText(input)).toStrictEqual(expected);
    });
  });
});
