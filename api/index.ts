import { createApp } from '../src/server/app.ts';

// Vercel serverless entry point. vercel.json rewrites every /api/* request
// to this function; the full Express app (same one used locally by
// server.ts) handles routing, auth, and database access.
const app = createApp();

export default app;
