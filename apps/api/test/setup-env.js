// Loaded before every test file: safe placeholder config so tests never read the real .env.
// Integration tests (helpers.js) replace MONGODB_URI with their in-memory database.
process.env.NODE_ENV = 'test';
const defaults = {
  MONGODB_URI: 'mongodb://127.0.0.1:27017/oneprofile-test',
  CLIENT_URL: 'http://localhost:5173',
  JWT_ACCESS_SECRET: 'test-access-secret-that-is-at-least-32-chars',
  JWT_REFRESH_SECRET: 'test-refresh-secret-that-is-at-least-32-chars',
};
for (const [key, value] of Object.entries(defaults)) process.env[key] ??= value;
