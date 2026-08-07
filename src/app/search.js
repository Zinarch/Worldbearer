import { S } from './state.js';
import { authFetch } from './auth.js';
import { escapeHtml } from './utils.js';


let searchTimeout = null;


export function handleSearch(query) {
  clearTimeout(searchTimeout);
  const results = document.getElementById('search-results');
  if (!query.trim()) { results.classList.add('hidden'); results.innerHTML = ''; return; }
  searchTimeout = setTimeout(async () => {
    const articles = await authFetch(`/api/worlds/${S.currentWorldId}/search?q=${encodeURIComponent(query)}`).then(r => r.json());
    if (!articles.length) { results.innerHTML = '<p class="search-empty">No results found</p>'; }
    else {
      results.innerHTML = articles.map(a =>
        `<div class="search-result" data-action="navigate" data-target="article" data-id="${a.id}"><strong>${escapeHtml(a.title)}</strong> <span class="card-category">${escapeHtml(a.category)}</span></div>`
      ).join('');
    }
    results.classList.remove('hidden');
  }, 300);
}


export function filterByTag(tag) {
  S.activeTag = (S.activeTag === tag) ? null : tag;
  window.loadWorld(S.currentWorldId);
}


export async function loadTags() {
  const tags = await authFetch(`/api/worlds/${S.currentWorldId}/tags`).then(r => r.json());
  const container = document.getElementById('tag-filter');
  if (!tags.length) { container.innerHTML = ''; return; }
  container.innerHTML = tags.map(t =>
    `<span class="tag${S.activeTag === t ? ' tag-active' : ''}" data-action="filterByTag" data-tag="${escapeHtml(t)}">${escapeHtml(t)}</span>`
  ).join('');
}



