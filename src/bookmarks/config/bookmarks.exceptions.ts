import { BadRequestException } from '@nestjs/common';
import { appExceptions } from 'src/config/app.exceptions';

export const bookmarksExceptions = {
  findAll: {
    unauthorized: appExceptions.unauthorized,
    unknown: appExceptions.unknown,
  },
  summary: {
    unauthorized: appExceptions.unauthorized,
    unknown: appExceptions.unknown,
  },
  create: {
    validationFailure: appExceptions.validationFailure,
    unauthorized: appExceptions.unauthorized,
    unknown: appExceptions.unknown,
    invalidPost: new BadRequestException([
      'post does not exist or cannot be bookmarked',
    ]),
  },
  delete: {
    validationFailure: appExceptions.validationFailure,
    unauthorized: appExceptions.unauthorized,
    notFound: appExceptions.notFound,
    unknown: appExceptions.unknown,
  },
};
