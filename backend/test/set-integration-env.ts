import { config as loadEnv } from 'dotenv';
import { assertSafeTestDatabase } from '../src/config/test-database';

loadEnv({ quiet: true });

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const developmentDatabaseUrl = process.env.DATABASE_URL;

process.env.NODE_ENV = 'test';
process.env.PORT = '3000';
process.env.JWT_SECRET = 'integration-test-secret-with-32-characters';
process.env.JWT_EXPIRES_IN = '3600';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.DISABLE_THROTTLE = 'true';

if (testDatabaseUrl) {
  process.env.DATABASE_URL = assertSafeTestDatabase(
    testDatabaseUrl,
    developmentDatabaseUrl,
  );
  process.env.RUN_DB_INTEGRATION = 'true';
} else {
  process.env.DATABASE_URL = 'mongodb://127.0.0.1:27017/easygenerator_test';
  process.env.RUN_DB_INTEGRATION = 'false';
}
