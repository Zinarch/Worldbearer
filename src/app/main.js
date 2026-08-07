import { S, playerMode, playerWorldId } from './state.js';
import { submitPassword } from './auth.js';
import { navigate, navTab, switchWorld, registerTabHandler } from './router.js';
import { loadWorlds, createWorld, deleteCurrentWorld, setWorldPassword, removeWorldPassword, showPasswordModal, closePasswordModal, loadWorld, loadMoreArticles } from './world.js';
import { showEditor, editArticle, saveArticle, cancelEdit, deleteArticle, applyTemplate, updateFactionField } from './editor-view.js';
import { showTimeline, addTimelineEvent, deleteEvent } from './timeline.js';
import { showPantheon, loadPantheon, addDeity, editDeity, saveDeity, deleteDeity } from './pantheon.js';
import { showRecent } from './recent.js';
import { handleSearch, filterByTag } from './search.js';
import { initEventListeners } from './events.js';
import { loadArticle } from './article.js';
import { showHistory, viewVersion, restoreVersion, closeHistory, diffVersion } from './history.js';
import { GENERATORS } from './generators.js';
import { exportWorld, importWorld, exportPDF } from './export-import.js';
import { showMap, togglePinMode, confirmPin, cancelPin, switchMap, createMap, uploadMapImage, handleMapImageUpload, deleteCurrentMap } from './map.js';
import { showDiplomacy, addDiplomacy, removeDiplomacy } from './diplomacy.js';
import { showGraph, filterGraph, addRelationship } from './graph.js';


// Generator state
let lastGeneratorResult = null;


// Keep minimal window globals needed by router.js navigate()
window.loadWorlds = loadWorlds;
window.loadWorld = loadWorld;
window.loadArticle = loadArticle;
// Needed by events.js for editor state
window.WorldBearerEditor = window.WorldBearerEditor || {};
window.markEditorDirty = () => { S.editorDirty = true; };


// Register tab handlers to break circular dependency with router.js
registerTabHandler('timeline', showTimeline);
registerTabHandler('pantheon', showPantheon);
registerTabHandler('recent', showRecent);
registerTabHandler('generators', showGenerators);
registerTabHandler('map', showMap);
registerTabHandler('diplomacy', showDiplomacy);
registerTabHandler('graph', showGraph);


function showGenerators() {
  document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
  const view = document.getElementById('view-generators');
  view.classList.remove('hidden');
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  const el = document.querySelector('.nav-tab[data-tab="generators"]');
  if (el) el.classList.add('active');
}


function toggleSidebar() {
  document.body.classList.toggle('sidebar-collapsed');
  document.querySelectorAll('.sidebar-collapse-btn').forEach(btn => {
    btn.textContent = document.body.classList.contains('sidebar-collapsed') ? '▶' : '◀';
  });
}


function toggleGmMode(enabled) {
  S.gmMode = enabled;
  document.body.classList.toggle('gm-mode-active', enabled);
}


function runGenerator() {
  const type = document.getElementById('generator-type').value;
  const gen = GENERATORS[type];
  if (!gen) return;
  lastGeneratorResult = gen();
  document.getElementById('generator-result').innerHTML = `<pre>${lastGeneratorResult.text}</pre>`;
  document.getElementById('generator-actions').classList.remove('hidden');
}


function copyGeneratorResult() {
  if (lastGeneratorResult) navigator.clipboard.writeText(lastGeneratorResult.text);
}


function createFromGenerator() {
  if (!lastGeneratorResult || !S.currentWorldId) return;
  showEditor();
  if (lastGeneratorResult.name) document.getElementById('edit-title').value = lastGeneratorResult.name;
}


// ─── Event Delegation ────────────────────────────────────────────────────────
// Central action dispatcher — maps data-action attributes to handler functions.
const ACTION_MAP = {
  navigate,
  navTab,
  switchWorld,
  loadWorlds,
  loadWorld,
  loadMoreArticles,
  createWorld,
  deleteCurrentWorld,
  loadArticle,
  setWorldPassword,
  removeWorldPassword,
  showPasswordModal,
  closePasswordModal,
  submitPassword,
  showEditor,
  editArticle,
  saveArticle,
  cancelEdit,
  deleteArticle,
  applyTemplate,
  updateFactionField,
  showTimeline,
  addTimelineEvent,
  deleteEvent,
  showPantheon,
  loadPantheon,
  addDeity,
  editDeity,
  saveDeity,
  deleteDeity,
  showRecent,
  handleSearch,
  filterByTag,
  showHistory,
  viewVersion,
  restoreVersion,
  closeHistory,
  diffVersion,
  exportWorld,
  importWorld,
  exportPDF,
  showMap,
  togglePinMode,
  confirmPin,
  cancelPin,
  switchMap,
  createMap,
  uploadMapImage,
  handleMapImageUpload,
  deleteCurrentMap,
  showDiplomacy,
  addDiplomacy,
  removeDiplomacy,
  showGraph,
  filterGraph,
  addRelationship,
  showGenerators,
  toggleSidebar,
  toggleGmMode,
  runGenerator,
  copyGeneratorResult,
  createFromGenerator,
  triggerImport() { document.getElementById('import-file').click(); },
  copyPlayerLink(el) {
    navigator.clipboard.writeText(el.dataset.url);
    el.textContent = 'Copied!';
    setTimeout(() => { el.textContent = 'Copy'; }, 1500);
  },
};


