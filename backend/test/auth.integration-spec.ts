import { randomBytes } from 'crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import {
  databaseName,
  REQUIRED_TEST_DATABASE_NAME,
} from '../src/config/test-database';
import { configureApp } from '../src/configure-app';
import { PrismaService } from '../src/prisma/prisma.service';

const enabled = process.env.RUN_DB_INTEGRATION === 'true';

(enabled ? describe : describe.skip)('Auth MongoDB integration', () => {
  let app: INestApplication | undefined;
  let prisma: PrismaService | undefined;
  const email = `itest-${randomBytes(8).toString('hex')}@example.com`;

  beforeAll(async () => {
    if (
      databaseName(process.env.DATABASE_URL ?? '') !==
      REQUIRED_TEST_DATABASE_NAME
    ) {
      throw new Error(
        'Refusing to run database integration tests: database name must be easygenerator_test',
      );
    }

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication({
      logger: false,
      bodyParser: false,
    });
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({ where: { email } });
    }

    await app?.close();
  });

  it('persists a user, enforces the unique email, and authenticates', async () => {
    const server = app?.getHttpServer() as App;
    const password = 'Password1!';
    const created = await request(server)
      .post('/api/auth/signup')
      .send({
        email: `  ${email.toUpperCase()}  `,
        name: '  Integration User  ',
        password,
      })
      .expect(201);

    const createdUser = userBody(created.body);
    expect(createdUser).toEqual({
      id: expect.any(String) as string,
      name: 'Integration User',
      email,
    });
    expect(created.body).not.toHaveProperty('passwordHash');

    const stored = await prisma?.user.findUnique({ where: { email } });
    expect(stored?.passwordHash.startsWith('$argon2id$')).toBe(true);

    await expect(
      prisma?.user.create({
        data: {
          email,
          name: 'Duplicate',
          passwordHash: stored?.passwordHash ?? 'unused',
        },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });

    const duplicate = await request(server)
      .post('/api/auth/signup')
      .send({ email, name: 'Integration User', password })
      .expect(409);

    expect(duplicate.body).toEqual({
      statusCode: 409,
      message: 'Email is already registered',
      error: 'Conflict',
    });

    const signedIn = await request(server)
      .post('/api/auth/signin')
      .send({ email: email.toUpperCase(), password })
      .expect(200);

    const accessToken = accessTokenFrom(signedIn.body);
    expect(signedIn.body).toEqual({
      accessToken,
      user: createdUser,
    });

    const profile = await request(server)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(profile.body).toEqual(createdUser);
    expect(profile.body).not.toHaveProperty('passwordHash');
  });
});

function userBody(value: unknown): { id: string; name: string; email: string } {
  if (!isRecord(value)) {
    throw new Error('Response was not an object');
  }

  const { id, name, email } = value;
  if (
    typeof id !== 'string' ||
    typeof name !== 'string' ||
    typeof email !== 'string'
  ) {
    throw new Error('Response did not include a user profile');
  }

  return { id, name, email };
}

function accessTokenFrom(value: unknown): string {
  if (!isRecord(value) || typeof value.accessToken !== 'string') {
    throw new Error('Sign-in response did not include an access token');
  }

  return value.accessToken;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
