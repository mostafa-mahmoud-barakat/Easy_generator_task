import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import {
  AccessTokenPayload,
  AuthenticatedRequest,
  isMongoObjectId,
} from './authenticated-request';
import { AUTHENTICATION_REQUIRED_MESSAGE } from './auth.messages';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractBearerToken(request.headers.authorization);

    if (!token) {
      throw new UnauthorizedException(AUTHENTICATION_REQUIRED_MESSAGE);
    }

    try {
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(
        token,
        { algorithms: ['HS256'] },
      );
      const subject = payload.sub;

      const tokenId = payload.tokenId;

      if (
        typeof subject !== 'string' ||
        !isMongoObjectId(subject) ||
        typeof tokenId !== 'string' ||
        tokenId.length === 0
      ) {
        throw new UnauthorizedException(AUTHENTICATION_REQUIRED_MESSAGE);
      }

      const activeTokenId = await this.usersService.findActiveTokenId(subject);

      if (activeTokenId !== tokenId) {
        throw new UnauthorizedException(AUTHENTICATION_REQUIRED_MESSAGE);
      }

      request.user = { id: subject, tokenId };
      return true;
    } catch (error: unknown) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new UnauthorizedException(AUTHENTICATION_REQUIRED_MESSAGE);
    }
  }
}

function extractBearerToken(
  authorization: string | string[] | undefined,
): string | null {
  if (typeof authorization !== 'string') {
    return null;
  }

  const [scheme, token, ...extra] = authorization.split(' ');

  if (
    !scheme ||
    scheme.toLowerCase() !== 'bearer' ||
    !token ||
    extra.length > 0
  ) {
    return null;
  }

  return token;
}
