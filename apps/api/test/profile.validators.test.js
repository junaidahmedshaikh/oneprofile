import test from 'node:test';
import assert from 'node:assert/strict';
import { profileUpdateSchema } from '../src/validators/profile.validators.js';

test('profile update strips fields the user must not set', () => {
  const out = profileUpdateSchema.parse({ title: 'Hi', userId: 'x', qrCodeUrl: 'y', _id: 'z' });
  assert.deepEqual(out, { title: 'Hi' });
});

test('profile update rejects script links and normalises bare domains', () => {
  assert.equal(profileUpdateSchema.safeParse({ socialLinks: { website: 'javascript:alert(1)' } }).success, false);
  assert.equal(
    profileUpdateSchema.safeParse({ socialLinks: { customLinks: [{ title: 'x', url: 'data:text/html,1' }] } }).success,
    false,
  );
  const ok = profileUpdateSchema.parse({ socialLinks: { linkedin: 'linkedin.com/in/me', github: '' } });
  assert.equal(ok.socialLinks.linkedin, 'https://linkedin.com/in/me');
  assert.equal(ok.socialLinks.github, '');
});

test('profile update slug rules', () => {
  assert.equal(profileUpdateSchema.parse({ slug: 'My Shop!' }).slug, 'my-shop');
  assert.equal(profileUpdateSchema.parse({ slug: '' }).slug, undefined);
  assert.equal(profileUpdateSchema.safeParse({ slug: 'ab' }).success, false);
  assert.equal(profileUpdateSchema.safeParse({ slug: 'admin' }).success, false);
});

test('profile update accepts the Identity Studio payload shape', () => {
  const r = profileUpdateSchema.safeParse({
    slug: 'acme', foundedYear: null, teamSize: 12, visibility: 'public',
    contactDetails: { email: '', phone: '+91 98', whatsAppNumber: '' },
    workingHours: { monday: { open: '09:00', close: '17:00', enabled: true } },
    experience: [{ _id: '665f1c2e9b1e8a0012345678', title: 'Dev', company: 'X', current: true }],
    seo: { metaTitle: '', metaDescription: '', keywords: ['a'] },
    location: { address: '', city: 'Pune', country: 'IN', mapsEmbedUrl: '' },
  });
  assert.equal(r.success, true, JSON.stringify(r.error?.flatten()));
});
