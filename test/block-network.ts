import * as dns from 'dns';

const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '::1', '::'];

/**
 * Makes every DNS lookup of a non-local host fail. Requests that no mock server
 * intercepts would otherwise silently reach the real forum.
 */
export const blockRealNetwork = () => {
  const lookup = dns.lookup;
  const guardedLookup = (hostname: string, ...args: unknown[]) => {
    if (LOOPBACK_HOSTS.includes(hostname)) {
      return Reflect.apply(lookup, dns, [hostname, ...args]);
    }
    const callback = args[args.length - 1] as (error: Error) => void;
    const error = new Error(
      `Blocked real network request to '${hostname}'. Is the mock server running?`,
    );
    process.nextTick(() => callback(error));
  };
  Object.assign(dns, { lookup: guardedLookup });
  return () => {
    Object.assign(dns, { lookup });
  };
};
