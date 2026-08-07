const { Router } = require('express');
const crypto = require('crypto');
const { readDB, writeDB } = require('../db');
const { worldWriteAuth } = require('../middleware/auth');


const router = Router();


router.get('/worlds/:worldId/events', (req, res) => {
  const db = readDB();
  res.json((db.events || []).filter(e => e.worldId === req.params.worldId).sort((a, b) => a.year - b.year));
});


router.post('/events', worldWriteAuth, (req, res) => {
  const { worldId, year, title, description, articleId } = req.body;
  if (!worldId || typeof worldId !== 'string') return res.status(400).json({ error: 'worldId is required' });
  if (year === undefined || year === null || isNaN(Number(year))) return res.status(400).json({ error: 'year must be a number' });
  if (!title || typeof title !== 'string' || !title.trim()) return res.status(400).json({ error: 'title is required' });
  const db = readDB();
  if (!db.events) db.events = [];
  const event = { id: crypto.randomUUID(), worldId, year: Number(year), title: title.trim(), description: (description || '').trim(), articleId: articleId || '' };
  db.events.push(event);
  writeDB(db);
  res.status(201).json(event);
});


router.delete('/events/:id', worldWriteAuth, (req, res) => {
  const db = readDB();
  db.events = (db.events || []).filter(e => e.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});


module.exports = router;





