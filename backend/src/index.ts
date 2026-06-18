import express from 'express';
import cors from 'cors';
import cron from 'node-cron';
import { PrismaClient } from '@prisma/client';
import { createRoutes } from './routes/index.js';
import { refreshAllAlerts } from './services/alertService.js';

const PORT = parseInt(process.env.PORT || '3000', 10);

const prisma = new PrismaClient();
const app = express();

app.use(cors());
app.use(express.json());

app.use('/api', createRoutes(prisma));

async function waitForDatabase(retries = 10, interval = 3000) {
  for (let i = 1; i <= retries; i++) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log('[DB] Database connection established');
      return;
    } catch (err) {
      console.log(`[DB] Waiting for database... (attempt ${i}/${retries})`);
      if (i === retries) throw err;
      await new Promise((r) => setTimeout(r, interval));
    }
  }
}

async function bootstrap() {
  await waitForDatabase();

  console.log('[DB] Running migrations...');
  const { exec } = await import('child_process');
  await new Promise<void>((resolve, reject) => {
    exec('npx prisma migrate deploy', { cwd: process.cwd() }, (err, stdout, stderr) => {
      if (stdout) console.log(stdout);
      if (stderr) console.error(stderr);
      if (err) reject(err);
      else resolve();
    });
  }).catch((err) => {
    console.warn('[DB] Migration warning:', err.message);
  });

  console.log('[AlertService] Running initial alert refresh...');
  await refreshAllAlerts(prisma);

  cron.schedule('5 0 * * *', () => {
    console.log('[Cron] Running daily alert refresh at', new Date().toISOString());
    refreshAllAlerts(prisma).catch(console.error);
  });
  console.log('[Cron] Scheduled daily alert refresh at 00:05');

  app.listen(PORT, () => {
    console.log(`[Server] Food Bank API running on port ${PORT}`);
    console.log(`[Server] Health check: http://localhost:${PORT}/api/health`);
  });
}

bootstrap().catch((err) => {
  console.error('Fatal error during bootstrap:', err);
  process.exit(1);
});

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down...');
  await prisma.$disconnect();
  process.exit(0);
});
