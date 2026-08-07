const { Router } = require('express');
const crypto = require('crypto');
const sanitizeHtml = require('sanitize-html');
const { readDB, writeDB } = require('../db');
const { worldWriteAuth } = require('../middleware/auth');


const router = Router();


const sanitizeOpts = {
  allowedTags: ['p', 'br', 'strong', 'em', 'b', 'i', 'h2', 'h3', 'ul', 'ol', 'li', 'a', 'img', 'blockquote', 'pre', 'code', 'hr', 'span', 'div', 'details', 'summary'],
  allowedAttributes: { a: ['href', 'target', 'class', 'data-article-id'], img: ['src', 'alt'], span: ['style', 'title', 'class', 'data-wiki-link'], div: ['class', 'data-type'] },
  allowedSchemes: ['http', 'https', '/']
};
function sanitize(html) { return html ? sanitizeHtml(html, sanitizeOpts) : ''; }


function wordCount(html) { return (html || '').replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length; }


router.get('/worlds/:worldId/articles', (req, res) => {
  const all = readDB().articles.filter(a => a.worldId === req.params.worldId);
  const limit = parseInt(req.query.limit) || 0;
  const offset = parseInt(req.query.offset) || 0;
  if (limit > 0) {
    res.json({ articles: all.slice(offset, offset + limit), total: all.length });
  } else {
    // No pagination — return flat array for backward compatibility
    res.json(all);
  }
});


router.get('/articles/:id', (req, res) => {
  const article = readDB().articles.find(a => a.id === req.params.id);
  if (!article) return res.status(404).json({ error: 'Not found' });
  res.json(article);
});


router.get('/articles/:id/backlinks', (req, res) => {
  const db = readDB();
  const article = db.articles.find(a => a.id === req.params.id);
  if (!article) return res.status(404).json({ error: 'Not found' });
  // Find all articles in the same world whose content links to this article
  // Links can reference by article id (data-article-id) or by title (data-wiki-link + title text)
  const titleLower = article.title.toLowerCase();
  const backlinks = db.articles.filter(a => {
    if (a.worldId !== article.worldId || a.id === article.id || !a.contentHtml) return false;
    // Check for explicit ID-based link
    if (a.contentHtml.includes(`data-article-id="${article.id}"`)) return true;
    // Check for title-based wiki-link (the span contains the title text)
    const htmlLower = a.contentHtml.toLowerCase();
    if (htmlLower.includes('data-wiki-link') && htmlLower.includes(`>${titleLower}<`)) return true;
    return false;
  }).map(a => ({ id: a.id, title: a.title, category: a.category }));
  res.json(backlinks);
});


router.post('/articles', worldWriteAuth, (req, res) => {
  const { worldId, title } = req.body;
  if (!worldId || typeof worldId !== 'string') return res.status(400).json({ error: 'worldId is required' });
  if (!title || typeof title !== 'string' || !title.trim()) return res.status(400).json({ error: 'title is required' });
  const db = readDB();
  if (!db.worlds.find(w => w.id === worldId)) return res.status(400).json({ error: 'World not found' });
  const contentHtml = sanitize(req.body.contentHtml);
  const article = {
    id: crypto.randomUUID(),
    worldId,
    title: title.trim(),
    category: req.body.category || 'General',
    contentHtml,
    sidebar: req.body.sidebar || {},
    image: req.body.image || '',
    tags: req.body.tags || [],
    wordCount: wordCount(contentHtml),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  db.articles.push(article);
  writeDB(db);
  res.status(201).json(article);
});


router.put('/articles/:id', worldWriteAuth, (req, res) => {
  const db = readDB();
  const idx = db.articles.findIndex(a => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const old = db.articles[idx];
  if (!old.versions) old.versions = [];
  old.versions.unshift({ timestamp: old.updatedAt || old.createdAt, contentHtml: old.contentHtml, sidebar: old.sidebar });
  if (old.versions.length > 20) old.versions.length = 20;
  const contentHtml = sanitize(req.body.contentHtml || old.contentHtml);
  // Build safe update — strip fields that must not come from the client
  const safeBody = Object.assign({}, req.body);
  delete safeBody.id;
  delete safeBody.versions;
  delete safeBody.contentHtml;
  db.articles[idx] = { ...old, ...safeBody, id: req.params.id, contentHtml, wordCount: wordCount(contentHtml), updatedAt: new Date().toISOString() };
  writeDB(db);
  res.json(db.articles[idx]);
});


router.get('/articles/:id/versions', (req, res) => {
  const article = readDB().articles.find(a => a.id === req.params.id);
  if (!article) return res.status(404).json({ error: 'Not found' });
  res.json((article.versions || []).map((v, i) => ({ index: i, timestamp: v.timestamp })));
});


router.get('/articles/:id/versions/:idx', (req, res) => {
  const article = readDB().articles.find(a => a.id === req.params.id);
  if (!article) return res.status(404).json({ error: 'Not found' });
  const version = (article.versions || [])[parseInt(req.params.idx)];
  if (!version) return res.status(404).json({ error: 'Version not found' });
  res.json(version);
});


router.post('/articles/:id/restore/:idx', worldWriteAuth, (req, res) => {
  const db = readDB();
  const idx = db.articles.findIndex(a => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const version = (db.articles[idx].versions || [])[parseInt(req.params.idx)];
  if (!version) return res.status(404).json({ error: 'Version not found' });
  const old = db.articles[idx];
  if (!old.versions) old.versions = [];
  old.versions.unshift({ timestamp: old.updatedAt || old.createdAt, contentHtml: old.contentHtml, sidebar: old.sidebar });
  if (old.versions.length > 20) old.versions.length = 20;
  db.articles[idx].contentHtml = version.contentHtml;
  db.articles[idx].sidebar = version.sidebar;
  db.articles[idx].updatedAt = new Date().toISOString();
  db.articles[idx].wordCount = wordCount(version.contentHtml);
  writeDB(db);
  res.json(db.articles[idx]);
});


router.delete('/articles/:id', worldWriteAuth, (req, res) => {
  const db = readDB();
  db.articles = db.articles.filter(a => a.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});


router.get('/worlds/:worldId/search', (req, res) => {
  const q = (req.query.q || '').toLowerCase();
  if (!q) return res.json([]);
  const articles = readDB().articles.filter(a => a.worldId === req.params.worldId);
  res.json(articles.filter(a =>
    a.title.toLowerCase().includes(q) ||
    (a.contentHtml || '').replace(/<[^>]*>/g, '').toLowerCase().includes(q) ||
    (a.category || '').toLowerCase().includes(q) ||
    (a.tags || []).some(t => t.toLowerCase().includes(q)) ||
    Object.values(a.sidebar || {}).some(v => String(v).toLowerCase().includes(q))
  ));
});


router.get('/worlds/:worldId/tags', (req, res) => {
  const articles = readDB().articles.filter(a => a.worldId === req.params.worldId);
  res.json([...new Set(articles.flatMap(a => a.tags || []))].sort());
});


router.get('/worlds/:worldId/recent', (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  res.json(readDB().articles
    .filter(a => a.worldId === req.params.worldId)
    .sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || ''))
    .slice(0, limit));
});


module.exports = router;





