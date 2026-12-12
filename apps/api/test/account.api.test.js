// Account settings: password, sessions, deletion.
import test from 'node:test';
import assert from 'node:assert/strict';
import { api, makeOwner, bearer, User, mongoose } from './helpers.js';

async function login(email, password = 'Password123!') {
  const res = await api().post('/api/v1/auth/login').send({ identifier: email, password });
  return res;
}

test('change password needs the current one and signs out other sessions', async () => {
  const user = await makeOwner('acct-pass');
  const other = await login(user.email);
  assert.equal(other.status, 200, JSON.stringify(other.body));
  const current = await login(user.email);
  const token = `Bearer ${current.body.data.accessToken}`;

  const wrong = await api().post('/api/v1/auth/change-password').set('Authorization', token)
    .send({ currentPassword: 'nope', newPassword: 'NewPassword456!' });
  assert.equal(wrong.status, 400);

  const okRes = await api().post('/api/v1/auth/change-password').set('Authorization', token)
    .send({ currentPassword: 'Password123!', newPassword: 'NewPassword456!' });
  assert.equal(okRes.status, 200, JSON.stringify(okRes.body));

  const sessions = await api().get('/api/v1/auth/sessions').set('Authorization', token);
  assert.equal(sessions.body.data.length, 1);
  assert.equal(sessions.body.data[0].current, true);
  assert.equal(sessions.body.data[0].refreshTokenHash, undefined);

  assert.equal((await login(user.email)).status, 401);
  assert.equal((await login(user.email, 'NewPassword456!')).status, 200);
});

test('a user can revoke their own session but not someone else\'s', async () => {
  const a = await makeOwner('acct-sess-a');
  const b = await makeOwner('acct-sess-b');
  const aLogin = await login(a.email);
  const bLogin = await login(b.email);
  const aToken = `Bearer ${aLogin.body.data.accessToken}`;
  const bToken = `Bearer ${bLogin.body.data.accessToken}`;
  const [bSession] = (await api().get('/api/v1/auth/sessions').set('Authorization', bToken)).body.data;

  assert.equal((await api().delete(`/api/v1/auth/sessions/${bSession._id}`).set('Authorization', aToken)).status, 404);
  assert.equal((await api().delete(`/api/v1/auth/sessions/${bSession._id}`).set('Authorization', bToken)).status, 200);
  const refresh = await api().post('/api/v1/auth/refresh').send({ refreshToken: bLogin.body.data.refreshToken });
  assert.equal(refresh.status, 401);
});

test('deleting an account removes the profile and frees the email', async () => {
  const user = await makeOwner('acct-delete');
  await api().post('/api/v1/profiles/public/acct-delete/leads').send({ name: 'Asha', email: 'asha@example.com' });

  const wrong = await api().delete('/api/v1/auth/account').set('Authorization', bearer(user)).send({ password: 'nope' });
  assert.equal(wrong.status, 400);

  const res = await api().delete('/api/v1/auth/account').set('Authorization', bearer(user)).send({ password: 'Password123!' });
  assert.equal(res.status, 200, JSON.stringify(res.body));

  assert.equal((await api().get('/api/v1/profiles/public/acct-delete')).status, 404);
  const gone = await User.findById(user._id).lean();
  assert.equal(gone.status, 'deleted');
  assert.equal(gone.email, undefined);
  assert.equal(await mongoose.model('Lead').countDocuments({ userId: user._id }), 0);
  assert.equal((await login(user.email)).status, 401);
});
