import {
  ConflictException,
  HttpException,
  HttpStatus,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { appExceptions } from 'src/config/app.exceptions';

const sharedExceptions = {
  unauthorized: appExceptions.unauthorized,
  tooManyRequests: new HttpException(
    'User configuration rate limit exceeded.',
    HttpStatus.TOO_MANY_REQUESTS,
  ),
  unknown: appExceptions.unknown,
  notConfigured: new ServiceUnavailableException(
    'Encrypted user configuration sync is not configured.',
  ),
};

export const userConfigurationExceptions = {
  find: {
    ...sharedExceptions,
    notFound: new NotFoundException('No synced user configuration exists.'),
  },
  write: {
    ...sharedExceptions,
    validationFailure: appExceptions.validationFailure,
    conflict: new ConflictException(
      'The synced user configuration has changed. Fetch and merge it before retrying.',
    ),
  },
  delete: sharedExceptions,
};
