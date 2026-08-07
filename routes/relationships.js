const { Router } = require('express');
const crypto = require('crypto');
const { readDB, writeDB } = require('../db');
const { worldWriteAuth } = require('../middleware/auth');


const router = Router();


router.get('/worlds/:worldId/relationships', (req, res) => {
  res.json((readDB().relationships || []).filter(r => r.worldId === req.params.worldId));
});


router.post('/worlds/:worldId/relationships', worldWriteAuth, (req, res) => {
  const { from, to, type } = req.body;
  if (!from || typeof from !== 'string') return res.status(400).json({ error: 'from is required' });
  if (!to || typeof to !== 'string') return res.status(400).json({ error: 'to is required' });
  if (!type || typeof type !== 'string' || !type.trim()) return res.status(400).json({ error: 'type is required' });
  const db = readDB();
  if (!db.relationships) db.relationships = [];
  const rel = { id: crypto.randomUUID(), worldId: req.params.worldId, from, to, type: type.trim() };
  db.relationships.push(rel);
  writeDB(db);
  res.status(201).json(rel);
});


router.delete('/relationships/:id', worldWriteAuth, (req, res) => {
  const db = readDB();
  db.relationships = (db.relationships || []).filter(r => r.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});


module.exports = router;





