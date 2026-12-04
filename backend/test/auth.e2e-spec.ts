import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { PrismaService } from '../src/prisma/prisma.service';

const TEST_JWT_SECRET = 'http-test-secret-with-at-least-32-characters';

interface StoredUser {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  tokenId: string | null;
}

interface UserDelegateCall {
  data?: Partial<StoredUser>;
  where?: { email?: string; id?: string; tokenId?: string };
  select?: Record<string, boolean>;
}

describe('Auth HTTP API', () => {
  let app: INestApplication;
  const users: StoredUser[] = [];

  beforeAll(async () => {
    process.env.DISABLE_THROTTLE = 'true';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(createUserDelegate(users))
      .compile();

    app = moduleRef.createNestApplication({
      logger: false,
      bodyParser: false,
    });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(() => {
    users.splice(0, users.length);
  });

  it('rejects invalid signup input', async () => {
    const server = httpServer();

    await request(server)
      .post('/api/auth/signup')
      .send({
        email: 'not-an-email',
        name: 'Ada Lovelace',
        password: 'Password1!',
      })
      .expect(400);

    await request(server)
      .post('/api/auth/signup')
      .send({ email: 'ada@example.com', name: 'Ad', password: 'Password1!' })
      .expect(400);

    await request(server)
      .post('/api/auth/signup')
      .send({ email: 'ada@example.com', name: '   ', password: 'Password1!' })
      .expect(400);

    await request(server)
      .post('/api/auth/signup')
      .send({
        email: 'ada@example.com',
        name: 'Ada Lovelace',
        password: 'Pass word1',
      })
      .expect(400);

    await request(server)
      .post('/api/auth/signup')
      .send({
        email: 'ada@example.com',
        name: 'Ada Lovelace',
        password: 'Password1!',
        role: 'admin',
      })
      .expect(400);

    expect(users).toHaveLength(0);
  });

  it('registers a user and does not return the password hash', async () => {
    const response = await request(httpServer())
      .post('/api/auth/signup')
      .send({
        email: '  Ada@Example.com ',
        name: '  Ada Lovelace ',
        password: 'Password1!',
      })
      .expect(201);

    expect(response.body).toEqual({
      id: expect.any(String) as string,
      name: 'Ada Lovelace',
      email: 'ada@example.com',
    });
    expect(response.body).not.toHaveProperty('passwordHash');
    expect(JSON.stringify(response.body)).not.toContain('Password1!');
    expect(users[0]?.passwordHash.startsWith('$argon2id$')).toBe(true);
  });

  it('returns 409 when the email is already registered', async () => {
    await signup();

    const response = await signup();

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      statusCode: 409,
      message: 'Email is already registered',
      error: 'Conflict',
    });
    expect(response.body).not.toHaveProperty('passwordHash');
    expect(users).toHaveLength(1);
  });

  it('signs in with a normalized email and returns a token plus safe user data', async () => {
    await signup();

    const response = await request(httpServer())
      .post('/api/auth/signin')
      .send({ email: 'ADA@example.com', password: 'Password1!' })
      .expect(200);

    const body = signInBody(response.body);

    expect(body).toEqual({
      accessToken: expect.any(String) as string,
      user: {
        id: users[0]?.id,
        name: 'Ada Lovelace',
        email: 'ada@example.com',
      },
    });
    expect(body).not.toHaveProperty('passwordHash');
    expect(body.user).not.toHaveProperty('passwordHash');
  });

  it('returns the same 401 for an unknown email and a wrong password', async () => {
    await signup();

    const unknownEmail = await request(httpServer())
      .post('/api/auth/signin')
      .send({ email: 'missing@example.com', password: 'Password1!' });
    const wrongPassword = await request(httpServer())
      .post('/api/auth/signin')
      .send({ email: 'ada@example.com', password: 'Password1?' });

    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.body).toEqual({
      statusCode: 401,
      message: 'Invalid email or password',
      error: 'Unauthorized',
    });
    expect(unknownEmail.body).toEqual(wrongPassword.body);
    expect(JSON.stringify(unknownEmail.body)).not.toContain('Password1!');
  });

  it('does not apply signup password rules during sign-in', async () => {
    await signup();

    await request(httpServer())
      .post('/api/auth/signin')
      .send({ email: 'ada@example.com', password: 'short' })
      .expect(401);

    await request(httpServer())
      .post('/api/auth/signin')
      .send({ email: 'ada@example.com', password: '' })
      .expect(400);
  });

  it('protects the current user route', async () => {
    const created = await signup();
    const token = (created.body as { accessToken?: string }).accessToken;
    const signedIn = await request(httpServer())
      .post('/api/auth/signin')
      .send({ email: 'ada@example.com', password: 'Password1!' })
      .expect(200);
    const accessToken = (signedIn.body as { accessToken: string }).accessToken;

    await request(httpServer()).get('/api/auth/me').expect(401);
    await request(httpServer())
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-token')
      .expect(401);

    const expired = jwt.sign(
      { sub: users[0]?.id, exp: Math.floor(Date.now() / 1000) - 10 },
      TEST_JWT_SECRET,
      { algorithm: 'HS256' },
    );
    await request(httpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expired}`)
      .expect(401);

    const current = await request(httpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(current.body).toEqual({
      id: users[0]?.id,
      name: 'Ada Lovelace',
      email: 'ada@example.com',
    });
    expect(current.body).not.toHaveProperty('passwordHash');
    expect(token).toBeUndefined();
  });

  it('clears the stored token on logout and rejects that token afterward', async () => {
    await signup();
    const signedIn = await request(httpServer())
      .post('/api/auth/signin')
      .send({ email: 'ada@example.com', password: 'Password1!' })
      .expect(200);
    const accessToken = (signedIn.body as { accessToken: string }).accessToken;

    await request(httpServer())
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(204);

    expect(users[0]?.tokenId).toBeNull();

    await request(httpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(401);
    await request(httpServer()).post('/api/auth/logout').expect(401);

    const signedInAgain = await request(httpServer())
      .post('/api/auth/signin')
      .send({ email: 'ada@example.com', password: 'Password1!' })
      .expect(200);
    const nextToken = (signedInAgain.body as { accessToken: string })
      .accessToken;

    await request(httpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(401);
    await request(httpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${nextToken}`)
      .expect(200);
  });

  it('returns 401 when the authenticated user no longer exists', async () => {
    await signup();
    const signedIn = await request(httpServer())
      .post('/api/auth/signin')
      .send({ email: 'ada@example.com', password: 'Password1!' })
      .expect(200);
    const accessToken = (signedIn.body as { accessToken: string }).accessToken;
    users.splice(0, users.length);

    await request(httpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(401);
  });

  function httpServer(): App {
    if (!app) {
      throw new Error('Application failed to start');
    }

    return app.getHttpServer() as App;
  }

  function signup(): request.Test {
    return request(httpServer()).post('/api/auth/signup').send({
      email: 'ada@example.com',
      name: 'Ada Lovelace',
      password: 'Password1!',
    });
  }
});

