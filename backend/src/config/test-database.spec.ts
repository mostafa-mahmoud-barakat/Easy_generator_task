import {
  assertSafeTestDatabase,
  databaseName,
  REQUIRED_TEST_DATABASE_NAME,
} from './test-database';

const testUrl = 'mongodb://127.0.0.1:27017/easygenerator_test';
const developmentUrl = 'mongodb://127.0.0.1:27017/easygenerator';

describe('assertSafeTestDatabase', () => {
  it('accepts the dedicated test database', () => {
    expect(assertSafeTestDatabase(testUrl, developmentUrl)).toBe(testUrl);
    expect(databaseName(testUrl)).toBe(REQUIRED_TEST_DATABASE_NAME);
  });

  it('refuses a missing URL', () => {
    expect(() => assertSafeTestDatabase(undefined, developmentUrl)).toThrow(
      'TEST_DATABASE_URL is not set',
    );
  });

  it('refuses an unexpected database name', () => {
    expect(() =>
      assertSafeTestDatabase(
        'mongodb://127.0.0.1:27017/easygenerator',
        'mongodb://127.0.0.1:27017/other',
      ),
    ).toThrow(REQUIRED_TEST_DATABASE_NAME);
  });

  it('refuses a URL without a database name', () => {
    expect(() =>
      assertSafeTestDatabase('mongodb://127.0.0.1:27017', developmentUrl),
    ).toThrow(REQUIRED_TEST_DATABASE_NAME);
  });

  it('refuses when the test name matches the development database', () => {
    const shared =
      'mongodb://127.0.0.1:27017/easygenerator_test?retryWrites=true';
    const development =
      'mongodb+srv://user:secret@cluster.example.net/easygenerator_test';

    expect(() => assertSafeTestDatabase(shared, development)).toThrow(
      'matches the development database',
    );

    try {
      assertSafeTestDatabase(shared, development);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : '';
      expect(message).not.toContain('secret');
      expect(message).not.toContain('mongodb');
    }
  });
});
