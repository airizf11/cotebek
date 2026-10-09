// cotebek/src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import basicAuth from 'express-basic-auth';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger:
      process.env.NODE_ENV === 'production'
        ? ['error', 'warn', 'log'] // production: tidak tampilkan debug/verbose
        : ['error', 'warn', 'log', 'debug', 'verbose'], // development: semua level
  });

  app.getHttpAdapter().getInstance().set('trust proxy', true);

  const httpLogger = new Logger('HTTP');

  app.use((req: any, res: any, next: () => void) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      const appId = req.appInfo?.id ?? '-';
      const userId = req.user?.id ?? '-';
      httpLogger.log(
        `${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms | app=${appId} user=${userId}`,
      );
    });
    next();
  });

  app.use(helmet());

  // ✅ CORS — restrict origins per environment
  app.enableCors({
    origin: process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
      : '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip properties not in DTO
      forbidNonWhitelisted: true, // throw error if unknown props sent
      transform: true, // auto-convert types (e.g string "123" → number)
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());

  app.useGlobalInterceptors(new ResponseInterceptor());

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.setGlobalPrefix('cteapi');

  app.enableShutdownHooks(); // ✅ graceful shutdown

  // ─── SWAGGER SETUP ────────────────────────────────────────────
  const swaggerUser = process.env.SWAGGER_USER;
  const swaggerPass = process.env.SWAGGER_PASS;

  // Kalau env di-set → aktifkan Basic Auth guard dulu sebelum Swagger setup
  if (swaggerUser && swaggerPass) {
    app.use(
      ['/cteapi/docs', '/cteapi/docs-json', '/cteapi/docs-yaml'],
      basicAuth({
        users: { [swaggerUser]: swaggerPass },
        challenge: true, // ← munculkan browser login popup
      }),
    );
  }

  const config = new DocumentBuilder()
    .setTitle('CoTEBek API')
    .setDescription(
      'Universal business backend — Laundry, FnB, Arisan, and more.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      // JWT auth button di UI
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'JWT',
    )
    .addApiKey(
      // x-api-key button di UI
      { type: 'apiKey', in: 'header', name: 'x-api-key' },
      'ApiKey',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('cteapi/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true, // token tidak hilang saat refresh
    },
  });
  // ──────────────────────────────────────────────────────────────

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
