// API integration tests against an in-memory MongoDB. Env is set before the app is imported.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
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
const { default: mongoose } = await import('mongoose');
const { createApp } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { hashPassword } = await import('../src/utils/password.js');
const { buildAuthTokens } = await import('../src/services/token.service.js');

const app = createApp();
const api = () => request(app);

async function makeUser(fields = {}) {
  return User.create({
    name: 'Test User',
    email: `u${Date.now()}${Math.random().toString(36).slice(2, 6)}@example.com`,
    passwordHash: await hashPassword('Password123!'),
    status: 'active',
    emailVerified: true,
    ...fields,
  });
}
const bearer = (user) => `Bearer ${buildAuthTokens(user, new mongoose.Types.ObjectId()).accessToken}`;

before(async () => {
  await api().get('/api/v1/profiles/public/warmup'); // triggers the app's DB connect
});
after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('forgot password request accepts {email} and does not reveal unknown accounts', async () => {
  const res = await api().post('/api/v1/auth/forgot-password/request').send({ email: 'nobody@example.com' });
  assert.equal(res.status, 200, JSON.stringify(res.body));
});

test('OTP login request gives the same answer for unknown accounts', async () => {
  const res = await api().post('/api/v1/auth/otp/request').send({ identifier: 'ghost@example.com' });
  assert.equal(res.status, 200, JSON.stringify(res.body));
});

test('suspended users cannot log in, and login does not reactivate them', async () => {
  const user = await makeUser({ status: 'suspended' });
  const res = await api().post('/api/v1/auth/login').send({ identifier: user.email, password: 'Password123!' });
  assert.equal(res.status, 403);
  assert.equal((await User.findById(user._id)).status, 'suspended');
});

test('unverified users cannot change their profile', async () => {
  const user = await makeUser({ emailVerified: false, status: 'pending' });
  const res = await api().put('/api/v1/profiles/me').set('Authorization', bearer(user)).send({ title: 'x' });
  assert.equal(res.status, 403);
  assert.equal(res.body.code, 'AUTH_EMAIL_NOT_VERIFIED');
});

test('profile update stores allowed fields and ignores protected ones', async () => {
  const user = await makeUser();
  const other = new mongoose.Types.ObjectId();
  const res = await api()
    .put('/api/v1/profiles/me')
    .set('Authorization', bearer(user))
    .send({ title: 'Founder', userId: String(other), socialLinks: { website: 'example.com' } });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.data.title, 'Founder');
  assert.equal(String(res.body.data.userId), String(user._id));
  assert.equal(res.body.data.socialLinks.website, 'https://example.com');
});

test('profile update rejects javascript: links', async () => {
  const user = await makeUser();
  const res = await api()
    .put('/api/v1/profiles/me')
    .set('Authorization', bearer(user))
    .send({ socialLinks: { customLinks: [{ title: 'x', url: 'javascript:alert(1)' }] } });
  assert.equal(res.status, 400);
});

test('public profile hides the owner id', async () => {
  const user = await makeUser();
  const saved = await api().put('/api/v1/profiles/me').set('Authorization', bearer(user)).send({ slug: 'public-test-page' });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const res = await api().get('/api/v1/profiles/public/public-test-page');
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.data.slug, 'public-test-page');
  assert.equal(res.body.data.userId, undefined);
});

test('dashboard summary counts views for the owner', async () => {
  const user = await makeUser();
  await api().put('/api/v1/profiles/me').set('Authorization', bearer(user)).send({ slug: 'dash-test-page' });
  await api().get('/api/v1/profiles/public/dash-test-page');
  await new Promise((r) => setTimeout(r, 200)); // view is recorded in the background
  const res = await api().get('/api/v1/dashboard/summary').set('Authorization', bearer(user));
  assert.equal(res.status, 200, JSON.stringify(res.body));
  const body = JSON.stringify(res.body.data);
  assert.ok(/"count":1|"views":1/.test(body), body.slice(0, 400));
});
