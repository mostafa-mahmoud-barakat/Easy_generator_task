import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  json,
  urlencoded,
  type ErrorRequestHandler,
  type Request,
  type RequestHandler,
} from 'express';
import helmet from 'helmet';
import { JSON_BODY_LIMIT } from './security/rate-limits';
import { RateLimitExceptionFilter } from './security/rate-limit-exception.filter';
import {
  API_DOCS_PATH,
  API_GLOBAL_PREFIX,
  setupSwagger,
  shouldExposeApiDocs,
} from './security/swagger';

const apiSecurityHeaders = helmet();
const docsSecurityHeaders = helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
});

function allowConfiguredOrigin(
  frontendUrl: string,
): (
  requestOrigin: string | undefined,
  callback: (error: Error | null, origin?: string | false) => void,
) => void {
  return (requestOrigin, callback) => {
    if (requestOrigin === undefined || requestOrigin === frontendUrl) {
      callback(null, frontendUrl);
      return;
    }

    callback(null, false);
  };
}

export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService);
  const frontendUrl = config.getOrThrow<string>('FRONTEND_URL');
  const nodeEnv = config.getOrThrow<string>('NODE_ENV');
  const expressApp = app.getHttpAdapter().getInstance() as {
    set: (name: string, value: unknown) => void;
    disable: (name: string) => void;
  };

  expressApp.set('trust proxy', false);
  expressApp.disable('x-powered-by');
  app.use(securityHeaders);
  app.enableCors({
    origin: allowConfiguredOrigin(frontendUrl),
    methods: ['GET', 'HEAD', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: false,
  });
  app.use(json({ limit: JSON_BODY_LIMIT }));
  app.use(urlencoded({ extended: false, limit: JSON_BODY_LIMIT }));
  app.use(rejectOversizedBody);
  app.setGlobalPrefix(API_GLOBAL_PREFIX);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new RateLimitExceptionFilter());

  if (shouldExposeApiDocs(nodeEnv)) {
    setupSwagger(app);
  }
}

const securityHeaders: RequestHandler = (request, response, next) => {
  if (isApiDocsPath(request)) {
    docsSecurityHeaders(request, response, next);
    return;
  }

  apiSecurityHeaders(request, response, next);
};

function isApiDocsPath(request: Request): boolean {
  const path = (request.originalUrl ?? request.url).split('?')[0] ?? '';
  return path === API_DOCS_PATH || path.startsWith(`${API_DOCS_PATH}/`);
}

const rejectOversizedBody: ErrorRequestHandler = (
  error,
  _request,
  response,
  next,
) => {
  if (!isPayloadTooLarge(error)) {
    next(error);
    return;
  }

  response.status(413).json({
    statusCode: 413,
    message: 'Request body is too large',
    error: 'Payload Too Large',
  });
};

function isPayloadTooLarge(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    (error as { type?: unknown }).type === 'entity.too.large'
  );
}
