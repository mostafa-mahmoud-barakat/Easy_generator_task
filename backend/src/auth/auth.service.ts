import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { SafeUser } from '../users/user.types';
import { UsersService } from '../users/users.service';
import {
  AuthenticatedIdentity,
  SignInResponse,
} from './authenticated-request';
import { SigninDto } from './dto/signin.dto';
import { SignupDto } from './dto/signup.dto';
import {
  AUTHENTICATION_REQUIRED_MESSAGE,
  INVALID_CREDENTIALS_MESSAGE,
} from './auth.messages';
import * as passwordHash from './password-hash';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async signup(input: SignupDto): Promise<SafeUser> {
    const hash = await passwordHash.hashPassword(input.password);

    return this.usersService.create({
      email: input.email,
      name: input.name,
      passwordHash: hash,
    });
  }

  async signin(input: SigninDto): Promise<SignInResponse> {
    const user = await this.usersService.findByEmail(input.email);
    const passwordMatches = await this.passwordMatches(
      input.password,
      user?.passwordHash,
    );

    if (!user || !passwordMatches) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    const tokenId = await this.usersService.issueToken(user.id);
    const accessToken = await this.jwtService.signAsync(
      { sub: user.id, tokenId },
      { algorithm: 'HS256' },
    );

    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    };
  }

  async logout(identity: AuthenticatedIdentity): Promise<void> {
    await this.usersService.clearToken(identity.id, identity.tokenId);
  }

  async getCurrentUser(userId: string): Promise<SafeUser> {
    const user = await this.usersService.findSafeById(userId);

    if (!user) {
      throw new UnauthorizedException(AUTHENTICATION_REQUIRED_MESSAGE);
    }

    return user;
  }

  private async passwordMatches(
    password: string,
    storedHash: string | undefined,
  ): Promise<boolean> {
    try {
      return await passwordHash.verifyPassword(
        storedHash ?? passwordHash.DUMMY_PASSWORD_HASH,
        password,
      );
    } catch {
      return false;
    }
  }
}
