import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiInternalServerErrorResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { SafeUser } from '../users/user.types';
import { DUPLICATE_EMAIL_MESSAGE } from '../users/users.service';
import {
  RATE_LIMIT_WINDOW_MS,
  SIGNIN_RATE_LIMIT,
  SIGNUP_RATE_LIMIT,
} from '../security/rate-limits';
import { AuthService } from './auth.service';
import { AUTHENTICATION_REQUIRED_MESSAGE } from './auth.messages';
import {
  type AuthenticatedIdentity,
  type SignInResponse,
} from './authenticated-request';
import { CurrentUser } from './current-user.decorator';
import { SignInResponseDto, UserResponseDto } from './dto/auth-response.dto';
import { SigninDto } from './dto/signin.dto';
import { SignupDto } from './dto/signup.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

const VALIDATION_ERROR =
  'Body is { statusCode: 400, message: string[], error: "Bad Request" }. Unknown properties are rejected. Signup email is trimmed, lowercased, and limited to 254 characters. Signup name is trimmed to 3–100 characters. Signup password is not trimmed, is 8–128 characters, and needs a letter, a number, and a non-whitespace special character. Sign-in uses the same email rules. Its password is not trimmed and must be 1–128 characters, with no complexity rule.';

const SERVER_ERROR =
  'Unexpected failures use { statusCode: 500, message: "Internal server error", error: "Internal Server Error" }. A database failure during signup uses message "Unable to create the account". A database failure during lookup uses message "Unable to complete the request". Responses omit stack traces, database errors, and secrets.';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  @HttpCode(201)
  @Throttle({
    default: { limit: SIGNUP_RATE_LIMIT, ttl: RATE_LIMIT_WINDOW_MS },
  })
  @ApiOperation({ summary: 'Register a user' })
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiBadRequestResponse({ description: VALIDATION_ERROR })
  @ApiConflictResponse({
    description: `{ statusCode: 409, message: "${DUPLICATE_EMAIL_MESSAGE}", error: "Conflict" }.`,
  })
  @ApiTooManyRequestsResponse({
    description:
      '{ statusCode: 429, message: "Too many requests", error: "Too Many Requests" }. Signup allows 5 requests per minute.',
  })
  @ApiInternalServerErrorResponse({ description: SERVER_ERROR })
  signup(@Body() input: SignupDto): Promise<SafeUser> {
    return this.authService.signup(input);
  }

  @Post('signin')
  @HttpCode(200)
  @Throttle({
    default: { limit: SIGNIN_RATE_LIMIT, ttl: RATE_LIMIT_WINDOW_MS },
  })
  @ApiOperation({ summary: 'Sign in' })
  @ApiOkResponse({ type: SignInResponseDto })
  @ApiBadRequestResponse({ description: VALIDATION_ERROR })
  @ApiUnauthorizedResponse({
    description:
      '{ statusCode: 401, message: "Invalid email or password", error: "Unauthorized" }. Unknown emails and wrong passwords return the same body.',
  })
  @ApiTooManyRequestsResponse({
    description:
      '{ statusCode: 429, message: "Too many requests", error: "Too Many Requests" }. Sign-in allows 10 requests per minute.',
  })
  @ApiInternalServerErrorResponse({ description: SERVER_ERROR })
  signin(@Body() input: SigninDto): Promise<SignInResponse> {
    return this.authService.signin(input);
  }

  @Post('logout')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Sign out and clear the current access token' })
  @ApiNoContentResponse({
    description:
      'The stored token id for this access token is cleared. The same token can no longer call protected routes.',
  })
  @ApiUnauthorizedResponse({
    description: `{ statusCode: 401, message: "${AUTHENTICATION_REQUIRED_MESSAGE}", error: "Unauthorized" }.`,
  })
  @ApiTooManyRequestsResponse({
    description:
      '{ statusCode: 429, message: "Too many requests", error: "Too Many Requests" }. This route allows 60 requests per minute.',
  })
  @ApiInternalServerErrorResponse({ description: SERVER_ERROR })
  logout(@CurrentUser() identity: AuthenticatedIdentity): Promise<void> {
    return this.authService.logout(identity);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Return the current user' })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiUnauthorizedResponse({
    description: `{ statusCode: 401, message: "${AUTHENTICATION_REQUIRED_MESSAGE}", error: "Unauthorized" }. Covers a missing, malformed, expired, or invalid token, a subject that is not a MongoDB ObjectId, and a deleted user.`,
  })
  @ApiTooManyRequestsResponse({
    description:
      '{ statusCode: 429, message: "Too many requests", error: "Too Many Requests" }. This route allows 60 requests per minute.',
  })
  @ApiInternalServerErrorResponse({ description: SERVER_ERROR })
  currentUser(
    @CurrentUser() identity: AuthenticatedIdentity,
  ): Promise<SafeUser> {
    return this.authService.getCurrentUser(identity.id);
  }
}
