// Profile templates: one set of data, two designs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { api, makeOwner, bearer } from './helpers.js';

const content = {
  title: 'Asha Rao',
  designation: 'Staff Engineer',
  bio: 'Builds payment systems.',
  skills: ['Go', 'Postgres'],
  experience: [{ title: 'Staff Engineer', company: 'Acme', startDate: '2021', current: true }],
  education: [{ institution: 'IIT Bombay', degree: 'B.Tech', field: 'CS', startYear: '2010', endYear: '2014' }],
  projects: [{ title: 'Ledger', description: 'Double-entry ledger', url: 'github.com/asha/ledger' }],
  achievements: ['Speaker at GopherCon India'],
};

test('new profiles use the modern template', async () => {
  const owner = await makeOwner('tpl-default');
  const res = await api().get('/api/v1/profiles/me').set('Authorization', bearer(owner));
  assert.equal(res.body.data.template, 'modern');
});

test('switching template changes only the design; content and URL stay the same', async () => {
  const owner = await makeOwner('tpl-switch', content);
  const before = (await api().get('/api/v1/profiles/public/tpl-switch')).body.data;
  assert.equal(before.projects[0].url, 'https://github.com/asha/ledger');

  const switched = await api().put('/api/v1/profiles/me').set('Authorization', bearer(owner)).send({ template: 'executive' });
  assert.equal(switched.status, 200, JSON.stringify(switched.body));

  const after = (await api().get('/api/v1/profiles/public/tpl-switch')).body.data;
  assert.equal(after.template, 'executive');
  assert.equal(after.slug, 'tpl-switch');
  for (const key of ['title', 'designation', 'bio', 'skills', 'achievements']) assert.deepEqual(after[key], before[key], key);
  for (const key of ['experience', 'education', 'projects']) {
    assert.deepEqual(after[key].map(({ _id, ...rest }) => rest), before[key].map(({ _id, ...rest }) => rest), key);
  }

  const back = await api().put('/api/v1/profiles/me').set('Authorization', bearer(owner)).send({ template: 'modern' });
  assert.equal(back.body.data.template, 'modern');
  assert.deepEqual(back.body.data.skills, content.skills);
});

test('unknown templates are rejected', async () => {
  const owner = await makeOwner('tpl-bad');
  const res = await api().put('/api/v1/profiles/me').set('Authorization', bearer(owner)).send({ template: 'neon' });
  assert.equal(res.status, 400);
});
