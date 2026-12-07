import * as dotenv from 'dotenv';
import './dns-fallback.ts';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, type PoolConfig } from 'pg';
import * as schema from './schema.ts';

dotenv.config();

declare global {
  var _postgresPool: Pool | undefined;
}

// Pooled connection strings first. DATABASE_URL is the documented variable;
// POSTGRES_PRISMA_URL / POSTGRES_URL are set automatically by the Vercel
// Neon integration, so deployments using that integration keep working.
export function getConnectionString(): string | undefined {
  return process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL || undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(getConnectionString() || process.env.SQL_HOST);
}

/** First 7 chars of the hostname + region suffix only — never credentials. */
export function getDatabaseHostMasked(): string | null {
  const connectionString = getConnectionString();
  let host: string | undefined;
  if (connectionString) {
    try { host = new URL(connectionString).hostname; } catch { return null; }
  } else {
    host = process.env.SQL_HOST;
  }
  if (!host) return null;
  if (LOCAL_HOSTS.has(host) || host.startsWith('/')) return 'local';
  const labels = host.split('.');
  return `${labels[0].slice(0, 7)}…${labels.slice(-4).join('.')}`;
}

export function isSslEnabled(): boolean {
  const connectionString = getConnectionString();
  if (connectionString) {
    try {
      const url = new URL(connectionString);
      if (url.searchParams.get('sslmode') === 'disable') return false;
      return !LOCAL_HOSTS.has(url.hostname) && !url.hostname.startsWith('/');
    } catch {
      return false;
    }
  }
  const host = process.env.SQL_HOST;
  return Boolean(host && !LOCAL_HOSTS.has(host) && !host.startsWith('/'));
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

function sslForRemote({ sslmode }: { sslmode: string | null }): PoolConfig['ssl'] {
  if (sslmode === 'disable') return false;
  if (sslmode === 'verify-full' || sslmode === 'verify-ca') return { rejectUnauthorized: true };
  // 'require'/'prefer' keep the historical pg semantics; an explicit remote
  // host without sslmode defaults to strict verification (Neon certificates
  // are publicly trusted).
  if (sslmode === 'require' || sslmode === 'prefer') return { rejectUnauthorized: false };
  return { rejectUnauthorized: true };
}

function sslForConnectionString(connectionString: string): PoolConfig['ssl'] {
  try {
    const url = new URL(connectionString);
    if (LOCAL_HOSTS.has(url.hostname) || url.hostname.startsWith('/')) return false;
    return sslForRemote({ sslmode: url.searchParams.get('sslmode') });
  } catch {
    return undefined;
  }
}

function sslForHost(host: string | undefined): PoolConfig['ssl'] {
  if (!host || LOCAL_HOSTS.has(host) || host.startsWith('/')) return false;
  return sslForRemote({ sslmode: null });
}

export const createPool = () => {
  if (!global._postgresPool) {
    const connectionString = getConnectionString();
    global._postgresPool = new Pool({
      ...(connectionString
        ? { connectionString, ssl: sslForConnectionString(connectionString) }
        : {
            host: process.env.SQL_HOST,
            user: process.env.SQL_USER,
            password: process.env.SQL_PASSWORD,
            database: process.env.SQL_DB_NAME,
            ssl: sslForHost(process.env.SQL_HOST),
          }),
      // Serverless instances are short-lived and numerous; keep the per-instance
      // pool small so many concurrent functions cannot exhaust Neon connections.
      max: process.env.VERCEL ? 5 : 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

export const pool = createPool();

export const db = drizzle(pool, { schema });
