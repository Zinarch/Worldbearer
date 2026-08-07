import { S, resetWorldState } from './state.js';
import { checkWorldAuth } from './auth.js';
import { escapeHtml } from './utils.js';


export function showView(viewId) {
  document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
  const view = document.getElementById('view-' + viewId);
  view.classList.remove('hidden');
  view.classList.add('loading');
  const tabMap = { world: 'articles', article: 'articles', timeline: 'timeline', pantheon: 'pantheon', recent: 'recent', generators: 'generators', map: 'map', diplomacy: 'diplomacy', graph: 'graph' };
  const tab = tabMap[viewId];
  if (tab) {
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    const el = document.querySelector(`.nav-tab[data-tab="${tab}"]`);
    if (el) el.classList.add('active');
  }
}


/**
 * Helper to show a sub-view with the common pattern:
 * show view + set loading → push history → run load function → clear loading.
 * Handles errors by displaying them in a target container and always clears loading.
 *
 * @param {string} viewId - The view element suffix (e.g., 'timeline', 'map')
 * @param {string} pathSuffix - URL path suffix (e.g., 'timeline', 'map')
 * @param {Function} loadFn - Async function to load the view's data
 * @param {object} opts - Options
 * @param {boolean} opts.skipPush - Skip pushing history state
 * @param {string} [opts.errorContainer] - DOM id to display errors in (defaults to first child container)
 */
export async function showSubView(viewId, pathSuffix, loadFn, opts = {}) {
  showView(viewId);
  if (!opts.skipPush) {
    history.pushState({ target: pathSuffix, id: S.currentWorldId }, '', `/world/${S.currentWorldId}/${pathSuffix}`);
  }
  const view = document.getElementById('view-' + viewId);
  try {
    await loadFn();
  } catch (err) {
    const container = opts.errorContainer
      ? document.getElementById(opts.errorContainer)
      : view.querySelector('.view-content, [id]');
    if (container) {
      container.innerHTML = `<p style="color:#e74c3c;padding:1rem;">Failed to load: ${escapeHtml(err.message)}</p>`;
    }
  } finally {
    view.classList.remove('loading');
  }
}


export async function navigate(target, id, skipPush) {
  if (target === 'home') {
    S.currentWorldId = null;
    S.currentArticleId = null;
    showView('home');
    window.loadWorlds();
    if (!skipPush) history.pushState({ target }, '', '/');
  } else if (target === 'world') {
    const authed = await checkWorldAuth(id);
    if (!authed) return;
    if (S.currentWorldId !== id) resetWorldState();
    S.currentWorldId = id;
    S.currentArticleId = null;
    showView('world');
    window.loadWorld(id);
    if (!skipPush) history.pushState({ target, id }, '', `/world/${id}`);
  } else if (target === 'article') {
    S.currentArticleId = id;
    showView('article');
    window.loadArticle(id);
    if (!skipPush) history.pushState({ target, id }, '', `/article/${id}`);
  }
}


// Tab handler registry — populated by main.js to avoid circular dependencies
const tabHandlers = {};
export function registerTabHandler(tab, handler) { tabHandlers[tab] = handler; }


export function navTab(tab) {
  if (tab === 'articles') navigate('world', S.currentWorldId);
  else if (tabHandlers[tab]) tabHandlers[tab]();
}


export function switchWorld(id) {
  if (id) navigate('world', id);
}


export async function loadWorldDropdown() {
  const worlds = await fetch('/api/worlds').then(r => r.json());
  const dd = document.getElementById('world-dropdown');
  dd.innerHTML = '<option value="">Select World...</option>' +
    worlds.map(w => `<option value="${w.id}"${w.id === S.currentWorldId ? ' selected' : ''}>${escapeHtml(w.name)}</option>`).join('');
}



