import * as dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { createApp, ensureDatabaseSchema } from './src/server/app.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Local development entry point only: this long-lived server (Vite middleware
// in development, static dist/ in production) is used by `npm run dev`.
// Production on Vercel uses the serverless entry in api/index.ts instead,
// which exports the same Express app from src/server/app.ts.
async function startServer() {
  const app = createApp();
  const PORT = Number(process.env.PORT || 3000);

  try {
    await ensureDatabaseSchema();
  } catch (error) {
    console.error('Database schema check failed at startup; continuing so /api/health can report status:', error);
  }

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`B-Mart server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
