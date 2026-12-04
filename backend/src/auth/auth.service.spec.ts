import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { SafeUser, UserCredentials } from '../users/user.types';
import { UsersService } from '../users/users.service';
import { INVALID_CREDENTIALS_MESSAGE } from './auth.messages';
import { AuthService } from './auth.service';
import * as passwordHash from './password-hash';

const userId = '507f1f77bcf86cd799439011';
const email = 'ada@example.com';
const name = 'Ada Lovelace';
const password = 'Password1!';
const jwtSecret = 'unit-test-secret-with-32-characters';

describe('password hashing parameters', () => {
  it('keeps the dummy hash on the same Argon2id settings as real passwords', () => {
    expect(
      argon2.needsRehash(passwordHash.DUMMY_PASSWORD_HASH, {
        memoryCost: passwordHash.PASSWORD_HASH_OPTIONS.memoryCost,
        timeCost: passwordHash.PASSWORD_HASH_OPTIONS.timeCost,
        parallelism: passwordHash.PASSWORD_HASH_OPTIONS.parallelism,
      }),
    ).toBe(false);
  });
});

describe('AuthService', () => {
  const create = jest.fn();
  const findByEmail = jest.fn();
  const findSafeById = jest.fn();
  const issueToken = jest.fn();
  const clearToken = jest.fn();
  let service: AuthService;
  let jwtService: JwtService;
  let storedPasswordHash = '';

  beforeAll(async () => {
    storedPasswordHash = await passwordHash.hashPassword(password);
  });

  beforeEach(async () => {
    create.mockReset();
    findByEmail.mockReset();
    findSafeById.mockReset();
    issueToken.mockReset();
    issueToken.mockResolvedValue('issued-token-id');
    clearToken.mockReset();

    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: jwtSecret,
          signOptions: { algorithm: 'HS256', expiresIn: 3600 },
          verifyOptions: { algorithms: ['HS256'] },
        }),
      ],
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: { create, findByEmail, findSafeById, issueToken, clearToken },
        },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
    jwtService = moduleRef.get(JwtService);
  });

  it('registers a user with an Argon2id hash and returns no password hash', async () => {
    create.mockResolvedValue({ id: userId, name, email });

    const user = await service.signup({ email, name, password });

    expect(user).toEqual({ id: userId, name, email });
    expect(user).not.toHaveProperty('passwordHash');

    const storedHash = readStoredHash();
    expect(storedHash.startsWith('$argon2id$')).toBe(true);
    expect(storedHash).not.toContain(password);
    await expect(
      passwordHash.verifyPassword(storedHash, password),
    ).resolves.toBe(true);
  });

  it('propagates a duplicate email conflict', async () => {
    create.mockRejectedValue(
      new ConflictException('Email is already registered'),
    );

    await expect(
      service.signup({ email, name, password }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('signs in and issues an HS256 token whose subject is the user id', async () => {
    findByEmail.mockResolvedValue(credentials());

    const result = await service.signin({ email, password });

    expect(result.user).toEqual({ id: userId, name, email });
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(result).not.toHaveProperty('passwordHash');

    const payload = jwtService.verify<Record<string, unknown>>(
      result.accessToken,
      { algorithms: ['HS256'] },
    );
    expect(payload.sub).toBe(userId);
    expect(payload.tokenId).toBe('issued-token-id');
    expect(issueToken).toHaveBeenCalledWith(userId);
    expect(payload.exp).toBe((payload.iat as number) + 3600);
    expect(payload).not.toHaveProperty('email');
    expect(payload).not.toHaveProperty('password');
    expect(payload).not.toHaveProperty('passwordHash');
  });

  it('rejects an incorrect password without revealing which check failed', async () => {
    findByEmail.mockResolvedValue(credentials());

    const error = await rejectedSignin(password + 'x');

    expect(error).toBeInstanceOf(UnauthorizedException);
    expect(errorMessage(error)).toBe(INVALID_CREDENTIALS_MESSAGE);
  });

  it('rejects an unknown email after a dummy password verification', async () => {
    findByEmail.mockResolvedValue(null);
    const verifySpy = jest.spyOn(passwordHash, 'verifyPassword');

    const error = await rejectedSignin(password);

    expect(errorMessage(error)).toBe(INVALID_CREDENTIALS_MESSAGE);
    expect(verifySpy).toHaveBeenCalledWith(
      passwordHash.DUMMY_PASSWORD_HASH,
      password,
    );
    verifySpy.mockRestore();
  });

  it('clears only the token id carried by the current access token', async () => {
    await service.logout({ id: userId, tokenId: 'issued-token-id' });

    expect(clearToken).toHaveBeenCalledWith(userId, 'issued-token-id');
  });

  it('returns the current user without a password hash', async () => {
    const safeUser: SafeUser = { id: userId, name, email };
    findSafeById.mockResolvedValue(safeUser);

    await expect(service.getCurrentUser(userId)).resolves.toEqual(safeUser);
    expect(findSafeById).toHaveBeenCalledWith(userId);
  });

  it('rejects a token subject that no longer exists', async () => {
    findSafeById.mockResolvedValue(null);

    await expect(service.getCurrentUser(userId)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  async function rejectedSignin(attempt: string): Promise<unknown> {
    try {
      await service.signin({ email, password: attempt });
    } catch (error: unknown) {
      return error;
    }

    throw new Error('Expected sign-in to fail');
  }

  function readStoredHash(): string {
    const calls = create.mock.calls as Array<[{ passwordHash: string }]>;
    return calls[0][0].passwordHash;
  }

  function credentials(): UserCredentials {
    return { id: userId, name, email, passwordHash: storedPasswordHash };
  }
});

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '';
}
