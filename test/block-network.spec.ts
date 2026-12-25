import axios from 'axios';

describe('blockRealNetwork', () => {
  // `.invalid` never resolves (RFC 2606), so this stays offline even without the guard.
  it('should block requests that no mock server intercepts', async () => {
    await expect(axios.get('https://forum.invalid/')).rejects.toThrow(
      "Blocked real network request to 'forum.invalid'",
    );
  });
});
