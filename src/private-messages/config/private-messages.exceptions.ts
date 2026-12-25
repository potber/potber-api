import { BadRequestException, NotFoundException } from '@nestjs/common';
import { appExceptions } from 'src/config/app.exceptions';

export const privateMessagesExceptions = {
  findMany: {
    validationFailure: appExceptions.validationFailure,
    unauthorized: appExceptions.unauthorized,
    unknownError: appExceptions.unknown,
  },
  findById: {
    validationFailure: appExceptions.validationFailure,
    unauthorized: appExceptions.unauthorized,
    unknownError: appExceptions.unknown,
    notFound: new NotFoundException(),
  },
  replyOrForward: {
    validationFailure: appExceptions.validationFailure,
    unauthorized: appExceptions.unauthorized,
    unknownError: appExceptions.unknown,
    notFound: new NotFoundException(),
  },
  markAsRead: {
    validationFailure: appExceptions.validationFailure,
    unauthorized: appExceptions.unauthorized,
    unknownError: appExceptions.unknown,
    notFound: new NotFoundException(),
  },
  moveToFolder: {
    validationFailure: appExceptions.validationFailure,
    unauthorized: appExceptions.unauthorized,
    unknownError: appExceptions.unknown,
    notFound: new NotFoundException(),
  },
  delete: {
    validationFailure: appExceptions.validationFailure,
    unauthorized: appExceptions.unauthorized,
    unknownError: appExceptions.unknown,
  },
  send: {
    validationFailure: appExceptions.validationFailure,
    unauthorized: appExceptions.unauthorized,
    unknown: appExceptions.unknown,
    invalidUser: new BadRequestException('Recipient does not exist.'),
  },
};
