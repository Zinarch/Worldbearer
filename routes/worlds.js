const { Router } = require('express');
const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const { readDB, writeDB } = require('../db');
const { hashPassword, makeToken } = require('../middleware/auth');


const router = Router();


router.get('/worlds', (req, res) => {
  res.json(readDB().worlds);
});


router.post('/worlds', (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'name is required' });
  if (name.length > 100) return res.status(400).json({ error: 'name must be 100 characters or less' });
  const db = readDB();
  const world = { id: crypto.randomUUID(), name, description: (req.body.description || '').trim() };
  if (req.body.password) world.passwordHash = hashPassword(req.body.password);
  db.worlds.push(world);
  writeDB(db);
  res.status(201).json(world);
});


router.put('/worlds/:id', (req, res) => {
  const db = readDB();
  const idx = db.worlds.findIndex(w => w.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  if (req.body.password !== undefined) {
    if (req.body.password) db.worlds[idx].passwordHash = hashPassword(req.body.password);
    else delete db.worlds[idx].passwordHash;
    delete req.body.password;
  }
  db.worlds[idx] = { ...db.worlds[idx], ...req.body, id: req.params.id };
  writeDB(db);
  res.json(db.worlds[idx]);
});


router.delete('/worlds/:id', (req, res) => {
  const db = readDB();
  db.worlds = db.worlds.filter(w => w.id !== req.params.id);
  db.articles = db.articles.filter(a => a.worldId !== req.params.id);
  db.events = (db.events || []).filter(e => e.worldId !== req.params.id);
  db.pantheon = (db.pantheon || []).filter(d => d.worldId !== req.params.id);
  db.relationships = (db.relationships || []).filter(r => r.worldId !== req.params.id);
  db.diplomacy = (db.diplomacy || []).filter(d => d.worldId !== req.params.id);
  db.maps = (db.maps || []).filter(m => m.worldId !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});


const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { error: 'Too many attempts, try again later' } });
router.post('/worlds/:id/auth', authLimiter, (req, res) => {
  const db = readDB();
  const world = db.worlds.find(w => w.id === req.params.id);
  if (!world) return res.status(404).json({ error: 'Not found' });
  if (!world.passwordHash) return res.json({ token: 'open' });
  if (!req.body.password) return res.status(401).json({ error: 'Password required' });
  if (hashPassword(req.body.password) !== world.passwordHash) return res.status(401).json({ error: 'Wrong password' });
  res.json({ token: makeToken(world.id, world.passwordHash) });
});


router.get('/worlds/:id/locked', (req, res) => {
  const world = readDB().worlds.find(w => w.id === req.params.id);
  if (!world) return res.status(404).json({ error: 'Not found' });
  res.json({ locked: !!world.passwordHash });
});


router.get('/worlds/:worldId/stats', (req, res) => {
  const articles = readDB().articles.filter(a => a.worldId === req.params.worldId);
  const byCategory = {};
  let totalWords = 0;
  articles.forEach(a => {
    const cat = a.category || 'General';
    if (!byCategory[cat]) byCategory[cat] = { count: 0, words: 0 };
    byCategory[cat].count++;
    byCategory[cat].words += a.wordCount || 0;
    totalWords += a.wordCount || 0;
  });
  const lastEdited = articles.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))[0]?.updatedAt || null;
  res.json({ totalArticles: articles.length, totalWords, byCategory, lastEdited });
});


router.get('/worlds/:id/export', (req, res) => {
  const db = readDB();
  const world = db.worlds.find(w => w.id === req.params.id);
  if (!world) return res.status(404).json({ error: 'Not found' });
  const articles = db.articles.filter(a => a.worldId === req.params.id).map(({ versions: _v, ...a }) => a);
  const events = (db.events || []).filter(e => e.worldId === req.params.id);
  const pantheon = (db.pantheon || []).filter(p => p.worldId === req.params.id);
  res.json({ worldbearer_export: true, version: 1, exportedAt: new Date().toISOString(), world: { name: world.name, description: world.description }, articles, events, pantheon });
});


router.post('/worlds/import', express.json({ limit: '50mb' }), (req, res) => {
  const data = req.body;
  if (!data.worldbearer_export) return res.status(400).json({ error: 'Invalid export file' });
  const db = readDB();
  const worldId = crypto.randomUUID();
  const existing = db.worlds.find(w => w.name === data.world.name);
  const world = { id: worldId, name: existing ? data.world.name + ' (imported)' : data.world.name, description: data.world.description || '' };
  db.worlds.push(world);
  const idMap = {};
  (data.articles || []).forEach(a => { idMap[a.id] = crypto.randomUUID(); });
  (data.articles || []).forEach(a => {
    db.articles.push({ ...a, id: idMap[a.id], worldId, factionId: idMap[a.factionId] || a.factionId || '', nationId: idMap[a.nationId] || a.nationId || '', continentId: idMap[a.continentId] || a.continentId || '' });
  });
  (data.events || []).forEach(e => {
    if (!db.events) db.events = [];
    db.events.push({ ...e, id: crypto.randomUUID(), worldId, articleId: idMap[e.articleId] || e.articleId || '' });
  });
  (data.pantheon || []).forEach(p => {
    if (!db.pantheon) db.pantheon = [];
    db.pantheon.push({ ...p, id: crypto.randomUUID(), worldId });
  });
  writeDB(db);
  res.status(201).json(world);
});


module.exports = router;





