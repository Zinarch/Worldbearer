const { Router } = require('express');
const crypto = require('crypto');
const { readDB, writeDB } = require('../db');
const { worldWriteAuth } = require('../middleware/auth');


const router = Router();


router.get('/worlds/:worldId/maps', (req, res) => {
  res.json((readDB().maps || []).filter(m => m.worldId === req.params.worldId));
});


router.post('/worlds/:worldId/maps', worldWriteAuth, (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'name is required' });
  const db = readDB();
  if (!db.maps) db.maps = [];
  const map = { id: crypto.randomUUID(), worldId: req.params.worldId, name, imageUrl: req.body.imageUrl || '', pins: [] };
  db.maps.push(map);
  writeDB(db);
  res.status(201).json(map);
});


router.put('/maps/:id', worldWriteAuth, (req, res) => {
  const db = readDB();
  if (!db.maps) db.maps = [];
  const idx = db.maps.findIndex(m => m.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  db.maps[idx] = { ...db.maps[idx], ...req.body, id: req.params.id };
  writeDB(db);
  res.json(db.maps[idx]);
});


router.delete('/maps/:id', worldWriteAuth, (req, res) => {
  const db = readDB();
  if (!db.maps) db.maps = [];
  db.maps = db.maps.filter(m => m.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});


router.post('/maps/:id/pins', worldWriteAuth, (req, res) => {
  const { x, y } = req.body;
  if (x === undefined || x === null || isNaN(Number(x))) return res.status(400).json({ error: 'x coordinate must be a number' });
  if (y === undefined || y === null || isNaN(Number(y))) return res.status(400).json({ error: 'y coordinate must be a number' });
  const db = readDB();
  const map = (db.maps || []).find(m => m.id === req.params.id);
  if (!map) return res.status(404).json({ error: 'Not found' });
  const pin = { id: crypto.randomUUID(), x: Number(x), y: Number(y), articleId: req.body.articleId || '', label: (req.body.label || '').trim() };
  map.pins.push(pin);
  writeDB(db);
  res.status(201).json(pin);
});


router.delete('/maps/:mapId/pins/:pinId', worldWriteAuth, (req, res) => {
  const db = readDB();
  const map = (db.maps || []).find(m => m.id === req.params.mapId);
  if (!map) return res.status(404).json({ error: 'Not found' });
  map.pins = map.pins.filter(p => p.id !== req.params.pinId);
  writeDB(db);
  res.json({ success: true });
});


module.exports = router;





