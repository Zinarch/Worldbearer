const { Router } = require('express');
const multer = require('multer');
const path = require('path');
const { readDB } = require('../db');
const { makeToken } = require('../middleware/auth');


const UPLOADS_DIR = path.join(__dirname, '..', 'public', 'uploads');
const fs = require('fs');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });


const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp/;
  cb(null, allowed.test(path.extname(file.originalname).toLowerCase()));
}});


const router = Router();


router.post('/upload', upload.single('image'), (req, res) => {
  const worldId = req.headers['x-world-id'];
  if (worldId) {
    const world = readDB().worlds.find(w => w.id === worldId);
    if (world && world.passwordHash) {
      const token = req.headers['x-world-token'];
      if (token !== makeToken(world.id, world.passwordHash)) return res.status(401).json({ error: 'Unauthorized' });
    }
  }
  if (!req.file) return res.status(400).json({ error: 'No valid image' });
  res.json({ url: '/uploads/' + req.file.filename });
});


module.exports = router;



