// Runs before the app is imported (see helpers.js), so config/env.js sees these values.
// dotenv never overrides variables that are already set, so server/.env can't leak in.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-that-is-only-used-by-the-tests';
process.env.TRUST_PROXY = '0';
