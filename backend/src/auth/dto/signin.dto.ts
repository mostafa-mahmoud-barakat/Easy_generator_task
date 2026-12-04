import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { EMAIL_MAX_LENGTH, PASSWORD_MAX_LENGTH } from '../input-limits';

export class SigninDto {
  @ApiProperty({
    example: 'ada@example.com',
    maxLength: EMAIL_MAX_LENGTH,
    description:
      'Valid email. Trimmed and compared in lowercase. Maximum 254 characters. Signup complexity rules are not applied.',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(EMAIL_MAX_LENGTH)
  email: string;

  @ApiProperty({
    example: 'Password1!',
    minLength: 1,
    maxLength: PASSWORD_MAX_LENGTH,
    description:
      'Not trimmed. 1 to 128 characters. A short or simple password is an authentication failure, not a validation error, when the account exists or the email is unknown.',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(PASSWORD_MAX_LENGTH)
  password: string;
}
