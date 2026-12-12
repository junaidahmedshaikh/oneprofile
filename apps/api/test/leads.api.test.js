// Enquiries (leads) and public analytics events.
import test from 'node:test';
import assert from 'node:assert/strict';
import { api, makeUser, makeOwner, bearer } from './helpers.js';

test('visitor enquiry is stored and shows in the owner inbox', async () => {
  const owner = await makeOwner('lead-shop');
  const sent = await api()
    .post('/api/v1/profiles/public/lead-shop/leads')
    .send({ name: 'Asha', email: 'asha@example.com', message: 'Price for 100 cards?', subject: 'Printing' });
  assert.equal(sent.status, 201, JSON.stringify(sent.body));

  const inbox = await api().get('/api/v1/leads').set('Authorization', bearer(owner));
  assert.equal(inbox.status, 200);
  assert.equal(inbox.body.data.length, 1);
  assert.equal(inbox.body.data[0].name, 'Asha');
  assert.equal(inbox.body.meta.counts.new, 1);
});

test('enquiry needs a way to reply, and honeypot submissions are dropped', async () => {
  const owner = await makeOwner('lead-shop-2');
  const noContact = await api().post('/api/v1/profiles/public/lead-shop-2/leads').send({ name: 'No Contact' });
  assert.equal(noContact.status, 400);

  const bot = await api()
    .post('/api/v1/profiles/public/lead-shop-2/leads')
    .send({ name: 'Bot', email: 'bot@example.com', website: 'http://spam' });
  assert.equal(bot.status, 201);
  const inbox = await api().get('/api/v1/leads').set('Authorization', bearer(owner));
  assert.equal(inbox.body.data.length, 0);
});

test('owner updates status and notes; other users cannot', async () => {
  const owner = await makeOwner('lead-shop-3');
  await api().post('/api/v1/profiles/public/lead-shop-3/leads').send({ name: 'Ravi', phone: '+91 98765 43210' });
  const [lead] = (await api().get('/api/v1/leads').set('Authorization', bearer(owner))).body.data;

  const stranger = await makeUser();
  const denied = await api().patch(`/api/v1/leads/${lead._id}`).set('Authorization', bearer(stranger)).send({ status: 'won' });
  assert.equal(denied.status, 404);

  const res = await api().patch(`/api/v1/leads/${lead._id}`).set('Authorization', bearer(owner)).send({ status: 'contacted', notes: 'Called back' });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, 'contacted');

  const filtered = await api().get('/api/v1/leads?status=contacted').set('Authorization', bearer(owner));
  assert.equal(filtered.body.data.length, 1);
});

test('CSV export escapes formulas', async () => {
  const owner = await makeOwner('lead-shop-4');
  await api().post('/api/v1/profiles/public/lead-shop-4/leads').send({ name: '=HYPERLINK("x")', email: 'a@b.co' });
  const res = await api().get('/api/v1/leads/export').set('Authorization', bearer(owner));
  assert.equal(res.status, 200);
  assert.match(res.headers['content-type'], /text\/csv/);
  assert.ok(res.text.includes(`"'=HYPERLINK(""x"")"`), res.text);
});

test('private profiles accept no enquiries', async () => {
  await makeOwner('lead-private', { visibility: 'private' });
  const res = await api().post('/api/v1/profiles/public/lead-private/leads').send({ name: 'Asha', email: 'asha@example.com' });
  assert.equal(res.status, 404);
});

test('link clicks show up as popular links on the dashboard', async () => {
  const owner = await makeOwner('event-shop');
  for (let i = 0; i < 2; i++) {
    const r = await api().post('/api/v1/profiles/public/event-shop/events').send({ type: 'link_clicked', label: 'Instagram' });
    assert.equal(r.status, 201, JSON.stringify(r.body));
  }
  const bad = await api().post('/api/v1/profiles/public/event-shop/events').send({ type: 'profile_view' });
  assert.equal(bad.status, 400);

  const dash = await api().get('/api/v1/dashboard/summary').set('Authorization', bearer(owner));
  assert.deepEqual(dash.body.data.popularLinks[0], { title: 'Instagram', clicks: 2, url: '#' });
  assert.equal(dash.body.data.statistics.linkClicks, 2);
});

test('views: crawlers are not counted and repeat visits within 30 minutes count once', async () => {
  const owner = await makeOwner('views-shop');
  const { ProfileView } = await import('../src/models/ProfileView.js');
  await api().get('/api/v1/profiles/public/views-shop').set('User-Agent', 'WhatsApp/2.23.20 A');
  await api().get('/api/v1/profiles/public/views-shop').set('User-Agent', 'Mozilla/5.0 Safari');
  await new Promise((r) => setTimeout(r, 150));
  await api().get('/api/v1/profiles/public/views-shop').set('User-Agent', 'Mozilla/5.0 Safari');
  await new Promise((r) => setTimeout(r, 200));
  const views = await ProfileView.find({ userId: owner._id }).lean();
  assert.equal(views.length, 1);
  assert.match(views[0].visitorIp, /^[0-9a-f]{64}$/); // hashed, not a raw IP
});

test('product image upload returns a URL (inline when Cloudinary is not configured)', async () => {
  const owner = await makeOwner('img-shop');
  const dataUri = 'data:image/png;base64,iVBORw0KGgo=';
  const res = await api().post('/api/v1/profiles/me/upload-image').set('Authorization', bearer(owner)).send({ dataUri });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.data.url, dataUri);
  const bad = await api().post('/api/v1/profiles/me/upload-image').set('Authorization', bearer(owner)).send({ dataUri: 'javascript:1' });
  assert.equal(bad.status, 400);
});

test('renaming the profile URL keeps the old link working', async () => {
  const owner = await makeOwner('old-name');
  const renamed = await api().put('/api/v1/profiles/me').set('Authorization', bearer(owner)).send({ slug: 'new-name' });
  assert.equal(renamed.status, 200, JSON.stringify(renamed.body));
  const viaOld = await api().get('/api/v1/profiles/public/old-name');
  assert.equal(viaOld.status, 200);
  assert.equal(viaOld.body.data.slug, 'new-name');
  assert.equal(viaOld.body.data.previousSlugs, undefined);
  const lead = await api().post('/api/v1/profiles/public/old-name/leads').send({ name: 'Asha', email: 'a@b.co' });
  assert.equal(lead.status, 201);
});

test('vCard escapes line breaks so fields cannot add properties', async () => {
  await makeOwner('vcard-shop', { companyName: 'Acme\nTEL:+1999', contactDetails: { email: 'a@b.co', phone: '+91 98765', whatsAppNumber: '' } });
  const res = await api().get('/api/v1/profiles/public/vcard-shop/vcard');
  assert.equal(res.status, 200);
  const lines = res.text.split('\r\n');
  assert.ok(lines.includes('FN:Acme\\nTEL:+1999'), res.text);
  assert.equal(lines.filter((l) => l.startsWith('TEL')).length, 1);
});

test('marking a notification read with a bad id is a 400, not a 500', async () => {
  const owner = await makeOwner('notif-shop');
  const res = await api().put('/api/v1/dashboard/notifications/not-an-id/read').set('Authorization', bearer(owner));
  assert.equal(res.status, 400);
});
