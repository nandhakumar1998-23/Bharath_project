import dns from 'node:dns';
import net from 'node:net';

/**
 * DNS fallback for hosts whose system resolver refuses Neon pooler
 * hostnames (observed: ENOTFOUND/REFUSED for `ep-*.aws.neon.tech` via the
 * local router DNS while public resolvers answer fine). `pg` connects via
 * `Socket.connect(port, host)`, so patch that entry point once to inject a
 * lookup that tries the system resolver first and only falls back to a
 * public resolver (via `dns.resolve4/6`, which honor `setServers`) when
 * the system lookup fails. Successful system lookups are unchanged.
 *
 * Import this module before any database connection is made (the app pool
 * in `./index.ts` and `drizzle.config.ts` both do).
 *
 * NOTE: use the default `dns` object methods — named imports from
 * 'node:dns' do not pick up `setServers` here.
 */
dns.setServers(['8.8.8.8', '1.1.1.1']);

function lookupWithFallback(hostname: string, options: any, callback: any) {
  const cb = typeof options === 'function' ? options : callback;
  const opts = options && typeof options === 'object' ? options : {};
  dns.lookup(hostname, opts, (err: any, address: any, family: any) => {
    if (!err) return cb(null, address, family);
    const useV6 = opts.family === 6;
    (useV6 ? dns.resolve6 : dns.resolve4)(hostname, (resolveError: any, addresses: any) => {
      if (resolveError || !addresses?.length) return cb(err, address, family);
      if (opts.all) {
        return cb(null, addresses.map((a: string) => ({ address: a, family: useV6 ? 6 : 4 })));
      }
      return cb(null, addresses[0], useV6 ? 6 : 4);
    });
  });
}

const patchState = globalThis as any;
if (!patchState.__bmartDnsFallbackPatched) {
  patchState.__bmartDnsFallbackPatched = true;
  const originalSocketConnect = net.Socket.prototype.connect as any;
  net.Socket.prototype.connect = function (this: net.Socket, ...args: any[]) {
    try {
      if (args.length === 1 && args[0] && typeof args[0] === 'object') {
        if (!args[0].lookup && args[0].host && !net.isIP(args[0].host)) {
          args[0] = { ...args[0], lookup: lookupWithFallback };
        }
      } else if (typeof args[0] === 'number' && typeof args[1] === 'string' && net.isIP(args[1]) === 0) {
        args = [{ port: args[0], host: args[1], lookup: lookupWithFallback }, ...args.slice(2)];
      }
    } catch {
      // Fall through with the original arguments unchanged.
    }
    return originalSocketConnect.apply(this, args);
  } as any;
}

export {};
