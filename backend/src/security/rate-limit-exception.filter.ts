import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { Response } from 'express';
import { RATE_LIMIT_MESSAGE } from './rate-limits';

@Catch(ThrottlerException)
export class RateLimitExceptionFilter implements ExceptionFilter {
  catch(_exception: ThrottlerException, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    response.status(429).json({
      statusCode: 429,
      message: RATE_LIMIT_MESSAGE,
      error: 'Too Many Requests',
    });
  }
}
