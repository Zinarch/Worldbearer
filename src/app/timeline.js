import { S } from './state.js';
import { authFetch } from './auth.js';
import { showSubView } from './router.js';
import { escapeHtml } from './utils.js';


export async function showTimeline(skipPush) {
  await showSubView('timeline', 'timeline', async () => {
    const select = document.getElementById('event-article');
    select.innerHTML = '<option value="">Link article (optional)</option>' +
      S.allArticles.map(a => `<option value="${a.id}">${escapeHtml(a.title)}</option>`).join('');
    await loadTimeline();
  }, { skipPush, errorContainer: 'timeline-container' });
}


async function loadTimeline() {
  const res = await authFetch('/api/worlds/' + S.currentWorldId + '/events');
  const events = await res.json();
  const container = document.getElementById('timeline-container');
  if (!events.length) { container.innerHTML = '<p><em>No events yet. Add one below!</em></p>'; return; }
  container.innerHTML = '<div class="timeline">' + events.map(e => {
    const linkedArticle = S.allArticles.find(a => a.id === e.articleId);
    return `<div class="timeline-event"><span class="timeline-year">${e.year}</span><div class="timeline-body"><strong>${escapeHtml(e.title)}</strong>${e.description ? `<p>${escapeHtml(e.description)}</p>` : ''}${linkedArticle ? `<a class="wiki-nav" data-article-id="${linkedArticle.id}">→ ${escapeHtml(linkedArticle.title)}</a>` : ''}</div><button class="danger" data-action="deleteEvent" data-id="${e.id}" title="Delete">✕</button></div>`;
  }).join('') + '</div>';
}


export async function addTimelineEvent() {
  const yearInput = document.getElementById('event-year');
  const titleInput = document.getElementById('event-title');
  const year = parseInt(yearInput.value);
  const title = titleInput.value.trim();


  yearInput.classList.remove('input-error');
  titleInput.classList.remove('input-error');


  let hasError = false;
  if (isNaN(year)) { yearInput.classList.add('input-error'); hasError = true; }
  if (!title) { titleInput.classList.add('input-error'); hasError = true; }
  if (hasError) return;
  try {
    await authFetch('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ worldId: S.currentWorldId, year, title, description: document.getElementById('event-desc').value.trim(), articleId: document.getElementById('event-article').value })
    });
    document.getElementById('event-year').value = '';
    document.getElementById('event-title').value = '';
    document.getElementById('event-desc').value = '';
    document.getElementById('event-article').value = '';
    yearInput.classList.remove('input-error');
    titleInput.classList.remove('input-error');
    await loadTimeline();
  } catch (err) {
    alert('Failed to add event: ' + err.message);
  }
}


export async function deleteEvent(id) {
  try {
    await authFetch('/api/events/' + id, { method: 'DELETE' });
    await loadTimeline();
  } catch (err) {
    alert('Failed to delete event: ' + err.message);
  }
}



