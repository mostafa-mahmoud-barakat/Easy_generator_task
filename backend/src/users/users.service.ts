import { randomBytes } from 'crypto';
import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AUTHENTICATION_REQUIRED_MESSAGE } from '../auth/auth.messages';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserRecord, SafeUser, UserCredentials } from './user.types';

const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
} satisfies Prisma.UserSelect;

const CREDENTIALS_SELECT = {
  id: true,
  name: true,
  email: true,
  passwordHash: true,
} satisfies Prisma.UserSelect;

export const DUPLICATE_EMAIL_MESSAGE = 'Email is already registered';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateUserRecord): Promise<SafeUser> {
    try {
      const user = await this.prisma.user.create({
        data: {
          email: input.email,
          name: input.name,
          passwordHash: input.passwordHash,
        },
        select: SAFE_USER_SELECT,
      });

      return toSafeUser(user);
    } catch (error: unknown) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException(DUPLICATE_EMAIL_MESSAGE);
      }

      this.logger.error(`User creation failed (${prismaErrorCode(error)})`);
      throw new InternalServerErrorException('Unable to create the account');
    }
  }

  async findByEmail(email: string): Promise<UserCredentials | null> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { email },
        select: CREDENTIALS_SELECT,
      });

      if (!user) {
        return null;
      }

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        passwordHash: user.passwordHash,
      };
    } catch (error: unknown) {
      this.logger.error(`User lookup failed (${prismaErrorCode(error)})`);
      throw new InternalServerErrorException('Unable to complete the request');
    }
  }

  async findSafeById(id: string): Promise<SafeUser | null> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id },
        select: SAFE_USER_SELECT,
      });

      return user ? toSafeUser(user) : null;
    } catch (error: unknown) {
      this.logger.error(`User lookup failed (${prismaErrorCode(error)})`);
      throw new InternalServerErrorException('Unable to complete the request');
    }
  }

  async issueToken(userId: string): Promise<string> {
    const tokenId = randomBytes(32).toString('base64url');

    try {
      await this.prisma.user.update({
        where: { id: userId },
        data: { tokenId },
      });
      return tokenId;
    } catch (error: unknown) {
      if (isMissingRecordError(error)) {
        throw new UnauthorizedException(AUTHENTICATION_REQUIRED_MESSAGE);
      }

      this.logger.error(`Token issue failed (${prismaErrorCode(error)})`);
      throw new InternalServerErrorException('Unable to complete the request');
    }
  }

  async findActiveTokenId(userId: string): Promise<string | null> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { tokenId: true },
      });

      return user?.tokenId ?? null;
    } catch (error: unknown) {
      this.logger.error(`Token lookup failed (${prismaErrorCode(error)})`);
      throw new InternalServerErrorException('Unable to complete the request');
    }
  }

  async clearToken(userId: string, tokenId: string): Promise<void> {
    try {
      await this.prisma.user.updateMany({
        where: { id: userId, tokenId },
        data: { tokenId: null },
      });
    } catch (error: unknown) {
      this.logger.error(`Token clear failed (${prismaErrorCode(error)})`);
      throw new InternalServerErrorException('Unable to complete the request');
    }
  }
}

function toSafeUser(user: {
  id: string;
  name: string;
  email: string;
}): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

function isMissingRecordError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2025'
  );
}

function prismaErrorCode(error: unknown): string {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code;
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    return error.errorCode ?? 'initialization';
  }

  if (error instanceof Prisma.PrismaClientUnknownRequestError) {
    return 'unknown-request';
  }

  return 'unknown';
}
