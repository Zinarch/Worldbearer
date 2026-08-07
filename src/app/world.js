import { S, playerMode } from './state.js';
import { authFetch, setWorldToken } from './auth.js';
import { navigate, loadWorldDropdown } from './router.js';
import { timeAgo } from './recent.js';
import { loadTags } from './search.js';
import { escapeHtml } from './utils.js';


export function renderSidebar_nav() {
  const container = document.getElementById('sidebar-articles');
  const container2 = document.getElementById('sidebar-articles-detail');
  if (!S.allArticles.length) {
    const empty = '<p class="sidebar-empty">No articles yet</p>';
    if (container) container.innerHTML = empty;
    if (container2) container2.innerHTML = empty;
    return;
  }
  const grouped = {};
  S.allArticles.forEach(a => { (grouped[a.category || 'General'] ??= []).push(a); });
  const html = Object.keys(grouped).sort().map(cat =>
    `<div class="sidebar-cat"><div class="sidebar-cat-title">${escapeHtml(cat)}</div>` +
    grouped[cat].map(a =>
      `<div class="sidebar-item${a.id === S.currentArticleId ? ' active' : ''}" data-action="navigate" data-target="article" data-id="${a.id}">${escapeHtml(a.title)}</div>`
    ).join('') + '</div>'
  ).join('');
  if (container) container.innerHTML = html;
  if (container2) container2.innerHTML = html;
  const active = document.querySelector('.nav-sidebar .sidebar-item.active');
  if (active) active.scrollIntoView({ block: 'nearest' });
}


export async function loadWorlds() {
  const worlds = await fetch('/api/worlds').then(r => r.json());
  const list = document.getElementById('world-list');
  list.innerHTML = worlds.length ? worlds.map(w =>
    `<div class="world-card" data-action="navigate" data-target="world" data-id="${w.id}"><strong>${escapeHtml(w.name)}</strong>${w.description ? `<br><small>${escapeHtml(w.description)}</small>` : ''}</div>`
  ).join('') : '<p><em>No worlds yet. Create one below!</em></p>';
  loadWorldDropdown();
  document.getElementById('view-home').classList.remove('loading');
}


export async function createWorld() {
  const input = document.getElementById('new-world-name');
  const name = input.value.trim();
  if (!name) return;
  await fetch('/api/worlds', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
  input.value = '';
  loadWorlds();
}


export async function deleteCurrentWorld() {
  if (!confirm('Delete this world and all its articles?')) return;
  await fetch('/api/worlds/' + S.currentWorldId, { method: 'DELETE' });
  navigate('home');
}


export async function setWorldPassword() {
  const pw = document.getElementById('world-password').value;
  if (!pw) return;
  await fetch('/api/worlds/' + S.currentWorldId, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
  setWorldToken(S.currentWorldId, '');
  const res = await fetch(`/api/worlds/${S.currentWorldId}/auth`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
  const { token } = await res.json();
  setWorldToken(S.currentWorldId, token);
  document.getElementById('world-password').value = '';
  closePasswordModal();
  alert('Password set!');
}


export async function removeWorldPassword() {
  if (!confirm('Remove password protection from this world?')) return;
  await fetch('/api/worlds/' + S.currentWorldId, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: '' }) });
  sessionStorage.removeItem('wt_' + S.currentWorldId);
  closePasswordModal();
  alert('Password removed.');
}


export function showPasswordModal() {
  document.getElementById('world-password').value = '';
  document.getElementById('password-settings-overlay').classList.remove('hidden');
}


export function closePasswordModal() {
  document.getElementById('password-settings-overlay').classList.add('hidden');
}


const PAGE_SIZE = 50;
let currentPage = 0;
let currentFilteredArticles = [];


