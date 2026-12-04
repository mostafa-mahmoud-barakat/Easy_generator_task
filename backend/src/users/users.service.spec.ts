import {
  ConflictException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DUPLICATE_EMAIL_MESSAGE, UsersService } from './users.service';

const userId = '507f1f77bcf86cd799439011';

describe('UsersService', () => {
  const create = jest.fn();
  const findUnique = jest.fn();
  let service: UsersService;
  let errorLog: jest.SpyInstance;

  beforeEach(() => {
    create.mockReset();
    findUnique.mockReset();
    errorLog = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    service = new UsersService({
      user: { create, findUnique },
    } as unknown as PrismaService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates a user and returns only safe fields', async () => {
    create.mockResolvedValue({
      id: userId,
      name: 'Ada Lovelace',
      email: 'ada@example.com',
    });

    const user = await service.create({
      email: 'ada@example.com',
      name: 'Ada Lovelace',
      passwordHash: '$argon2id$stored-hash',
    });

    expect(user).toEqual({
      id: userId,
      name: 'Ada Lovelace',
      email: 'ada@example.com',
    });
    expect(user).not.toHaveProperty('passwordHash');
    expect(create).toHaveBeenCalledWith({
      data: {
        email: 'ada@example.com',
        name: 'Ada Lovelace',
        passwordHash: '$argon2id$stored-hash',
      },
      select: { id: true, name: true, email: true },
    });
  });

  it('maps a unique email constraint to HTTP 409', async () => {
    create.mockRejectedValue(uniqueConstraintError());

    await expect(
      service.create({
        email: 'ada@example.com',
        name: 'Ada Lovelace',
        passwordHash: '$argon2id$stored-hash',
      }),
    ).rejects.toMatchObject({
      status: 409,
      message: DUPLICATE_EMAIL_MESSAGE,
    });
    await expect(
      service.create({
        email: 'ada@example.com',
        name: 'Ada Lovelace',
        passwordHash: '$argon2id$stored-hash',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('hides unexpected database errors from the caller', async () => {
    create.mockRejectedValue(new Error('raw database secret'));

    const error: unknown = await service
      .create({
        email: 'ada@example.com',
        name: 'Ada Lovelace',
        passwordHash: '$argon2id$stored-hash',
      })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect(errorMessage(error)).not.toContain('raw database secret');
    expect(errorLog).toHaveBeenCalledWith('User creation failed (unknown)');
    expect(loggedText(errorLog)).not.toContain('raw database secret');
  });

  it('logs a Prisma code without the database message', async () => {
    create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError(
        'connection mongodb://user:secret@host/easygenerator failed',
        { code: 'P2010', clientVersion: '6.19.3' },
      ),
    );

    await expect(
      service.create({
        email: 'ada@example.com',
        name: 'Ada Lovelace',
        passwordHash: '$argon2id$stored-hash',
      }),
    ).rejects.toBeInstanceOf(InternalServerErrorException);

    expect(errorLog).toHaveBeenCalledWith('User creation failed (P2010)');
    expect(loggedText(errorLog)).not.toContain('secret');
    expect(loggedText(errorLog)).not.toContain('mongodb://');
  });

  it('loads the password hash only when looking up by email', async () => {
    findUnique.mockResolvedValue({
      id: userId,
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      passwordHash: '$argon2id$stored-hash',
    });

    await service.findByEmail('ada@example.com');

    expect(findUnique).toHaveBeenCalledWith({
      where: { email: 'ada@example.com' },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
      },
    });
  });

  it('returns safe profile fields by id', async () => {
    findUnique.mockResolvedValue({
      id: userId,
      name: 'Ada Lovelace',
      email: 'ada@example.com',
    });

    const user = await service.findSafeById(userId);

    expect(user).toEqual({
      id: userId,
      name: 'Ada Lovelace',
      email: 'ada@example.com',
    });
    expect(user).not.toHaveProperty('passwordHash');
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: userId },
      select: { id: true, name: true, email: true },
    });
  });
});

function uniqueConstraintError(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: '6.19.3',
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '';
}

function loggedText(errorLog: jest.SpyInstance): string {
  return (errorLog.mock.calls as unknown[][]).flat().join(' ');
}
