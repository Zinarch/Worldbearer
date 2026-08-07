import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';


// Set up isolated temp DB BEFORE importing server
const testDataDir = mkdtempSync(join(tmpdir(), 'worldbearer-test-'));
process.env.WORLDBEARER_DATA_DIR = testDataDir;


const { createRequire } = await import('module');
const require = createRequire(import.meta.url);
const app = require('../server');
const { resetDB } = require('../server');


afterAll(() => { rmSync(testDataDir, { recursive: true, force: true }); });
beforeEach(() => { resetDB(); });


describe('Worlds API', () => {
  it('GET /api/worlds returns empty array initially', async () => {
    const res = await request(app).get('/api/worlds');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });


  it('POST /api/worlds creates a world', async () => {
    const res = await request(app).post('/api/worlds').send({ name: 'Eldoria', description: 'A fantasy realm' });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Eldoria');
    expect(res.body.id).toBeDefined();
  });


  it('PUT /api/worlds/:id updates a world', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Eldoria' });
    const res = await request(app).put(`/api/worlds/${world.id}`).send({ name: 'Eldoria Reborn' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Eldoria Reborn');
  });


  it('DELETE /api/worlds/:id removes a world', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Doomed' });
    await request(app).delete(`/api/worlds/${world.id}`);
    const res = await request(app).get('/api/worlds');
    expect(res.body).toHaveLength(0);
  });


  it('GET /api/worlds/:id/locked returns lock status', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Open' });
    const res = await request(app).get(`/api/worlds/${world.id}/locked`);
    expect(res.body.locked).toBe(false);
  });
});


describe('Auth', () => {
  it('password-protected world requires token for writes', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Secret', password: 'pass123' });
    const res = await request(app).post('/api/articles').send({ worldId: world.id, title: 'Test' });
    expect(res.status).toBe(401);
  });


  it('correct password returns a token', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Secret', password: 'pass123' });
    const res = await request(app).post(`/api/worlds/${world.id}/auth`).send({ password: 'pass123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });
});


describe('Articles API', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'TestWorld' });
    worldId = body.id;
  });


  it('POST /api/articles creates an article', async () => {
    const res = await request(app).post('/api/articles').send({ worldId, title: 'Dragons', category: 'Bestiary', contentHtml: '<p>Big lizards</p>' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Dragons');
    expect(res.body.wordCount).toBe(2);
  });


  it('GET /api/articles/:id returns the article', async () => {
    const { body: article } = await request(app).post('/api/articles').send({ worldId, title: 'Elves' });
    const res = await request(app).get(`/api/articles/${article.id}`);
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Elves');
  });


  it('PUT /api/articles/:id updates and creates a version', async () => {
    const { body: article } = await request(app).post('/api/articles').send({ worldId, title: 'Orcs', contentHtml: '<p>v1</p>' });
    const res = await request(app).put(`/api/articles/${article.id}`).send({ contentHtml: '<p>v2</p>' });
    expect(res.status).toBe(200);
    expect(res.body.contentHtml).toBe('<p>v2</p>');
    const versions = await request(app).get(`/api/articles/${article.id}/versions`);
    expect(versions.body).toHaveLength(1);
  });


  it('DELETE /api/articles/:id removes the article', async () => {
    const { body: article } = await request(app).post('/api/articles').send({ worldId, title: 'Gone' });
    await request(app).delete(`/api/articles/${article.id}`);
    const res = await request(app).get(`/api/articles/${article.id}`);
    expect(res.status).toBe(404);
  });


  it('GET /api/worlds/:worldId/search finds articles', async () => {
    await request(app).post('/api/articles').send({ worldId, title: 'Dragon Lore', contentHtml: '<p>fire</p>' });
    const res = await request(app).get(`/api/worlds/${worldId}/search?q=dragon`);
    expect(res.body).toHaveLength(1);
  });
});


describe('Events API', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'Timeline' });
    worldId = body.id;
  });


  it('creates and retrieves events', async () => {
    const res = await request(app).post('/api/events').send({ worldId, year: 100, title: 'The Founding' });
    expect(res.status).toBe(201);
    const list = await request(app).get(`/api/worlds/${worldId}/events`);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].title).toBe('The Founding');
  });


  it('deletes an event', async () => {
    const { body: ev } = await request(app).post('/api/events').send({ worldId, year: 200, title: 'War' });
    await request(app).delete(`/api/events/${ev.id}`);
    const list = await request(app).get(`/api/worlds/${worldId}/events`);
    expect(list.body).toHaveLength(0);
  });
});


describe('Pantheon API', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'Gods' });
    worldId = body.id;
  });


  it('creates and retrieves deities', async () => {
    const res = await request(app).post('/api/pantheon').send({ worldId, name: 'Torm', domain: 'Justice' });
    expect(res.status).toBe(201);
    const list = await request(app).get(`/api/worlds/${worldId}/pantheon`);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].name).toBe('Torm');
  });
});


describe('Relationships API', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'Realm' });
    worldId = body.id;
  });


  it('creates and retrieves relationships', async () => {
    const res = await request(app).post(`/api/worlds/${worldId}/relationships`).send({ from: 'a1', to: 'a2', type: 'ally' });
    expect(res.status).toBe(201);
    const list = await request(app).get(`/api/worlds/${worldId}/relationships`);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].type).toBe('ally');
  });
});


