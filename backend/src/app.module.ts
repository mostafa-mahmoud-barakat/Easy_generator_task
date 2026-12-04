import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { environmentValidationSchema } from './config/env.validation';
import { PrismaModule } from './prisma/prisma.module';
import { clientAddress } from './security/client-address';
import {
  DEFAULT_RATE_LIMIT,
  RATE_LIMIT_MESSAGE,
  RATE_LIMIT_WINDOW_MS,
} from './security/rate-limits';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validationSchema: environmentValidationSchema,
    }),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          name: 'default',
          ttl: RATE_LIMIT_WINDOW_MS,
          limit: DEFAULT_RATE_LIMIT,
        },
      ],
      errorMessage: RATE_LIMIT_MESSAGE,
      skipIf: () =>
        process.env.NODE_ENV === 'test' &&
        process.env.DISABLE_THROTTLE === 'true',
      getTracker: (request: Record<string, unknown>) => clientAddress(request),
    }),
    PrismaModule,
    AuthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
