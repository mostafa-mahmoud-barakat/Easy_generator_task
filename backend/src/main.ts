import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';

const URL_PATTERN = /[a-z][a-z0-9+.-]*:\/\/\S+/gi;

function toSafeErrorMessage(error: unknown): string {
  const message =
    error instanceof Error ? error.message : 'Unknown startup error';

  return message.replace(URL_PATTERN, '[redacted-url]');
}

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');

  try {
    const app = await NestFactory.create(AppModule, { bodyParser: false });
    configureApp(app);
    app.enableShutdownHooks();

    const configService = app.get(ConfigService);
    const port = Number(configService.getOrThrow<number>('PORT'));
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('PORT must be an integer between 1 and 65535');
    }

    await app.listen(port);
    logger.log(`Application listening on port ${port} with global prefix /api`);
  } catch (error: unknown) {
    logger.error(`Failed to start application: ${toSafeErrorMessage(error)}`);
    process.exit(1);
  }
}

void bootstrap();
