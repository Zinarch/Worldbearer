const express = require('express');
const path = require('path');
const { resetDB, acquireWriteLock } = require('./db');


const app = express();
const PORT = 3007;


app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));


// Write lock middleware — serializes all state-mutating requests
// to prevent read-modify-write race conditions on the JSON DB
function withWriteLock(req, res, next) {
  acquireWriteLock().then(release => {
    let released = false;
    const doRelease = () => { if (!released) { released = true; release(); } };
    res.on('finish', doRelease);
    res.on('close', doRelease);
    next();
  });
}
app.use('/api', (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
  withWriteLock(req, res, next);
});


// Routes
app.use('/api', require('./routes/worlds'));
app.use('/api', require('./routes/articles'));
app.use('/api', require('./routes/events'));
app.use('/api', require('./routes/pantheon'));
app.use('/api', require('./routes/relationships'));
app.use('/api', require('./routes/diplomacy'));
app.use('/api', require('./routes/maps'));
app.use('/api', require('./routes/upload'));


// Multer error handling
app.use((err, req, res, _next) => {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File too large (max 5MB)' });
  if (err.message) return res.status(400).json({ error: err.message });
  res.status(500).json({ error: 'Internal server error' });
});


// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


if (require.main === module) {
  app.listen(PORT, () => console.log(`WorldBearer running at http://localhost:${PORT}`));
}


module.exports = app;
module.exports.resetDB = resetDB;