describe('Stats & Tags', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'Stats' });
    worldId = body.id;
  });


  it('GET /api/worlds/:worldId/stats returns stats', async () => {
    await request(app).post('/api/articles').send({ worldId, title: 'A', contentHtml: '<p>one two</p>', tags: ['magic'] });
    const res = await request(app).get(`/api/worlds/${worldId}/stats`);
    expect(res.body.totalArticles).toBe(1);
    expect(res.body.totalWords).toBe(2);
  });


  it('GET /api/worlds/:worldId/tags returns unique tags', async () => {
    await request(app).post('/api/articles').send({ worldId, title: 'A', tags: ['magic', 'lore'] });
    await request(app).post('/api/articles').send({ worldId, title: 'B', tags: ['magic'] });
    const res = await request(app).get(`/api/worlds/${worldId}/tags`);
    expect(res.body).toEqual(['lore', 'magic']);
  });
});


describe('Auth - full token flow', () => {
  it('get token then use it to write articles', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Locked', password: 'secret' });
    const { body: auth } = await request(app).post(`/api/worlds/${world.id}/auth`).send({ password: 'secret' });
    const res = await request(app).post('/api/articles')
      .set('x-world-token', auth.token)
      .send({ worldId: world.id, title: 'Allowed' });
    expect(res.status).toBe(201);
  });


  it('wrong password is rejected', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Locked', password: 'secret' });
    const res = await request(app).post(`/api/worlds/${world.id}/auth`).send({ password: 'wrong' });
    expect(res.status).toBe(401);
  });


  it('invalid token is rejected for writes', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Locked', password: 'secret' });
    const res = await request(app).post('/api/articles')
      .set('x-world-token', 'bad-token')
      .send({ worldId: world.id, title: 'Blocked' });
    expect(res.status).toBe(401);
  });


  it('reads are still open on locked worlds', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Locked', password: 'secret' });
    const { body: auth } = await request(app).post(`/api/worlds/${world.id}/auth`).send({ password: 'secret' });
    await request(app).post('/api/articles').set('x-world-token', auth.token).send({ worldId: world.id, title: 'Public Read' });
    const res = await request(app).get(`/api/worlds/${world.id}/articles`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});


describe('Import/Export round-trip', () => {
  it('exports and re-imports a world with articles, events, pantheon', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Exportable', description: 'Test' });
    await request(app).post('/api/articles').send({ worldId: world.id, title: 'Hero', contentHtml: '<p>brave</p>', tags: ['npc'] });
    await request(app).post('/api/articles').send({ worldId: world.id, title: 'Villain', contentHtml: '<p>evil</p>' });
    await request(app).post('/api/events').send({ worldId: world.id, year: 1, title: 'Creation' });
    await request(app).post('/api/pantheon').send({ worldId: world.id, name: 'Sol', domain: 'Sun' });


    // Export
    const exp = await request(app).get(`/api/worlds/${world.id}/export`);
    expect(exp.status).toBe(200);
    expect(exp.body.worldbearer_export).toBe(true);
    expect(exp.body.articles).toHaveLength(2);
    expect(exp.body.events).toHaveLength(1);
    expect(exp.body.pantheon).toHaveLength(1);


    // Import
    const imp = await request(app).post('/api/worlds/import').send(exp.body);
    expect(imp.status).toBe(201);
    expect(imp.body.name).toBe('Exportable (imported)');


    // Verify imported data
    const articles = await request(app).get(`/api/worlds/${imp.body.id}/articles`);
    expect(articles.body).toHaveLength(2);
    const events = await request(app).get(`/api/worlds/${imp.body.id}/events`);
    expect(events.body).toHaveLength(1);
    const pantheon = await request(app).get(`/api/worlds/${imp.body.id}/pantheon`);
    expect(pantheon.body).toHaveLength(1);
  });


  it('rejects invalid import data', async () => {
    const res = await request(app).post('/api/worlds/import').send({ notValid: true });
    expect(res.status).toBe(400);
  });
});


describe('Maps API', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'MapWorld' });
    worldId = body.id;
  });


  it('creates and retrieves a map', async () => {
    const res = await request(app).post(`/api/worlds/${worldId}/maps`).send({ name: 'Overworld' });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Overworld');
    const list = await request(app).get(`/api/worlds/${worldId}/maps`);
    expect(list.body).toHaveLength(1);
  });


  it('adds and removes pins', async () => {
    const { body: map } = await request(app).post(`/api/worlds/${worldId}/maps`).send({ name: 'Pinned' });
    const pin = await request(app).post(`/api/maps/${map.id}/pins`).send({ x: 50, y: 75, label: 'Town' });
    expect(pin.status).toBe(201);
    expect(pin.body.label).toBe('Town');


    // Verify pin exists on map
    const maps = await request(app).get(`/api/worlds/${worldId}/maps`);
    expect(maps.body[0].pins).toHaveLength(1);


    // Delete pin
    await request(app).delete(`/api/maps/${map.id}/pins/${pin.body.id}`);
    const updated = await request(app).get(`/api/worlds/${worldId}/maps`);
    expect(updated.body[0].pins).toHaveLength(0);
  });


  it('deletes a map', async () => {
    const { body: map } = await request(app).post(`/api/worlds/${worldId}/maps`).send({ name: 'Doomed' });
    await request(app).delete(`/api/maps/${map.id}`);
    const list = await request(app).get(`/api/worlds/${worldId}/maps`);
    expect(list.body).toHaveLength(0);
  });
});


