import { TestContainer } from './container/test-container';
import { blockRealNetwork } from './block-network';
import * as crypto from 'crypto';

const restoreNetwork = blockRealNetwork();

beforeAll(() => {
  // Create a randomly-generated temporary secret for testing purposes
  process.env.AUTH_JWT_SECRET = crypto.randomUUID();
});

afterEach(() => {
  TestContainer.destroy();
  jest.resetAllMocks();
});

afterAll(() => {
  restoreNetwork();
});
