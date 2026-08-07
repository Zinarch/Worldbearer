const { Router } = require('express');
const crypto = require('crypto');
const { readDB, writeDB } = require('../db');
const { worldWriteAuth } = require('../middleware/auth');


const router = Router();


router.get('/worlds/:worldId/diplomacy', (req, res) => {
  res.json((readDB().diplomacy || []).filter(d => d.worldId === req.params.worldId));
});


router.post('/worlds/:worldId/diplomacy', worldWriteAuth, (req, res) => {
  const { from, to, relation } = req.body;
  if (!from || typeof from !== 'string') return res.status(400).json({ error: 'from is required' });
  if (!to || typeof to !== 'string') return res.status(400).json({ error: 'to is required' });
  if (!relation || typeof relation !== 'string' || !relation.trim()) return res.status(400).json({ error: 'relation is required' });
  const db = readDB();
  if (!db.diplomacy) db.diplomacy = [];
  const existing = db.diplomacy.find(d => d.worldId === req.params.worldId && d.from === from && d.to === to);
  if (existing) {
    existing.relation = relation.trim();
  } else {
    db.diplomacy.push({ id: crypto.randomUUID(), worldId: req.params.worldId, from, to, relation: relation.trim() });
  }
  writeDB(db);
  res.json({ success: true });
});


router.delete('/worlds/:worldId/diplomacy/:id', worldWriteAuth, (req, res) => {
  const db = readDB();
  db.diplomacy = (db.diplomacy || []).filter(d => d.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});


module.exports = router;





