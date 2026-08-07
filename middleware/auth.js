const crypto = require('crypto');
const { readDB } = require('../db');


function hashPassword(pw) { return crypto.createHash('sha256').update(pw).digest('hex'); }
function makeToken(worldId, hash) { return crypto.createHash('sha256').update(worldId + ':' + hash + ':worldbearer').digest('hex'); }


function worldWriteAuth(req, res, next) {
  const db = readDB();
  let worldId = req.params.worldId || req.body.worldId;
  if (!worldId && req.params.id) {
    const article = db.articles.find(a => a.id === req.params.id);
    const event = (db.events || []).find(e => e.id === req.params.id);
    const deity = (db.pantheon || []).find(d => d.id === req.params.id);
    worldId = (article || event || deity || {}).worldId;
  }
  if (!worldId) return next();
  const world = db.worlds.find(w => w.id === worldId);
  if (!world || !world.passwordHash) return next();
  const token = req.headers['x-world-token'];
  if (token === makeToken(world.id, world.passwordHash)) return next();
  res.status(401).json({ error: 'Unauthorized' });
}


module.exports = { hashPassword, makeToken, worldWriteAuth };