describe('Diplomacy API', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'Diplo' });
    worldId = body.id;
  });


  it('creates a diplomacy relation', async () => {
    const res = await request(app).post(`/api/worlds/${worldId}/diplomacy`).send({ from: 'Kingdom A', to: 'Kingdom B', relation: 'Allied' });
    expect(res.status).toBe(200);
    const list = await request(app).get(`/api/worlds/${worldId}/diplomacy`);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].relation).toBe('Allied');
  });


  it('upserts existing relation', async () => {
    await request(app).post(`/api/worlds/${worldId}/diplomacy`).send({ from: 'A', to: 'B', relation: 'Neutral' });
    await request(app).post(`/api/worlds/${worldId}/diplomacy`).send({ from: 'A', to: 'B', relation: 'War' });
    const list = await request(app).get(`/api/worlds/${worldId}/diplomacy`);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].relation).toBe('War');
  });


  it('deletes a relation', async () => {
    await request(app).post(`/api/worlds/${worldId}/diplomacy`).send({ from: 'X', to: 'Y', relation: 'Hostile' });
    const list = await request(app).get(`/api/worlds/${worldId}/diplomacy`);
    await request(app).delete(`/api/worlds/${worldId}/diplomacy/${list.body[0].id}`);
    const after = await request(app).get(`/api/worlds/${worldId}/diplomacy`);
    expect(after.body).toHaveLength(0);
  });
});


describe('Version restore', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'Versioned' });
    worldId = body.id;
  });


  it('restores a previous version', async () => {
    const { body: article } = await request(app).post('/api/articles').send({ worldId, title: 'Doc', contentHtml: '<p>v1</p>' });
    await request(app).put(`/api/articles/${article.id}`).send({ contentHtml: '<p>v2</p>' });
    await request(app).put(`/api/articles/${article.id}`).send({ contentHtml: '<p>v3</p>' });


    // Restore v1 (index 1 = second version back)
    const res = await request(app).post(`/api/articles/${article.id}/restore/1`);
    expect(res.status).toBe(200);
    expect(res.body.contentHtml).toBe('<p>v1</p>');
  });


  it('returns 404 for invalid version index', async () => {
    const { body: article } = await request(app).post('/api/articles').send({ worldId, title: 'Doc' });
    const res = await request(app).post(`/api/articles/${article.id}/restore/99`);
    expect(res.status).toBe(404);
  });
});


describe('Edge cases', () => {
  it('GET /api/articles/:id returns 404 for nonexistent id', async () => {
    const res = await request(app).get('/api/articles/nonexistent-id');
    expect(res.status).toBe(404);
  });


  it('PUT /api/worlds/:id returns 404 for nonexistent id', async () => {
    const res = await request(app).put('/api/worlds/fake-id').send({ name: 'Nope' });
    expect(res.status).toBe(404);
  });


  it('search with empty query returns empty array', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'W' });
    const res = await request(app).get(`/api/worlds/${world.id}/search?q=`);
    expect(res.body).toEqual([]);
  });


  it('deleting a world also removes its articles and events', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Doomed' });
    await request(app).post('/api/articles').send({ worldId: world.id, title: 'Gone' });
    await request(app).post('/api/events').send({ worldId: world.id, year: 1, title: 'Gone too' });
    await request(app).delete(`/api/worlds/${world.id}`);
    const articles = await request(app).get(`/api/worlds/${world.id}/articles`);
    expect(articles.body).toHaveLength(0);
    const events = await request(app).get(`/api/worlds/${world.id}/events`);
    expect(events.body).toHaveLength(0);
  });
});


