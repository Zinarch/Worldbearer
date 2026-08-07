import { S, playerMode, onWorldSwitch } from './state.js';
import { authFetch } from './auth.js';
import { showSubView, navigate } from './router.js';
import { escapeHtml } from './utils.js';


let leafletMap = null;
let currentMapId = null;
let pinMode = false;
let pendingLatLng = null;
let imageLayer = null;


export function resetMapState() {
  if (leafletMap) { leafletMap.remove(); leafletMap = null; }
  currentMapId = null;
  pinMode = false;
  pendingLatLng = null;
  imageLayer = null;
}
onWorldSwitch(resetMapState);


export async function showMap(skipPush) {
  await showSubView('map', 'map', loadMaps, { skipPush, errorContainer: 'map-container' });
}


async function loadMaps() {
  const res = await authFetch(`/api/worlds/${S.currentWorldId}/maps`);
  const maps = await res.json();
  const select = document.getElementById('map-select');
  select.innerHTML = maps.length
    ? maps.map(m => `<option value="${m.id}"${m.id === currentMapId ? ' selected' : ''}>${escapeHtml(m.name)}</option>`).join('')
    : '<option value="">No maps yet</option>';
  if (maps.length && !currentMapId) currentMapId = maps[0].id;
  if (currentMapId) renderMap(maps.find(m => m.id === currentMapId));
}


function renderMap(map) {
  if (!map) return;
  const container = document.getElementById('map-container');


  if (leafletMap) { leafletMap.remove(); leafletMap = null; }


  leafletMap = L.map(container, { crs: L.CRS.Simple, minZoom: -2, maxZoom: 4, zoomControl: true });


  if (map.imageUrl) {
    const img = new Image();
    img.onload = () => {
      const h = img.naturalHeight;
      const w = img.naturalWidth;
      const bounds = [[0, 0], [h, w]];
      imageLayer = L.imageOverlay(map.imageUrl, bounds).addTo(leafletMap);
      leafletMap.fitBounds(bounds);
      addPins(map.pins || []);
    };
    img.src = map.imageUrl;
  } else {
    leafletMap.setView([500, 500], 0);
  }


  leafletMap.on('click', (e) => {
    if (!pinMode || playerMode) return;
    pendingLatLng = e.latlng;
    showPinDialog();
  });
}


function addPins(pins) {
  pins.forEach(pin => {
    const marker = L.marker([pin.y, pin.x]).addTo(leafletMap);
    const article = S.allArticles.find(a => a.id === pin.articleId);
    const label = pin.label || (article ? article.title : 'Pin');
    marker.bindTooltip(label, { direction: 'top' });
    marker.on('click', () => {
      if (article) navigate('article', article.id);
    });
    if (!playerMode) {
      marker.on('contextmenu', async (e) => {
        L.DomEvent.stopPropagation(e);
        if (confirm(`Delete pin "${label}"?`)) {
          await authFetch(`/api/maps/${currentMapId}/pins/${pin.id}`, { method: 'DELETE' });
          loadMaps();
        }
      });
    }
  });
}


export function togglePinMode() {
  pinMode = !pinMode;
  const btn = document.getElementById('add-pin-btn');
  btn.classList.toggle('active', pinMode);
  btn.textContent = pinMode ? '📌 Click map...' : '📌 Add Pin';
}


function showPinDialog() {
  const select = document.getElementById('pin-article-select');
  select.innerHTML = '<option value="">None (label only)</option>' +
    S.allArticles.map(a => `<option value="${a.id}">${escapeHtml(a.title)}</option>`).join('');
  document.getElementById('pin-label').value = '';
  document.getElementById('pin-dialog').classList.remove('hidden');
}


export async function confirmPin() {
  const articleId = document.getElementById('pin-article-select').value;
  const label = document.getElementById('pin-label').value.trim();
  try {
    await authFetch(`/api/maps/${currentMapId}/pins`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ x: pendingLatLng.lng, y: pendingLatLng.lat, articleId, label })
    });
    document.getElementById('pin-dialog').classList.add('hidden');
    pinMode = false;
    document.getElementById('add-pin-btn').textContent = '📌 Add Pin';
    document.getElementById('add-pin-btn').classList.remove('active');
    await loadMaps();
  } catch (err) {
    alert('Failed to add pin: ' + err.message);
  }
}


export function cancelPin() {
  document.getElementById('pin-dialog').classList.add('hidden');
  pinMode = false;
  document.getElementById('add-pin-btn').textContent = '📌 Add Pin';
  document.getElementById('add-pin-btn').classList.remove('active');
}


export function switchMap(id) {
  currentMapId = id;
  loadMaps();
}


export async function createMap() {
  const name = prompt('Map name:');
  if (!name) return;
  try {
    const res = await authFetch(`/api/worlds/${S.currentWorldId}/maps`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name })
    });
    const map = await res.json();
    currentMapId = map.id;
    await loadMaps();
  } catch (err) {
    alert('Failed to create map: ' + err.message);
  }
}


export function uploadMapImage() {
  document.getElementById('map-image-upload').click();
}


export async function handleMapImageUpload(input) {
  if (!input.files.length || !currentMapId) return;
  try {
    const formData = new FormData();
    formData.append('image', input.files[0]);
    const res = await authFetch('/api/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if (data.url) {
      await authFetch(`/api/maps/${currentMapId}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ imageUrl: data.url })
      });
      await loadMaps();
    }
  } catch (err) {
    alert('Upload failed: ' + err.message);
  } finally {
    input.value = '';
  }
}


export async function deleteCurrentMap() {
  if (!currentMapId || !confirm('Delete this map?')) return;
  try {
    await authFetch(`/api/maps/${currentMapId}`, { method: 'DELETE' });
    currentMapId = null;
    await loadMaps();
  } catch (err) {
    alert('Failed to delete map: ' + err.message);
  }
}