export async function loadWorld(id) {
  const worlds = await fetch('/api/worlds').then(r => r.json());
  const world = worlds.find(w => w.id === id);
  if (!world) return navigate('home');


  document.getElementById('world-title').textContent = world.name;
  document.getElementById('world-desc').textContent = world.description || '';


  const worldImg = document.getElementById('world-image');
  if (world.image) { worldImg.src = world.image; worldImg.classList.remove('hidden'); }
  else { worldImg.classList.add('hidden'); }


  loadWorldDropdown();


  const stats = await authFetch('/api/worlds/' + id + '/stats').then(r => r.json());
  document.getElementById('world-stats').innerHTML =
    `📊 <strong>${stats.totalArticles}</strong> articles │ <strong>${stats.totalWords.toLocaleString()}</strong> words` +
    (stats.lastEdited ? ` │ Last edited ${timeAgo(stats.lastEdited)}` : '');


  const playerLinkEl = document.getElementById('player-link');
  if (!playerMode) {
    const playerUrl = `${window.location.origin}/player/${id}`;
    playerLinkEl.innerHTML = `🔗 Player link: <code class="player-link-url">${playerUrl}</code> <button data-action="copyPlayerLink" data-url="${playerUrl}" class="copy-btn">Copy</button>`;
  } else { playerLinkEl.innerHTML = ''; }


  let articles = await authFetch('/api/worlds/' + id + '/articles').then(r => r.json());
  if (playerMode) articles = articles.filter(a => !a.gmOnly);
  S.allArticles = articles;


  await loadTags();
  renderSidebar_nav();


  currentPage = 0;
  renderArticleList();
  document.getElementById('view-world').classList.remove('loading');
}


function renderArticleList() {
  currentFilteredArticles = S.activeTag
    ? S.allArticles.filter(a => (a.tags || []).includes(S.activeTag))
    : S.allArticles;


  const list = document.getElementById('article-list');
  if (!currentFilteredArticles.length) {
    list.innerHTML = S.activeTag ? '<p><em>No articles with this tag.</em></p>' : '<p><em>No articles yet. Create one!</em></p>';
    return;
  }


  const visibleCount = (currentPage + 1) * PAGE_SIZE;
  const articlesToRender = currentFilteredArticles.slice(0, visibleCount);


  const groups = {};
  const factionCharacters = {};
  const nationChildren = {};
  const continentNations = {};


  articlesToRender.forEach(a => {
    if (a.category === 'Character' && a.factionId) { (factionCharacters[a.factionId] ??= []).push(a); }
    else if ((a.category === 'City' || a.category === 'Faction') && a.nationId) { (nationChildren[a.nationId] ??= []).push(a); }
    else if (a.category === 'Nation' && a.continentId) { (continentNations[a.continentId] ??= []).push(a); }
    else { (groups[a.category || 'General'] ??= []).push(a); }
  });


  function renderSubs(parentId, map, label) {
    if (!map[parentId]) return '';
    return `<details class="sub-group"><summary>${escapeHtml(label)} <span class="cat-count">(${map[parentId].length})</span></summary>
      ${map[parentId].map(c => {
        let nested = '';
        if (c.category === 'Faction' && factionCharacters[c.id]) nested = renderSubs(c.id, factionCharacters, 'Members');
        if (c.category === 'Nation') nested = renderSubs(c.id, nationChildren, 'Cities & Factions');
        return `<div class="article-card sub-card" data-action="navigate" data-target="article" data-id="${c.id}"><strong>${escapeHtml(c.title)}</strong> <span class="card-category">${escapeHtml(c.category)}</span></div>${nested}`;
      }).join('')}</details>`;
  }


  let html = Object.keys(groups).sort().map(cat => {
    let inner = groups[cat].map(a => {
      let sub = '';
      if (cat === 'Continent') sub = renderSubs(a.id, continentNations, 'Nations');
      else if (cat === 'Nation') sub = renderSubs(a.id, nationChildren, 'Cities & Factions');
      else if (cat === 'Faction') sub = renderSubs(a.id, factionCharacters, 'Members');
      return `<div class="article-card" data-action="navigate" data-target="article" data-id="${a.id}"><strong>${escapeHtml(a.title)}</strong>${a.wordCount ? `<span class="word-count">${a.wordCount}w</span>` : ''}</div>${sub}`;
    }).join('');
    return `<details class="category-group" open><summary>${escapeHtml(cat)} <span class="cat-count">(${groups[cat].length})</span></summary>${inner}</details>`;
  }).join('');


  // Show "Load More" button if there are more articles to display
  if (visibleCount < currentFilteredArticles.length) {
    const remaining = currentFilteredArticles.length - visibleCount;
    html += `<div class="load-more-container"><button data-action="loadMoreArticles" class="load-more-btn">Load More (${remaining} remaining)</button></div>`;
  }


  list.innerHTML = html;
}


export function loadMoreArticles() {
  currentPage++;
  renderArticleList();
}