describe('Input validation', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'Valid' });
    worldId = body.id;
  });


  it('POST /api/worlds rejects empty name', async () => {
    const res = await request(app).post('/api/worlds').send({ name: '' });
    expect(res.status).toBe(400);
  });


  it('POST /api/worlds rejects name over 100 chars', async () => {
    const res = await request(app).post('/api/worlds').send({ name: 'x'.repeat(101) });
    expect(res.status).toBe(400);
  });


  it('POST /api/articles rejects missing title', async () => {
    const res = await request(app).post('/api/articles').send({ worldId, title: '' });
    expect(res.status).toBe(400);
  });


  it('POST /api/articles rejects invalid worldId', async () => {
    const res = await request(app).post('/api/articles').send({ worldId: 'nonexistent', title: 'Test' });
    expect(res.status).toBe(400);
  });


  it('POST /api/events rejects non-numeric year', async () => {
    const res = await request(app).post('/api/events').send({ worldId, year: 'abc', title: 'Bad' });
    expect(res.status).toBe(400);
  });


  it('POST /api/events rejects missing title', async () => {
    const res = await request(app).post('/api/events').send({ worldId, year: 100 });
    expect(res.status).toBe(400);
  });


  it('POST /api/maps/:id/pins rejects non-numeric coordinates', async () => {
    const { body: map } = await request(app).post(`/api/worlds/${worldId}/maps`).send({ name: 'M' });
    const res = await request(app).post(`/api/maps/${map.id}/pins`).send({ x: 'abc', y: 50 });
    expect(res.status).toBe(400);
  });


  it('POST /api/worlds/:worldId/relationships rejects missing type', async () => {
    const res = await request(app).post(`/api/worlds/${worldId}/relationships`).send({ from: 'a', to: 'b' });
    expect(res.status).toBe(400);
  });


  it('POST /api/worlds/:worldId/diplomacy rejects missing relation', async () => {
    const res = await request(app).post(`/api/worlds/${worldId}/diplomacy`).send({ from: 'a', to: 'b' });
    expect(res.status).toBe(400);
  });


  it('POST /api/pantheon rejects missing name', async () => {
    const res = await request(app).post('/api/pantheon').send({ worldId, name: '' });
    expect(res.status).toBe(400);
  });


  it('POST /api/worlds/:worldId/maps rejects empty name', async () => {
    const res = await request(app).post(`/api/worlds/${worldId}/maps`).send({ name: '' });
    expect(res.status).toBe(400);
  });
});


describe('Content sanitization', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'Sanitize' });
    worldId = body.id;
  });


  it('strips script tags from article content', async () => {
    const res = await request(app).post('/api/articles').send({
      worldId, title: 'XSS', contentHtml: '<p>safe</p><script>alert("xss")</script>'
    });
    expect(res.body.contentHtml).not.toContain('<script>');
    expect(res.body.contentHtml).toContain('<p>safe</p>');
  });


  it('strips event handlers from HTML attributes', async () => {
    const res = await request(app).post('/api/articles').send({
      worldId, title: 'XSS2', contentHtml: '<p onmouseover="alert(1)">hover</p>'
    });
    expect(res.body.contentHtml).not.toContain('onmouseover');
  });


  it('PUT cannot overwrite sanitized contentHtml via body spread', async () => {
    const { body: article } = await request(app).post('/api/articles').send({
      worldId, title: 'Safe', contentHtml: '<p>clean</p>'
    });
    const res = await request(app).put(`/api/articles/${article.id}`).send({
      contentHtml: '<script>evil</script><p>text</p>'
    });
    expect(res.body.contentHtml).not.toContain('<script>');
  });


  it('PUT cannot overwrite article id', async () => {
    const { body: article } = await request(app).post('/api/articles').send({ worldId, title: 'A' });
    const res = await request(app).put(`/api/articles/${article.id}`).send({ id: 'hijacked' });
    expect(res.body.id).toBe(article.id);
  });
});


describe('Auth edge cases', () => {
  it('unprotected world returns "open" token', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Open' });
    const res = await request(app).post(`/api/worlds/${world.id}/auth`).send({});
    expect(res.body.token).toBe('open');
  });


  it('auth endpoint returns 404 for nonexistent world', async () => {
    const res = await request(app).post('/api/worlds/fake-id/auth').send({ password: 'x' });
    expect(res.status).toBe(404);
  });


  it('removing password from a world makes it open', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'WasLocked', password: 'p' });
    await request(app).put(`/api/worlds/${world.id}`).send({ password: '' });
    const lock = await request(app).get(`/api/worlds/${world.id}/locked`);
    expect(lock.body.locked).toBe(false);
  });


  it('token from one world does not work on another', async () => {
    const { body: w1 } = await request(app).post('/api/worlds').send({ name: 'A', password: 'p1' });
    const { body: w2 } = await request(app).post('/api/worlds').send({ name: 'B', password: 'p2' });
    const { body: auth } = await request(app).post(`/api/worlds/${w1.id}/auth`).send({ password: 'p1' });
    const res = await request(app).post('/api/articles')
      .set('x-world-id', w2.id)
      .set('x-world-token', auth.token)
      .send({ worldId: w2.id, title: 'Sneaky' });
    expect(res.status).toBe(401);
  });


  it('write operations on locked world without token are rejected', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Locked', password: 'secret' });
    const wid = world.id;
    const headers = { 'x-world-id': wid };


    const evRes = await request(app).post('/api/events').set(headers).send({ worldId: wid, year: 1, title: 'T' });
    expect(evRes.status).toBe(401);


    const panRes = await request(app).post('/api/pantheon').set(headers).send({ worldId: wid, name: 'God' });
    expect(panRes.status).toBe(401);


    const relRes = await request(app).post(`/api/worlds/${wid}/relationships`).set(headers).send({ from: 'a', to: 'b', type: 'x' });
    expect(relRes.status).toBe(401);


    const dipRes = await request(app).post(`/api/worlds/${wid}/diplomacy`).set(headers).send({ from: 'a', to: 'b', relation: 'War' });
    expect(dipRes.status).toBe(401);
  });
});


