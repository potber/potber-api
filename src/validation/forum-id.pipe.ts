import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

const FORUM_ID_REGEX = /^[0-9]{1,20}$/;

/**
 * Only lets numeric forum ids pass. Ids end up in upstream forum URLs, so anything
 * else could inject additional request parameters or change the path.
 */
@Injectable()
export class ForumIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!FORUM_ID_REGEX.test(value)) {
      throw new BadRequestException('id must be a numeric string');
    }
    return value;
  }
}