function signInBody(value: unknown): {
  accessToken: string;
  user: { id: string; name: string; email: string };
} {
  if (!isRecord(value) || !isRecord(value.user)) {
    throw new Error('Expected a sign-in response body');
  }

  const { accessToken } = value;
  const { id, name, email } = value.user;

  if (
    typeof accessToken !== 'string' ||
    typeof id !== 'string' ||
    typeof name !== 'string' ||
    typeof email !== 'string'
  ) {
    throw new Error('Expected a sign-in response body');
  }

  return { accessToken, user: { id, name, email } };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function createUserDelegate(users: StoredUser[]): PrismaService {
  let sequence = 0;

  return {
    user: {
      create: ({ data }: UserDelegateCall) => {
        if (!data) {
          return Promise.reject(new Error('Missing user data'));
        }

        if (users.some((user) => user.email === data.email)) {
          return Promise.reject(
            new Prisma.PrismaClientKnownRequestError(
              'Unique constraint failed',
              { code: 'P2002', clientVersion: '6.19.3' },
            ),
          );
        }

        sequence += 1;
        const user: StoredUser = {
          id: sequence.toString(16).padStart(24, 'a'),
          email: data.email ?? '',
          name: data.name ?? '',
          passwordHash: data.passwordHash ?? '',
          tokenId: null,
        };
        users.push(user);
        return Promise.resolve({
          id: user.id,
          name: user.name,
          email: user.email,
        });
      },
      findUnique: ({ where, select }: UserDelegateCall) => {
        const user = users.find((candidate) =>
          where?.email
            ? candidate.email === where.email
            : candidate.id === where?.id,
        );

        if (!user || !select) {
          return Promise.resolve(null);
        }

        const projected: Record<string, string | null> = {};
        for (const [field, include] of Object.entries(select)) {
          if (include && field in user) {
            const value = user[field as keyof StoredUser];
            projected[field] = value ?? null;
          }
        }

        return Promise.resolve(projected);
      },
      update: ({ where, data }: UserDelegateCall) => {
        const user = users.find((candidate) => candidate.id === where?.id);
        if (!user) {
          return Promise.reject(
            new Prisma.PrismaClientKnownRequestError('Record not found', {
              code: 'P2025',
              clientVersion: '6.19.3',
            }),
          );
        }

        if (data && 'tokenId' in data) {
          user.tokenId = data.tokenId ?? null;
        }

        return Promise.resolve(user);
      },
      updateMany: ({ where, data }: UserDelegateCall) => {
        const matches = users.filter(
          (candidate) =>
            candidate.id === where?.id && candidate.tokenId === where?.tokenId,
        );
        for (const user of matches) {
          if (data && 'tokenId' in data) {
            user.tokenId = data.tokenId ?? null;
          }
        }

        return Promise.resolve({ count: matches.length });
      },
    },
  } as unknown as PrismaService;
}