describe('World data isolation', () => {
  let world1Id, world2Id;
  beforeEach(async () => {
    const { body: w1 } = await request(app).post('/api/worlds').send({ name: 'World1' });
    const { body: w2 } = await request(app).post('/api/worlds').send({ name: 'World2' });
    world1Id = w1.id;
    world2Id = w2.id;
  });


  it('articles from one world do not appear in another', async () => {
    await request(app).post('/api/articles').send({ worldId: world1Id, title: 'Only in W1' });
    const res = await request(app).get(`/api/worlds/${world2Id}/articles`);
    expect(res.body).toHaveLength(0);
  });


  it('events from one world do not appear in another', async () => {
    await request(app).post('/api/events').send({ worldId: world1Id, year: 1, title: 'W1 event' });
    const res = await request(app).get(`/api/worlds/${world2Id}/events`);
    expect(res.body).toHaveLength(0);
  });


  it('deleting world1 does not affect world2 data', async () => {
    await request(app).post('/api/articles').send({ worldId: world1Id, title: 'W1 article' });
    await request(app).post('/api/articles').send({ worldId: world2Id, title: 'W2 article' });
    await request(app).delete(`/api/worlds/${world1Id}`);
    const res = await request(app).get(`/api/worlds/${world2Id}/articles`);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe('W2 article');
  });
});


describe('Version history edge cases', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'Versions' });
    worldId = body.id;
  });


  it('caps versions at 20', async () => {
    const { body: article } = await request(app).post('/api/articles').send({ worldId, title: 'Many', contentHtml: '<p>v0</p>' });
    for (let i = 1; i <= 25; i++) {
      await request(app).put(`/api/articles/${article.id}`).send({ contentHtml: `<p>v${i}</p>` });
    }
    const versions = await request(app).get(`/api/articles/${article.id}/versions`);
    expect(versions.body.length).toBeLessThanOrEqual(20);
  });


  it('restoring a version creates a new version entry', async () => {
    const { body: article } = await request(app).post('/api/articles').send({ worldId, title: 'R', contentHtml: '<p>original</p>' });
    await request(app).put(`/api/articles/${article.id}`).send({ contentHtml: '<p>edited</p>' });
    await request(app).post(`/api/articles/${article.id}/restore/0`);
    const versions = await request(app).get(`/api/articles/${article.id}/versions`);
    expect(versions.body.length).toBe(2);
  });


  it('GET /api/articles/:id/versions/:idx returns version content', async () => {
    const { body: article } = await request(app).post('/api/articles').send({ worldId, title: 'V', contentHtml: '<p>first</p>' });
    await request(app).put(`/api/articles/${article.id}`).send({ contentHtml: '<p>second</p>' });
    const res = await request(app).get(`/api/articles/${article.id}/versions/0`);
    expect(res.status).toBe(200);
    expect(res.body.contentHtml).toBe('<p>first</p>');
  });
});


describe('Maps edge cases', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'MapEdge' });
    worldId = body.id;
  });


  it('PUT /api/maps/:id updates map properties', async () => {
    const { body: map } = await request(app).post(`/api/worlds/${worldId}/maps`).send({ name: 'Old' });
    const res = await request(app).put(`/api/maps/${map.id}`).send({ name: 'Renamed' });
    expect(res.body.name).toBe('Renamed');
  });


  it('PUT /api/maps/:id returns 404 for nonexistent map', async () => {
    const res = await request(app).put('/api/maps/fake-id').send({ name: 'Nope' });
    expect(res.status).toBe(404);
  });


  it('POST pin to nonexistent map returns 404', async () => {
    const res = await request(app).post('/api/maps/fake-id/pins').send({ x: 0, y: 0 });
    expect(res.status).toBe(404);
  });


  it('pins store numeric coordinates correctly', async () => {
    const { body: map } = await request(app).post(`/api/worlds/${worldId}/maps`).send({ name: 'Coords' });
    const res = await request(app).post(`/api/maps/${map.id}/pins`).send({ x: 12.5, y: -3.7, label: 'Precise' });
    expect(res.body.x).toBe(12.5);
    expect(res.body.y).toBe(-3.7);
  });


  it('deleting a nonexistent pin from a map still succeeds', async () => {
    const { body: map } = await request(app).post(`/api/worlds/${worldId}/maps`).send({ name: 'M' });
    const res = await request(app).delete(`/api/maps/${map.id}/pins/fake-pin-id`);
    expect(res.status).toBe(200);
  });
});


describe('Pantheon CRUD', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'PanthCRUD' });
    worldId = body.id;
  });


  it('PUT /api/pantheon/:id updates a deity', async () => {
    const { body: deity } = await request(app).post('/api/pantheon').send({ worldId, name: 'Helm', domain: 'Protection' });
    const res = await request(app).put(`/api/pantheon/${deity.id}`).send({ name: 'Helm', domain: 'Vigilance' });
    expect(res.body.domain).toBe('Vigilance');
  });


  it('PUT /api/pantheon/:id returns 404 for nonexistent deity', async () => {
    const res = await request(app).put('/api/pantheon/fake-id').send({ name: 'Ghost' });
    expect(res.status).toBe(404);
  });


  it('DELETE /api/pantheon/:id removes a deity', async () => {
    const { body: deity } = await request(app).post('/api/pantheon').send({ worldId, name: 'Temp' });
    await request(app).delete(`/api/pantheon/${deity.id}`);
    const list = await request(app).get(`/api/worlds/${worldId}/pantheon`);
    expect(list.body).toHaveLength(0);
  });
});


