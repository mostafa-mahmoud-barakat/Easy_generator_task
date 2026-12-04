import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  SIGNIN_RATE_LIMIT,
  SIGNUP_RATE_LIMIT,
} from '../src/security/rate-limits';

const ALLOWED_ORIGIN = 'http://localhost:5173';

describe('HTTP security controls', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.DISABLE_THROTTLE = 'true';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        user: {
          create: jest.fn(),
          findUnique: jest.fn(),
        },
      })
      .compile();

    app = moduleRef.createNestApplication({
      logger: false,
      bodyParser: false,
    });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    process.env.DISABLE_THROTTLE = 'true';
    await app?.close();
  });

  it('allows only the configured origin and does not enable credentials', async () => {
    const server = httpServer();
    const allowed = await request(server)
      .options('/api/auth/signin')
      .set('Origin', ALLOWED_ORIGIN)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type,Authorization');

    expect(allowed.status).toBeLessThan(400);
    expect(allowed.headers['access-control-allow-origin']).toBe(ALLOWED_ORIGIN);
    expect(String(allowed.headers['access-control-allow-methods'])).toMatch(
      /POST/,
    );
    expect(String(allowed.headers['access-control-allow-headers'])).toMatch(
      /authorization/i,
    );
    expect(allowed.headers['access-control-allow-credentials']).not.toBe(
      'true',
    );

    const denied = await request(server)
      .post('/api/auth/signin')
      .set('Origin', 'https://evil.example')
      .send({ email: 'not-an-email', password: 'x' });

    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
    expect(denied.headers['access-control-allow-credentials']).not.toBe('true');
  });

  it('sends security headers and hides Swagger outside development', async () => {
    const response = await request(httpServer())
      .get('/api/auth/me')
      .expect(401);

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(response.headers['referrer-policy']).toBe('no-referrer');
    expect(response.headers['content-security-policy']).toEqual(
      expect.any(String),
    );
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.body).toEqual({
      statusCode: 401,
      message: 'Authentication required',
      error: 'Unauthorized',
    });

    await request(httpServer()).get('/api/docs').expect(404);
    await request(httpServer()).get('/api/docs-json').expect(404);
  });

  it('rejects non-string authentication fields with the validation error shape', async () => {
    const response = await request(httpServer())
      .post('/api/auth/signup')
      .send({
        email: 42,
        name: ['Ada', 'Lovelace'],
        password: { raw: 'Password1!' },
      })
      .expect(400);

    expect(response.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        error: 'Bad Request',
        message: expect.arrayContaining([
          expect.stringContaining('email'),
          expect.stringContaining('name'),
          expect.stringContaining('password'),
        ]) as unknown,
      }),
    );
    expect(JSON.stringify(response.body)).not.toMatch(/stack|mongodb/i);
  });

  it('rejects an oversized JSON body before it is processed', async () => {
    const response = await request(httpServer())
      .post('/api/auth/signup')
      .set('Content-Type', 'application/json')
      .send(
        `{"email":"ada@example.com","name":"Ada Lovelace","password":"${'a'.repeat(20_000)}"}`,
      );

    expect(response.status).toBe(413);
    expect(response.body).toEqual({
      statusCode: 413,
      message: 'Request body is too large',
      error: 'Payload Too Large',
    });
  });

  it('limits signup from the socket even when X-Forwarded-For changes', async () => {
    process.env.DISABLE_THROTTLE = 'false';

    try {
      for (let attempt = 0; attempt < SIGNUP_RATE_LIMIT; attempt += 1) {
        await request(httpServer())
          .post('/api/auth/signup')
          .set('X-Forwarded-For', `203.0.113.${attempt}`)
          .send({})
          .expect(400);
      }

      const blocked = await request(httpServer())
        .post('/api/auth/signup')
        .set('X-Forwarded-For', '203.0.113.99')
        .send({})
        .expect(429);

      expect(blocked.body).toEqual({
        statusCode: 429,
        message: 'Too many requests',
        error: 'Too Many Requests',
      });
    } finally {
      process.env.DISABLE_THROTTLE = 'true';
    }
  });

  it('limits sign-in and returns HTTP 429', async () => {
    process.env.DISABLE_THROTTLE = 'false';

    try {
      for (let attempt = 0; attempt < SIGNIN_RATE_LIMIT; attempt += 1) {
        await request(httpServer())
          .post('/api/auth/signin')
          .send({})
          .expect(400);
      }

      await request(httpServer()).post('/api/auth/signin').send({}).expect(429);
    } finally {
      process.env.DISABLE_THROTTLE = 'true';
    }
  });

  function httpServer(): App {
    return app.getHttpServer() as App;
  }
});
