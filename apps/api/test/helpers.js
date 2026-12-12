// Shared setup for API integration tests: in-memory MongoDB, env set before the app is imported.
import { before, after } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';

const mongo = await MongoMemoryServer.create();
Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGODB_URI: mongo.getUri('oneprofile-test'),
  CLIENT_URL: 'http://localhost:5173',
  JWT_ACCESS_SECRET: 'test-access-secret-that-is-at-least-32-chars',
  JWT_REFRESH_SECRET: 'test-refresh-secret-that-is-at-least-32-chars',
});

const { default: request } = await import('supertest');
export const { default: mongoose } = await import('mongoose');
const { createApp } = await import('../src/app.js');
export const { User } = await import('../src/models/User.js');
const { hashPassword } = await import('../src/utils/password.js');
const { buildAuthTokens } = await import('../src/services/token.service.js');

const app = createApp();
export const api = () => request(app);

export async function makeUser(fields = {}) {
  return User.create({
    name: 'Test User',
    email: `u${Date.now()}${Math.random().toString(36).slice(2, 6)}@example.com`,
    passwordHash: await hashPassword('Password123!'),
    status: 'active',
    emailVerified: true,
    ...fields,
  });
}
export const bearer = (user) => `Bearer ${buildAuthTokens(user, new mongoose.Types.ObjectId()).accessToken}`;

// A verified user with a published-looking profile at the given slug.
export async function makeOwner(slug, profile = {}) {
  const user = await makeUser();
  const res = await api().put('/api/v1/profiles/me').set('Authorization', bearer(user)).send({ slug, ...profile });
  if (res.status !== 200) throw new Error(`profile setup failed: ${JSON.stringify(res.body)}`);
  return user;
}

before(async () => {
  await api().get('/api/v1/profiles/public/warmup'); // triggers the app's DB connect
});
after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