// Click delegation
document.addEventListener('click', (e) => {
  // Wiki-link navigation
  const link = e.target.closest('.wiki-nav');
  if (link) { navigate('article', link.dataset.articleId); return; }


  // ToC smooth scrolling
  const tocLink = e.target.closest('.toc a');
  if (tocLink) {
    e.preventDefault();
    const target = document.getElementById(tocLink.getAttribute('href').slice(1));
    if (target) target.scrollIntoView({ behavior: 'smooth' });
    return;
  }


  // Dismiss search results
  if (!e.target.closest('.nav-search')) {
    document.getElementById('search-results').classList.add('hidden');
  }


  // Data-action delegation
  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;


  const action = actionEl.dataset.action;
  const handler = ACTION_MAP[action];
  if (!handler) return;


  // Determine arguments from data attributes
  if (action === 'navigate') {
    navigate(actionEl.dataset.target, actionEl.dataset.id);
  } else if (action === 'navTab') {
    navTab(actionEl.dataset.tab);
  } else if (action === 'filterByTag') {
    filterByTag(actionEl.dataset.tag);
  } else if (action === 'removeDiplomacy') {
    removeDiplomacy(actionEl.dataset.id);
  } else if (action === 'deleteEvent') {
    deleteEvent(actionEl.dataset.id);
  } else if (action === 'editDeity') {
    editDeity(actionEl.dataset.id);
  } else if (action === 'saveDeity') {
    saveDeity(actionEl.dataset.id);
  } else if (action === 'deleteDeity') {
    deleteDeity(actionEl.dataset.id);
  } else if (action === 'viewVersion') {
    viewVersion(parseInt(actionEl.dataset.idx));
  } else if (action === 'restoreVersion') {
    restoreVersion(parseInt(actionEl.dataset.idx));
  } else if (action === 'diffVersion') {
    diffVersion(parseInt(actionEl.dataset.idx));
  } else if (action === 'copyPlayerLink') {
    ACTION_MAP.copyPlayerLink(actionEl);
  } else {
    handler();
  }
});


// Change delegation (for selects and checkboxes)
document.addEventListener('change', (e) => {
  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;
  const action = actionEl.dataset.action;


  if (action === 'switchWorld') switchWorld(actionEl.value);
  else if (action === 'filterGraph') filterGraph(actionEl.value);
  else if (action === 'switchMap') switchMap(actionEl.value);
  else if (action === 'toggleGmMode') toggleGmMode(actionEl.checked);
  else if (action === 'importWorld') { importWorld(actionEl); }
  else if (action === 'handleMapImageUpload') { handleMapImageUpload(actionEl); }
});


// Input delegation (for search)
document.addEventListener('input', (e) => {
  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;
  if (actionEl.dataset.action === 'handleSearch') {
    handleSearch(actionEl.value);
  }
});


// Keyboard delegation for password inputs
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'password-input') submitPassword();
  else if (e.target.id === 'world-password') setWorldPassword();
});


// Form submit delegation
document.getElementById('article-form').addEventListener('submit', (e) => saveArticle(e));


// Player mode
if (playerMode) document.body.classList.add('player-mode');


// Event listeners (file inputs, category change, etc.)
initEventListeners();


// History navigation
window.addEventListener('popstate', (e) => {
  const state = e.state;
  if (!state) return navigate('home', null, true);
  if (state.target === 'timeline') { S.currentWorldId = state.id; showTimeline(true); }
  else if (state.target === 'pantheon') { S.currentWorldId = state.id; showPantheon(true); }
  else if (state.target === 'recent') { S.currentWorldId = state.id; showRecent(true); }
  else if (state.target === 'map') { S.currentWorldId = state.id; showMap(true); }
  else if (state.target === 'diplomacy') { S.currentWorldId = state.id; showDiplomacy(true); }
  else if (state.target === 'graph') { S.currentWorldId = state.id; showGraph(true); }
  else navigate(state.target, state.id, true);
});


// Init — restore from URL
if (playerMode) {
  navigate('world', playerWorldId);
} else {
  const path = window.location.pathname;
  const timelineMatch = path.match(/^\/world\/([^/]+)\/timeline/);
  const pantheonMatch = path.match(/^\/world\/([^/]+)\/pantheon/);
  const recentMatch = path.match(/^\/world\/([^/]+)\/recent/);
  const mapMatch = path.match(/^\/world\/([^/]+)\/map/);
  const diplomacyMatch = path.match(/^\/world\/([^/]+)\/diplomacy/);
  const graphMatch = path.match(/^\/world\/([^/]+)\/graph/);
  const worldMatch = path.match(/^\/world\/([^/]+)$/);
  const articleMatch = path.match(/^\/article\/(.+)/);
  if (articleMatch) navigate('article', articleMatch[1], true);
  else if (timelineMatch) { S.currentWorldId = timelineMatch[1]; showTimeline(true); }
  else if (pantheonMatch) { S.currentWorldId = pantheonMatch[1]; showPantheon(true); }
  else if (recentMatch) { S.currentWorldId = recentMatch[1]; showRecent(true); }
  else if (mapMatch) { S.currentWorldId = mapMatch[1]; showMap(true); }
  else if (diplomacyMatch) { S.currentWorldId = diplomacyMatch[1]; showDiplomacy(true); }
  else if (graphMatch) { S.currentWorldId = graphMatch[1]; showGraph(true); }
  else if (worldMatch) navigate('world', worldMatch[1], true);
  else navigate('home', null, true);
}



