process.env.NODE_ENV = 'test';
process.env.PORT = '3000';
process.env.DATABASE_URL = 'mongodb://127.0.0.1:27017/auth-http-tests';
process.env.JWT_SECRET = 'http-test-secret-with-at-least-32-characters';
process.env.JWT_EXPIRES_IN = '3600';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.DISABLE_THROTTLE = 'true';
