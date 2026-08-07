import { S } from './state.js';
import { authFetch } from './auth.js';
import { showSubView } from './router.js';
import { escapeHtml } from './utils.js';


export async function showPantheon(skipPush) {
  await showSubView('pantheon', 'pantheon', loadPantheon, { skipPush, errorContainer: 'pantheon-list' });
}


export async function loadPantheon() {
  const res = await authFetch('/api/worlds/' + S.currentWorldId + '/pantheon');
  const deities = await res.json();
  const container = document.getElementById('pantheon-list');
  if (!deities.length) { container.innerHTML = '<p><em>No deities yet. Add one below!</em></p>'; return; }
  container.innerHTML = deities.map(d =>
    `<div class="article-card" id="deity-${d.id}" style="display:flex;justify-content:space-between;align-items:center">
      <div><strong>${escapeHtml(d.name)}</strong>${d.domain ? ` — <em>${escapeHtml(d.domain)}</em>` : ''}${d.description ? `<br><small>${escapeHtml(d.description)}</small>` : ''}</div>
      <div><button data-action="editDeity" data-id="${d.id}" title="Edit">✎</button><button class="danger" data-action="deleteDeity" data-id="${d.id}" title="Delete">✕</button></div>
    </div>`
  ).join('');
}


export async function editDeity(id) {
  try {
    const res = await authFetch('/api/worlds/' + S.currentWorldId + '/pantheon');
    const deities = await res.json();
    const d = deities.find(x => x.id === id);
    if (!d) return;
    document.getElementById('deity-' + id).innerHTML = `<div style="flex:1">
      <div class="form-row"><input id="ed-name-${id}" value="${escapeHtml(d.name)}" placeholder="Name"><input id="ed-domain-${id}" value="${escapeHtml(d.domain)}" placeholder="Domain"></div>
      <div class="form-row"><input id="ed-desc-${id}" value="${escapeHtml(d.description)}" placeholder="Description" style="flex:1">
      <button data-action="saveDeity" data-id="${id}">Save</button><button data-action="loadPantheon">Cancel</button></div>
    </div>`;
  } catch (err) {
    alert('Failed to load deity: ' + err.message);
  }
}


export async function saveDeity(id) {
  try {
    await authFetch('/api/pantheon/' + id, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: document.getElementById('ed-name-' + id).value.trim(), domain: document.getElementById('ed-domain-' + id).value.trim(), description: document.getElementById('ed-desc-' + id).value.trim() })
    });
    await loadPantheon();
  } catch (err) {
    alert('Failed to save deity: ' + err.message);
  }
}


export async function addDeity() {
  const name = document.getElementById('deity-name').value.trim();
  if (!name) return;
  try {
    await authFetch('/api/pantheon', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ worldId: S.currentWorldId, name, domain: document.getElementById('deity-domain').value.trim(), description: document.getElementById('deity-desc').value.trim() })
    });
    document.getElementById('deity-name').value = '';
    document.getElementById('deity-domain').value = '';
    document.getElementById('deity-desc').value = '';
    await loadPantheon();
  } catch (err) {
    alert('Failed to add deity: ' + err.message);
  }
}


export async function deleteDeity(id) {
  if (!confirm('Delete this deity?')) return;
  try {
    await authFetch('/api/pantheon/' + id, { method: 'DELETE' });
    await loadPantheon();
  } catch (err) {
    alert('Failed to delete deity: ' + err.message);
  }
}



