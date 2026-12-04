import { MIN_JWT_SECRET_LENGTH, validateEnvironment } from './env.validation';

const databasePassword = 'db-password-should-not-leak';
const jwtSecret = 'j'.repeat(MIN_JWT_SECRET_LENGTH);

function validConfig(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    NODE_ENV: 'test',
    PORT: '3000',
    DATABASE_URL: `mongodb+srv://app-user:${databasePassword}@cluster.example.mongodb.net/easygenerator?retryWrites=true`,
    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: '3600',
    FRONTEND_URL: 'http://localhost:5173',
    ...overrides,
  };
}

function errorMessage(config: Record<string, unknown>): string {
  try {
    validateEnvironment(config);
  } catch (error: unknown) {
    if (error instanceof Error) {
      return error.message;
    }
  }

  throw new Error('Expected environment validation to fail');
}

describe('environment validation', () => {
  it('accepts a valid configuration and coerces numeric values', () => {
    const config = validateEnvironment(
      validConfig({ UNRELATED_PROCESS_VARIABLE: 'kept-out' }),
    );

    expect(config).toEqual({
      NODE_ENV: 'test',
      PORT: 3000,
      DATABASE_URL: validConfig().DATABASE_URL,
      JWT_SECRET: jwtSecret,
      JWT_EXPIRES_IN: 3600,
      FRONTEND_URL: 'http://localhost:5173',
    });
  });

  it('accepts a standard mongodb connection string with a database name', () => {
    const config = validateEnvironment(
      validConfig({
        DATABASE_URL: 'mongodb://localhost:27017/easygenerator',
      }),
    );

    expect(config.DATABASE_URL).toBe('mongodb://localhost:27017/easygenerator');
  });

  it('rejects a missing required variable without echoing other secrets', () => {
    const message = errorMessage(validConfig({ JWT_SECRET: undefined }));

    expect(message).toContain('JWT_SECRET is required');
    expect(message).not.toContain(databasePassword);
  });

  it('rejects an invalid NODE_ENV', () => {
    expect(errorMessage(validConfig({ NODE_ENV: 'staging' }))).toContain(
      'NODE_ENV must be development, production, or test',
    );
  });

  it('rejects a port outside the valid range', () => {
    expect(errorMessage(validConfig({ PORT: '70000' }))).toContain(
      'PORT must be an integer between 1 and 65535',
    );
  });

  it('rejects a non-MongoDB protocol without including the connection string', () => {
    const message = errorMessage(
      validConfig({
        DATABASE_URL: `postgres://app-user:${databasePassword}@localhost:5432/easygenerator`,
      }),
    );

    expect(message).toContain(
      'DATABASE_URL must use the mongodb or mongodb+srv protocol',
    );
    expect(message).not.toContain(databasePassword);
    expect(message).not.toContain('postgres://');
  });

  it('rejects a MongoDB connection string that omits the database name', () => {
    const message = errorMessage(
      validConfig({
        DATABASE_URL: `mongodb+srv://app-user:${databasePassword}@cluster.example.mongodb.net/?retryWrites=true`,
      }),
    );

    expect(message).toContain('DATABASE_URL must include a database name');
    expect(message).not.toContain(databasePassword);
  });

  it('rejects a JWT secret that is too short without including the secret', () => {
    const shortSecret = 'short-secret-should-not-leak';
    const message = errorMessage(validConfig({ JWT_SECRET: shortSecret }));

    expect(message).toContain(
      `JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters`,
    );
    expect(message).not.toContain(shortSecret);
  });

  it.each(['0', '-1', '1.5', 'soon'])(
    'rejects JWT_EXPIRES_IN value %s',
    (value) => {
      expect(errorMessage(validConfig({ JWT_EXPIRES_IN: value }))).toContain(
        'JWT_EXPIRES_IN must be a positive integer number of seconds',
      );
    },
  );

  it('rejects a frontend URL that is not absolute http or https', () => {
    expect(
      errorMessage(validConfig({ FRONTEND_URL: 'localhost:5173' })),
    ).toContain('FRONTEND_URL must be an absolute http or https URL');
  });

  it('reports every invalid field', () => {
    const message = errorMessage(
      validConfig({
        NODE_ENV: 'staging',
        PORT: '0',
        JWT_EXPIRES_IN: '0',
      }),
    );

    expect(message).toContain(
      'NODE_ENV must be development, production, or test',
    );
    expect(message).toContain('PORT must be an integer between 1 and 65535');
    expect(message).toContain(
      'JWT_EXPIRES_IN must be a positive integer number of seconds',
    );
  });
});
