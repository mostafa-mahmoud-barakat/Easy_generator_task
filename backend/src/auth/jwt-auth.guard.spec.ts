import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import jwt from 'jsonwebtoken';
import { UsersService } from '../users/users.service';
import { AuthenticatedRequest } from './authenticated-request';
import { JwtAuthGuard } from './jwt-auth.guard';

const secret = 'guard-test-secret-with-32-characters';
const userId = '507f1f77bcf86cd799439011';
const tokenId = 'active-token-id';

describe('JwtAuthGuard', () => {
  const findActiveTokenId = jest.fn();
  let guard: JwtAuthGuard;
  let jwtService: JwtService;

  beforeEach(async () => {
    findActiveTokenId.mockReset();
    findActiveTokenId.mockResolvedValue(tokenId);

    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret,
          signOptions: { algorithm: 'HS256', expiresIn: 3600 },
          verifyOptions: { algorithms: ['HS256'] },
        }),
      ],
      providers: [
        JwtAuthGuard,
        { provide: UsersService, useValue: { findActiveTokenId } },
      ],
    }).compile();

    guard = moduleRef.get(JwtAuthGuard);
    jwtService = moduleRef.get(JwtService);
  });

  it('accepts a valid bearer token and attaches the subject', async () => {
    const request = requestWith(bearer());

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.user).toEqual({ id: userId, tokenId });
    expect(findActiveTokenId).toHaveBeenCalledWith(userId);
  });

  it('accepts a lowercase bearer scheme', async () => {
    const request = requestWith(`bearer ${signedToken()}`);

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.user).toEqual({ id: userId, tokenId });
  });

  it('rejects a missing token', async () => {
    await expectUnauthorized(requestWith(undefined));
  });

  it('rejects a malformed bearer header', async () => {
    await expectUnauthorized(requestWith('Bearer'));
    await expectUnauthorized(requestWith('Token abc.def.ghi'));
  });

  it('rejects an invalid token', async () => {
    await expectUnauthorized(requestWith('Bearer not-a-jwt'));
    await expectUnauthorized(
      requestWith(
        `Bearer ${jwt.sign({ sub: userId }, 'different-secret-32-characters-long', { algorithm: 'HS256', expiresIn: 60 })}`,
      ),
    );
  });

  it('rejects an expired token', async () => {
    const expired = jwt.sign(
      { sub: userId, tokenId, exp: Math.floor(Date.now() / 1000) - 10 },
      secret,
      { algorithm: 'HS256' },
    );

    await expectUnauthorized(requestWith(`Bearer ${expired}`));
  });

  it('rejects a token whose subject is not a MongoDB ObjectId', async () => {
    await expectUnauthorized(
      requestWith(
        `Bearer ${jwtService.sign({ sub: 'not-an-object-id', tokenId })}`,
      ),
    );
    await expectUnauthorized(
      requestWith(`Bearer ${jwtService.sign({ role: 'member' })}`),
    );
  });

  it('rejects a token that is no longer the stored session', async () => {
    findActiveTokenId.mockResolvedValue('replacement-token-id');

    await expectUnauthorized(requestWith(bearer()));
  });

  it('rejects a token with no stored session id', async () => {
    await expectUnauthorized(
      requestWith(`Bearer ${jwtService.sign({ sub: userId })}`),
    );
  });

  it('rejects a token signed with a different algorithm', async () => {
    const token = jwt.sign({ sub: userId, tokenId }, secret, {
      algorithm: 'HS384',
      expiresIn: 60,
    });

    await expectUnauthorized(requestWith(`Bearer ${token}`));
  });

  async function expectUnauthorized(
    request: AuthenticatedRequest,
  ): Promise<void> {
    await expect(guard.canActivate(contextFor(request))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(request.user).toBeUndefined();
  }

  function signedToken(): string {
    return jwtService.sign({ sub: userId, tokenId });
  }

  function bearer(): string {
    return `Bearer ${signedToken()}`;
  }
});

function requestWith(authorization: string | undefined): AuthenticatedRequest {
  return { headers: { authorization } };
}

function contextFor(request: AuthenticatedRequest): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as ExecutionContext;
}
