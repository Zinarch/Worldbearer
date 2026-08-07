import { S } from './state.js';
import { authFetch } from './auth.js';
import { showSubView } from './router.js';
import { escapeHtml } from './utils.js';


export function timeAgo(dateStr) {
  if (!dateStr) return 'unknown';
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return Math.floor(seconds / 60) + 'm ago';
  if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ago';
  if (seconds < 604800) return Math.floor(seconds / 86400) + 'd ago';
  return new Date(dateStr).toLocaleDateString();
}


export async function showRecent(skipPush) {
  await showSubView('recent', 'recent', async () => {
    const res = await authFetch(`/api/worlds/${S.currentWorldId}/recent?limit=20`);
    const articles = await res.json();
    const list = document.getElementById('recent-list');
    if (!articles.length) {
      list.innerHTML = '<p><em>No changes yet.</em></p>';
      return;
    }
    list.innerHTML = articles.map(a =>
      `<div class="recent-item" data-action="navigate" data-target="article" data-id="${a.id}"><strong>${escapeHtml(a.title)}</strong> <span class="card-category">${escapeHtml(a.category)}</span><span class="recent-time">${timeAgo(a.updatedAt || a.createdAt)}</span></div>`
    ).join('');
  }, { skipPush, errorContainer: 'recent-list' });
}