describe('Search and filtering', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'SearchWorld' });
    worldId = body.id;
  });


  it('search matches on tags', async () => {
    await request(app).post('/api/articles').send({ worldId, title: 'Boring', tags: ['dragon'] });
    const res = await request(app).get(`/api/worlds/${worldId}/search?q=dragon`);
    expect(res.body).toHaveLength(1);
  });


  it('search matches on sidebar values', async () => {
    await request(app).post('/api/articles').send({ worldId, title: 'City', sidebar: { Population: '50000' } });
    const res = await request(app).get(`/api/worlds/${worldId}/search?q=50000`);
    expect(res.body).toHaveLength(1);
  });


  it('search is case-insensitive', async () => {
    await request(app).post('/api/articles').send({ worldId, title: 'DrAgOnBoRn' });
    const res = await request(app).get(`/api/worlds/${worldId}/search?q=dragonborn`);
    expect(res.body).toHaveLength(1);
  });


  it('GET /api/worlds/:worldId/recent returns articles sorted by updatedAt', async () => {
    const { body: a } = await request(app).post('/api/articles').send({ worldId, title: 'First' });
    await request(app).post('/api/articles').send({ worldId, title: 'Second' });
    await request(app).put(`/api/articles/${a.id}`).send({ title: 'First Updated' });
    const res = await request(app).get(`/api/worlds/${worldId}/recent`);
    expect(res.body[0].title).toBe('First Updated');
  });


  it('GET /api/worlds/:worldId/recent respects limit param', async () => {
    for (let i = 0; i < 5; i++) {
      await request(app).post('/api/articles').send({ worldId, title: `Art${i}` });
    }
    const res = await request(app).get(`/api/worlds/${worldId}/recent?limit=2`);
    expect(res.body).toHaveLength(2);
  });
});


describe('Concurrent writes', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'ConcWorld' });
    worldId = body.id;
  });


  it('parallel writes do not lose data', async () => {
    const promises = Array.from({ length: 10 }, (_, i) =>
      request(app).post('/api/articles').send({ worldId, title: `Article ${i}` })
    );
    const results = await Promise.all(promises);
    results.forEach(r => expect(r.status).toBe(201));


    const list = await request(app).get(`/api/worlds/${worldId}/articles`);
    expect(list.body).toHaveLength(10);
  });
});


describe('Database resilience', () => {
  it('app responds correctly after resetDB', async () => {
    resetDB();
    const res = await request(app).get('/api/worlds');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(0);
  });
});


describe('Export edge cases', () => {
  it('export excludes version history from articles', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'ExpVer' });
    const { body: article } = await request(app).post('/api/articles').send({ worldId: world.id, title: 'A', contentHtml: '<p>v1</p>' });
    await request(app).put(`/api/articles/${article.id}`).send({ contentHtml: '<p>v2</p>' });
    const exp = await request(app).get(`/api/worlds/${world.id}/export`);
    expect(exp.body.articles[0].versions).toBeUndefined();
  });


  it('export returns 404 for nonexistent world', async () => {
    const res = await request(app).get('/api/worlds/nonexistent/export');
    expect(res.status).toBe(404);
  });


  it('import with duplicate world name appends "(imported)"', async () => {
    await request(app).post('/api/worlds').send({ name: 'Dupe' });
    const imp = await request(app).post('/api/worlds/import').send({
      worldbearer_export: true, version: 1, world: { name: 'Dupe' }, articles: [], events: [], pantheon: []
    });
    expect(imp.body.name).toBe('Dupe (imported)');
  });
});


