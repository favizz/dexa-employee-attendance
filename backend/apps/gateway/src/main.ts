import 'dotenv/config';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { originMatcher } from './cors';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Say nothing about the stack (no "X-Powered-By: Express"), and keep personal data out of shared caches.
  app.disable('x-powered-by');
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(self), geolocation=(self), microphone=()',
    });
    if (req.path.startsWith('/api')) res.set('Cache-Control', 'no-store'); // photo responses set their own private cache
    next();
  });
  app.setGlobalPrefix('api');
  const allowOrigin = originMatcher(process.env.CORS_ORIGIN ?? 'http://localhost:5173');
  app.enableCors({ origin: (origin, cb) => cb(null, allowOrigin(origin)), maxAge: 600 });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  // Single-container deployments serve the built React app from here, on the same origin as the API.
  // (With Docker Compose, nginx in the web container does this instead.)
  const staticDir = process.env.STATIC_DIR ? resolve(process.env.STATIC_DIR) : '';
  if (staticDir && existsSync(join(staticDir, 'index.html'))) {
    app.useStaticAssets(staticDir, { index: false, maxAge: '1h' });
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
      res.sendFile(join(staticDir, 'index.html')); // client-side routes such as /employees
    });
  }

  const port = Number(process.env.GATEWAY_PORT ?? process.env.PORT ?? 3000);
  await app.listen(port);
  new Logger('gateway').log(`HTTP API on http://localhost:${port}/api${staticDir ? ` (serving ${staticDir})` : ''}`);
}
bootstrap();
