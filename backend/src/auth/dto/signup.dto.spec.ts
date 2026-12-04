import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { SigninDto } from './signin.dto';
import { SignupDto } from './signup.dto';

const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});

describe('auth request validation', () => {
  it('normalizes email and name and leaves the password unchanged', async () => {
    const dto = (await pipe.transform(
      {
        email: '  Ada@Example.com ',
        name: '  Ada Lovelace  ',
        password: ' Password1! ',
      },
      { type: 'body', metatype: SignupDto },
    )) as SignupDto;

    expect(dto.email).toBe('ada@example.com');
    expect(dto.name).toBe('Ada Lovelace');
    expect(dto.password).toBe(' Password1! ');
  });

  it('rejects a password whose only non-alphanumeric character is whitespace', async () => {
    await expect(
      pipe.transform(
        {
          email: 'ada@example.com',
          name: 'Ada Lovelace',
          password: 'Pass word1',
        },
        { type: 'body', metatype: SignupDto },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('does not apply signup password complexity rules to sign-in', async () => {
    const dto = (await pipe.transform(
      { email: '  Ada@Example.com ', password: 'short' },
      { type: 'body', metatype: SigninDto },
    )) as SigninDto;

    expect(dto).toEqual({ email: 'ada@example.com', password: 'short' });
  });

  it('rejects an empty sign-in password', async () => {
    await expect(
      pipe.transform(
        { email: 'ada@example.com', password: '' },
        { type: 'body', metatype: SigninDto },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
