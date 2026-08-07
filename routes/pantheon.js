const { Router } = require('express');
const crypto = require('crypto');
const { readDB, writeDB } = require('../db');
const { worldWriteAuth } = require('../middleware/auth');


const router = Router();


router.get('/worlds/:worldId/pantheon', (req, res) => {
  res.json((readDB().pantheon || []).filter(d => d.worldId === req.params.worldId));
});


router.post('/pantheon', worldWriteAuth, (req, res) => {
  const { worldId, name, domain, description } = req.body;
  if (!worldId || typeof worldId !== 'string') return res.status(400).json({ error: 'worldId is required' });
  if (!name || typeof name !== 'string' || !name.trim()) return res.status(400).json({ error: 'name is required' });
  const db = readDB();
  if (!db.pantheon) db.pantheon = [];
  const deity = { id: crypto.randomUUID(), worldId, name: name.trim(), domain: (domain || '').trim(), description: (description || '').trim() };
  db.pantheon.push(deity);
  writeDB(db);
  res.status(201).json(deity);
});


router.put('/pantheon/:id', worldWriteAuth, (req, res) => {
  const db = readDB();
  if (!db.pantheon) db.pantheon = [];
  const idx = db.pantheon.findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  db.pantheon[idx] = { ...db.pantheon[idx], ...req.body, id: req.params.id };
  writeDB(db);
  res.json(db.pantheon[idx]);
});


router.delete('/pantheon/:id', worldWriteAuth, (req, res) => {
  const db = readDB();
  db.pantheon = (db.pantheon || []).filter(d => d.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});


module.exports = router;





