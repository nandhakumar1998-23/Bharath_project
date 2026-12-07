import './dns-fallback.ts';
import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL;
const databaseUrl = connectionString ? new URL(connectionString) : null;
const sqlHost = databaseUrl?.hostname || process.env.SQL_HOST;
const sqlDbName = databaseUrl?.pathname.slice(1) || process.env.SQL_DB_NAME;
const user = databaseUrl ? decodeURIComponent(databaseUrl.username) : process.env.SQL_ADMIN_USER;
const password = databaseUrl ? decodeURIComponent(databaseUrl.password) : process.env.SQL_ADMIN_PASSWORD;
const port = databaseUrl ? Number(databaseUrl.port || 5432) : undefined;

if (!sqlHost) {
  throw new Error('Set DATABASE_URL (Neon pooled connection string) or SQL_HOST in environment variables.');
}
if (!sqlDbName) {
  throw new Error('Set DATABASE_URL (Neon pooled connection string) or SQL_DB_NAME in environment variables.');
}
if (!user) {
  throw new Error('Set DATABASE_URL (Neon pooled connection string) or SQL_ADMIN_USER in environment variables.');
}
if (!password) {
  throw new Error('Set DATABASE_URL (Neon pooled connection string) or SQL_ADMIN_PASSWORD in environment variables.');
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
const sslmode = databaseUrl?.searchParams.get('sslmode');
const isLocal = LOCAL_HOSTS.has(sqlHost) || sqlHost.startsWith('/');
const ssl = isLocal || sslmode === 'disable'
  ? false
  : sslmode === 'verify-full' || sslmode === 'verify-ca'
    ? { rejectUnauthorized: true }
    : { rejectUnauthorized: false };

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: {
    host: sqlHost,
    ...(port ? { port } : {}),
    user: user,
    password: password,
    database: sqlDbName,
    ssl,
  },
  verbose: true,
});