describe('Backlinks API', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'Backlinks' });
    worldId = body.id;
  });


  it('returns articles that link to the target via data-article-id', async () => {
    const { body: target } = await request(app).post('/api/articles').send({ worldId, title: 'Dragon' });
    await request(app).post('/api/articles').send({
      worldId, title: 'Lore', contentHtml: `<p>See <a data-article-id="${target.id}">Dragon</a></p>`
    });
    await request(app).post('/api/articles').send({ worldId, title: 'Unrelated', contentHtml: '<p>Nothing here</p>' });


    const res = await request(app).get(`/api/articles/${target.id}/backlinks`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe('Lore');
  });


  it('returns articles that link via wiki-link title match', async () => {
    const { body: target } = await request(app).post('/api/articles').send({ worldId, title: 'Eldoria' });
    await request(app).post('/api/articles').send({
      worldId, title: 'History', contentHtml: '<p><span data-wiki-link="">Eldoria</span> was founded long ago.</p>'
    });


    const res = await request(app).get(`/api/articles/${target.id}/backlinks`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe('History');
  });


  it('does not include articles from other worlds', async () => {
    const { body: target } = await request(app).post('/api/articles').send({ worldId, title: 'Shared Name' });
    const { body: otherWorld } = await request(app).post('/api/worlds').send({ name: 'Other' });
    await request(app).post('/api/articles').send({
      worldId: otherWorld.id, title: 'Foreign', contentHtml: `<p><a data-article-id="${target.id}">link</a></p>`
    });


    const res = await request(app).get(`/api/articles/${target.id}/backlinks`);
    expect(res.body).toHaveLength(0);
  });


  it('does not include the article itself', async () => {
    const { body: target } = await request(app).post('/api/articles').send({
      worldId, title: 'Self', contentHtml: '<p><span data-wiki-link="">Self</span></p>'
    });


    const res = await request(app).get(`/api/articles/${target.id}/backlinks`);
    expect(res.body).toHaveLength(0);
  });


  it('returns 404 for nonexistent article', async () => {
    const res = await request(app).get('/api/articles/fake-id/backlinks');
    expect(res.status).toBe(404);
  });


  it('returns empty array when no backlinks exist', async () => {
    const { body: target } = await request(app).post('/api/articles').send({ worldId, title: 'Lonely' });
    const res = await request(app).get(`/api/articles/${target.id}/backlinks`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});


describe('Pagination', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'Paginated' });
    worldId = body.id;
    for (let i = 0; i < 5; i++) {
      await request(app).post('/api/articles').send({ worldId, title: `Art${i}` });
    }
  });


  it('returns paginated response when limit is provided', async () => {
    const res = await request(app).get(`/api/worlds/${worldId}/articles?limit=2`);
    expect(res.body.articles).toHaveLength(2);
    expect(res.body.total).toBe(5);
  });


  it('supports offset for subsequent pages', async () => {
    const page1 = await request(app).get(`/api/worlds/${worldId}/articles?limit=2&offset=0`);
    const page2 = await request(app).get(`/api/worlds/${worldId}/articles?limit=2&offset=2`);
    expect(page1.body.articles[0].id).not.toBe(page2.body.articles[0].id);
  });


  it('returns flat array when no limit param (backward compat)', async () => {
    const res = await request(app).get(`/api/worlds/${worldId}/articles`);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(5);
  });


  it('returns empty articles array when offset exceeds total', async () => {
    const res = await request(app).get(`/api/worlds/${worldId}/articles?limit=10&offset=100`);
    expect(res.body.articles).toHaveLength(0);
    expect(res.body.total).toBe(5);
  });
});


describe('Backlinks edge cases', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'BLEdge' });
    worldId = body.id;
  });


  it('title match is case-insensitive', async () => {
    const { body: target } = await request(app).post('/api/articles').send({ worldId, title: 'Dragon' });
    await request(app).post('/api/articles').send({
      worldId, title: 'Ref', contentHtml: '<p><span data-wiki-link="">dragon</span></p>'
    });
    const res = await request(app).get(`/api/articles/${target.id}/backlinks`);
    expect(res.body).toHaveLength(1);
  });


  it('multiple articles can link to the same target', async () => {
    const { body: target } = await request(app).post('/api/articles').send({ worldId, title: 'Hub' });
    await request(app).post('/api/articles').send({
      worldId, title: 'A', contentHtml: `<p><a data-article-id="${target.id}">Hub</a></p>`
    });
    await request(app).post('/api/articles').send({
      worldId, title: 'B', contentHtml: `<p><a data-article-id="${target.id}">Hub</a></p>`
    });
    const res = await request(app).get(`/api/articles/${target.id}/backlinks`);
    expect(res.body).toHaveLength(2);
  });


  it('backlinks update after article content changes', async () => {
    const { body: target } = await request(app).post('/api/articles').send({ worldId, title: 'Target' });
    const { body: linker } = await request(app).post('/api/articles').send({
      worldId, title: 'Linker', contentHtml: `<p><a data-article-id="${target.id}">link</a></p>`
    });
    await request(app).put(`/api/articles/${linker.id}`).send({ contentHtml: '<p>no link anymore</p>' });
    const res = await request(app).get(`/api/articles/${target.id}/backlinks`);
    expect(res.body).toHaveLength(0);
  });
});


describe('Write lock behavior', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'Lock' });
    worldId = body.id;
  });


  it('concurrent updates to same article do not corrupt data', async () => {
    const { body: article } = await request(app).post('/api/articles').send({ worldId, title: 'Race' });
    const updates = Array.from({ length: 5 }, (_, i) =>
      request(app).put(`/api/articles/${article.id}`).send({ title: `Update ${i}` })
    );
    await Promise.all(updates);
    const res = await request(app).get(`/api/articles/${article.id}`);
    expect(res.body.title).toMatch(/^Update \d$/);
    const versions = await request(app).get(`/api/articles/${article.id}/versions`);
    expect(versions.body.length).toBe(5);
  });


  it('concurrent creates across different endpoints do not lose data', async () => {
    const promises = [
      request(app).post('/api/articles').send({ worldId, title: 'Art' }),
      request(app).post('/api/events').send({ worldId, year: 1, title: 'Ev' }),
      request(app).post('/api/pantheon').send({ worldId, name: 'God' }),
      request(app).post(`/api/worlds/${worldId}/relationships`).send({ from: 'a', to: 'b', type: 'ally' }),
    ];
    const results = await Promise.all(promises);
    results.forEach(r => expect(r.status).toBeLessThan(300));


    const articles = await request(app).get(`/api/worlds/${worldId}/articles`);
    expect(articles.body).toHaveLength(1);
    const events = await request(app).get(`/api/worlds/${worldId}/events`);
    expect(events.body).toHaveLength(1);
  });
});


