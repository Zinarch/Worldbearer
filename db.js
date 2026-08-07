const fs = require('fs');
const path = require('path');


const EMPTY_DB = { worlds: [], articles: [], events: [], pantheon: [], relationships: [], diplomacy: [], maps: [] };


// Lazy path resolution — reads env var at first use, not at module load time.
// This ensures tests can set WORLDBEARER_DATA_DIR before the paths are resolved.
let _dataDir = null;
let _dbFile = null;
let _dbBackup = null;
let _dbTmp = null;


function getDataDir() {
  if (!_dataDir) {
    _dataDir = process.env.WORLDBEARER_DATA_DIR || path.join(__dirname, 'data');
    _dbFile = path.join(_dataDir, 'db.json');
    _dbBackup = _dbFile + '.bak';
    _dbTmp = _dbFile + '.tmp';
    if (!fs.existsSync(_dataDir)) fs.mkdirSync(_dataDir, { recursive: true });
    if (!fs.existsSync(_dbFile)) fs.writeFileSync(_dbFile, JSON.stringify(EMPTY_DB, null, 2));
  }
  return _dataDir;
}
function getDbFile() { getDataDir(); return _dbFile; }
function getDbBackup() { getDataDir(); return _dbBackup; }
function getDbTmp() { getDataDir(); return _dbTmp; }


let dbCache = null;


// Simple async write lock to prevent concurrent read-modify-write races
let writeLock = Promise.resolve();


function acquireWriteLock() {
  let release;
  const prev = writeLock;
  writeLock = new Promise(resolve => { release = resolve; });
  return prev.then(() => release);
}


function readDB() {
  if (dbCache) return dbCache;
  const dbFile = getDbFile();
  try {
    const raw = fs.readFileSync(dbFile, 'utf-8');
    dbCache = JSON.parse(raw);
  } catch (err) {
    console.error(`[db] Failed to read ${dbFile}:`, err.message);
    const dbBackup = getDbBackup();
    if (fs.existsSync(dbBackup)) {
      try {
        console.warn('[db] Attempting recovery from backup...');
        const backupRaw = fs.readFileSync(dbBackup, 'utf-8');
        dbCache = JSON.parse(backupRaw);
        fs.writeFileSync(dbFile, backupRaw);
        console.warn('[db] Recovery successful from backup.');
      } catch (backupErr) {
        console.error('[db] Backup also corrupted. Resetting to empty DB.');
        dbCache = JSON.parse(JSON.stringify(EMPTY_DB));
        fs.writeFileSync(dbFile, JSON.stringify(dbCache, null, 2));
      }
    } else {
      console.error('[db] No backup available. Resetting to empty DB.');
      dbCache = JSON.parse(JSON.stringify(EMPTY_DB));
      fs.writeFileSync(dbFile, JSON.stringify(dbCache, null, 2));
    }
  }
  return dbCache;
}


function writeDB(data) {
  const dbFile = getDbFile();
  const dbBackup = getDbBackup();
  const dbTmp = getDbTmp();
  try {
    const json = JSON.stringify(data, null, 2);
    fs.writeFileSync(dbTmp, json);
    if (fs.existsSync(dbFile)) {
      fs.copyFileSync(dbFile, dbBackup);
    }
    fs.renameSync(dbTmp, dbFile);
    dbCache = data;
  } catch (err) {
    console.error('[db] Failed to write database:', err.message);
    try { if (fs.existsSync(dbTmp)) fs.unlinkSync(dbTmp); } catch (_) { /* ignore */ }
    throw new Error('Database write failed');
  }
}


function resetDB() {
  // Reset the lock chain to prevent stale queued operations
  writeLock = Promise.resolve();
  dbCache = null;
  // Re-resolve paths from env (allows tests to change WORLDBEARER_DATA_DIR between resets)
  _dataDir = null;
  writeDB({ worlds: [], articles: [], events: [], pantheon: [], relationships: [], diplomacy: [], maps: [] });
}


module.exports = { readDB, writeDB, resetDB, acquireWriteLock };





