export const REQUIRED_TEST_DATABASE_NAME = 'easygenerator_test';

export class UnsafeTestDatabaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsafeTestDatabaseError';
  }
}

export function databaseName(connectionUrl: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(connectionUrl);
  } catch {
    return null;
  }

  const name = parsed.pathname.replace(/^\//, '').split('/')[0] ?? '';
  if (name.length === 0) {
    return null;
  }

  try {
    return decodeURIComponent(name);
  } catch {
    return null;
  }
}

export function assertSafeTestDatabase(
  testDatabaseUrl: string | undefined,
  developmentDatabaseUrl: string | undefined,
): string {
  if (!testDatabaseUrl) {
    throw new UnsafeTestDatabaseError('TEST_DATABASE_URL is not set');
  }

  const testName = databaseName(testDatabaseUrl);
  if (testName !== REQUIRED_TEST_DATABASE_NAME) {
    throw new UnsafeTestDatabaseError(
      `Refusing to run database integration tests: database name must be ${REQUIRED_TEST_DATABASE_NAME}`,
    );
  }

  if (
    developmentDatabaseUrl &&
    databaseName(developmentDatabaseUrl) === testName
  ) {
    throw new UnsafeTestDatabaseError(
      'Refusing to run database integration tests: the test database name matches the development database',
    );
  }

  return testDatabaseUrl;
}