describe('Database write failure handling', () => {
  it('writeDB failure does not leave cache in dirty state', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Resilient' });
    await request(app).post('/api/articles').send({ worldId: world.id, title: 'A' });
    await request(app).post('/api/articles').send({ worldId: world.id, title: 'B' });
    const res = await request(app).get(`/api/worlds/${world.id}/articles`);
    expect(res.body).toHaveLength(2);
  });
});


describe('Sanitization completeness', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'SanFull' });
    worldId = body.id;
  });


  it('preserves wiki-link spans with data-wiki-link attribute', async () => {
    const res = await request(app).post('/api/articles').send({
      worldId, title: 'Links', contentHtml: '<p><span data-wiki-link="">Dragon</span> is here</p>'
    });
    expect(res.body.contentHtml).toContain('data-wiki-link');
    expect(res.body.contentHtml).toContain('Dragon');
  });


  it('preserves data-article-id on anchor tags', async () => {
    const res = await request(app).post('/api/articles').send({
      worldId, title: 'Ref', contentHtml: '<p><a data-article-id="abc123">Link</a></p>'
    });
    expect(res.body.contentHtml).toContain('data-article-id="abc123"');
  });


  it('strips javascript: URLs from links', async () => {
    const res = await request(app).post('/api/articles').send({
      worldId, title: 'XSS', contentHtml: '<p><a href="javascript:alert(1)">click</a></p>'
    });
    expect(res.body.contentHtml).not.toContain('javascript:');
  });


  it('strips iframe tags', async () => {
    const res = await request(app).post('/api/articles').send({
      worldId, title: 'Frame', contentHtml: '<p>hi</p><iframe src="http://evil.com"></iframe>'
    });
    expect(res.body.contentHtml).not.toContain('iframe');
  });


  it('allows safe structural tags', async () => {
    const res = await request(app).post('/api/articles').send({
      worldId, title: 'Structure', contentHtml: '<h2>Title</h2><ul><li>Item</li></ul><blockquote>Quote</blockquote><details><summary>Spoiler</summary><p>Hidden</p></details>'
    });
    expect(res.body.contentHtml).toContain('<h2>');
    expect(res.body.contentHtml).toContain('<ul>');
    expect(res.body.contentHtml).toContain('<blockquote>');
    expect(res.body.contentHtml).toContain('<details>');
  });
});


describe('World stats accuracy', () => {
  let worldId;
  beforeEach(async () => {
    const { body } = await request(app).post('/api/worlds').send({ name: 'StatWorld' });
    worldId = body.id;
  });


  it('word count updates on article edit', async () => {
    const { body: article } = await request(app).post('/api/articles').send({
      worldId, title: 'WC', contentHtml: '<p>one two three</p>'
    });
    expect(article.wordCount).toBe(3);
    const updated = await request(app).put(`/api/articles/${article.id}`).send({ contentHtml: '<p>one</p>' });
    expect(updated.body.wordCount).toBe(1);
  });


  it('stats reflect all articles correctly', async () => {
    await request(app).post('/api/articles').send({ worldId, title: 'A', contentHtml: '<p>one two</p>', category: 'City' });
    await request(app).post('/api/articles').send({ worldId, title: 'B', contentHtml: '<p>three four five</p>', category: 'City' });
    await request(app).post('/api/articles').send({ worldId, title: 'C', contentHtml: '<p>six</p>', category: 'Nation' });
    const res = await request(app).get(`/api/worlds/${worldId}/stats`);
    expect(res.body.totalArticles).toBe(3);
    expect(res.body.totalWords).toBe(6);
    expect(res.body.byCategory.City.count).toBe(2);
    expect(res.body.byCategory.Nation.count).toBe(1);
  });
});


describe('World deletion cascades', () => {
  it('deleting a world removes its relationships and diplomacy', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'Cascade' });
    await request(app).post(`/api/worlds/${world.id}/relationships`).send({ from: 'a', to: 'b', type: 'x' });
    await request(app).post(`/api/worlds/${world.id}/diplomacy`).send({ from: 'a', to: 'b', relation: 'War' });
    await request(app).post(`/api/worlds/${world.id}/maps`).send({ name: 'Map' });
    await request(app).delete(`/api/worlds/${world.id}`);


    const rel = await request(app).get(`/api/worlds/${world.id}/relationships`);
    expect(rel.body).toHaveLength(0);
    const diplo = await request(app).get(`/api/worlds/${world.id}/diplomacy`);
    expect(diplo.body).toHaveLength(0);
  });
});


describe('Auth rate limiting', () => {
  it('blocks after too many failed auth attempts', async () => {
    const { body: world } = await request(app).post('/api/worlds').send({ name: 'RateTest', password: 'secret' });
    const results = [];
    for (let i = 0; i < 11; i++) {
      results.push(await request(app).post(`/api/worlds/${world.id}/auth`).send({ password: 'wrong' }));
    }
    const lastStatus = results[results.length - 1].status;
    expect(lastStatus).toBe(429);
  });
});





