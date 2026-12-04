import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const API_GLOBAL_PREFIX = 'api';
export const API_DOCS_ROUTE = 'docs';
export const API_DOCS_PATH = `/${API_GLOBAL_PREFIX}/${API_DOCS_ROUTE}`;

export function shouldExposeApiDocs(nodeEnv: string): boolean {
  return nodeEnv === 'development';
}

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Easygenerator assessment API')
    .setDescription(
      'Registration, sign-in, and the authenticated profile. Example passwords and tokens are placeholders and are not credentials for a real account.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description:
          'HS256 access token returned by POST /api/auth/signin. Send Authorization: Bearer <token>.',
      },
      'bearer',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(API_DOCS_ROUTE, app, document, {
    useGlobalPrefix: true,
  });
}
