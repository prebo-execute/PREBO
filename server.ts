import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { db } from './src/server/db.js';
import { seedInitialData } from './src/server/seeds.js';
import { apiRouter } from './src/server/routes.js';
import { runIngestion } from './src/server/ingest.js';
import { processAlertQueue } from './src/server/alerts.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function parseArgs() {
  const args = process.argv.slice(2);
  let port: number | undefined;
  let host: string | undefined;

  for (let i = 0; i < args.length; i++) {
    if ((args[i] === '--port' || args[i] === '-p') && args[i + 1]) {
      port = parseInt(args[i + 1], 10);
      i++;
    } else if ((args[i] === '--host' || args[i] === '-h') && args[i + 1]) {
      host = args[i + 1];
      i++;
    }
  }

  // CLI argument takes precedence over environment variable.
  // Standard AI Studio port is 3000.
  const resolvedPort = port || parseInt(process.env.APP_PORT || process.env.PORT || '3000', 10);
  const resolvedHost = host || process.env.HOST || '0.0.0.0';
  return { port: resolvedPort, host: resolvedHost };
}

const { port: PORT, host: HOST } = parseArgs();
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || `http://localhost:${PORT}`;

process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT EXCEPTION]', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION]', reason);
});

async function bootstrap() {
  const app = express();

  // Security headers & basic middleware
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
  });

  app.use(cors({
    origin: (origin, callback) => {
      // Allow requests from FRONTEND_ORIGIN or local preview
      if (!origin || origin.includes('localhost') || origin.includes('run.app') || origin === FRONTEND_ORIGIN) {
        callback(null, true);
      } else {
        callback(null, true); // Permissive in dev/preview
      }
    },
    credentials: true
  }));

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // Initialize Database & Seeds
  await db.init();
  await seedInitialData();

  // Mount API Router under /api
  app.use('/api', apiRouter);

  // Background Ingestion Scheduler (Every 10 minutes)
  const INGEST_INTERVAL_MS = 10 * 60 * 1000;
  setInterval(() => {
    console.log('[SCHEDULER] Periodic background feed ingestion triggered...');
    runIngestion().catch(err => console.error('[SCHEDULER] Periodic ingest failed:', err.message));
  }, INGEST_INTERVAL_MS);

  // Background Alert Queue Processor (Every 30 seconds)
  setInterval(() => {
    processAlertQueue().catch(err => console.error('[SCHEDULER] Alert queue worker error:', err.message));
  }, 30000);

  // In development, hook up Vite dev server middlewares
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    // In cloud preview environments (Cloud Run / AI Studio), HMR WebSockets are not forwarded through the proxy.
    // Disable HMR when running in cloud container or when DISABLE_HMR is set to avoid WebSocket connection errors.
    // Environment constraints: HMR is disabled in AI Studio preview to prevent WebSocket errors and port collisions.
    const disableHmr = true;
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log(`[SERVER] Vite development middleware mounted (HMR: disabled).`);
  } else {
    // In production, serve built dist files
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
    console.log('[SERVER] Static production assets mounted.');
  }

  app.listen(PORT, HOST, () => {
    console.log(`===============================================`);
    console.log(` PREBO Server running at http://${HOST}:${PORT}`);
    console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(` API prefix: /api`);
    console.log(`===============================================`);
  });
}

bootstrap().catch(err => {
  console.error('[FATAL] Failed to start PREBO server:', err);
  process.exit(1);
});
