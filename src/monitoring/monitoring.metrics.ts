import { makeCounterProvider } from '@willsoto/nestjs-prometheus';

export const HttpTotalRequestsMetric = makeCounterProvider({
  name: 'http_requests_total',
  help: 'The total number of incoming http requests.',
});

export const AuthLoginAttemptsMetric = makeCounterProvider({
  name: 'auth_login_attempts_total',
  help: 'The total number of login attempts, labeled by outcome.',
  labelNames: ['outcome'],
});
