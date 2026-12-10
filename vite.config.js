import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const PROJECT_ROOT = path.dirname(fileURLToPath(import.meta.url));

/**
 * Reads .env and .env.local directly from disk and applies them to process.env.
 * Unlike Vite's loadEnv(), this ensures newly populated .env values overwrite
 * previously empty keys inside a restarted Node/Vite process.
 */
function syncDotEnvFiles(mode) {
  const candidates = [
    '.env',
    '.env.local',
    `.env.${mode}`,
    `.env.${mode}.local`,
  ];

  for (const filename of candidates) {
    const filePath = path.join(PROJECT_ROOT, filename);
    if (!fs.existsSync(filePath)) continue;

    const raw = fs.readFileSync(filePath, 'utf8');
    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;

      const eqIndex = line.indexOf('=');
      if (eqIndex <= 0) continue;

      const key = line.slice(0, eqIndex).replace(/^export\s+/, '').trim();
      let value = line.slice(eqIndex + 1).trim();

      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }

      if (key) {
        process.env[key] = value;
      }
    }
  }
}

function attachContactMiddleware(middlewares, mode) {
  middlewares.use('/api/contact', async (req, res, next) => {
    try {
      syncDotEnvFiles(mode);

      const { default: contactHandler } = await import('./api/contact.js');
      await contactHandler(req, res);
    } catch (err) {
      console.error('[local-api] /api/contact error:', err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            ok: false,
            error: 'Internal server error while processing enquiry.',
          })
        );
      } else {
        next(err);
      }
    }
  });
}

/**
 * Local dev/preview server plugin so `/api/contact` runs the same Vercel
 * serverless handler locally without requiring Vercel CLI.
 */
function localApiPlugin() {
  return {
    name: 'forma-local-api',
    configureServer(server) {
      attachContactMiddleware(server.middlewares, server.config.mode || 'development');
    },
    configurePreviewServer(server) {
      attachContactMiddleware(server.middlewares, server.config.mode || 'production');
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiPlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
