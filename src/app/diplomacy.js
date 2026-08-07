import { S, playerMode } from './state.js';
import { authFetch } from './auth.js';
import { escapeHtml } from './utils.js';
import { showSubView } from './router.js';


const RELATION_COLORS = {
  Allied: '#2ecc71', Friendly: '#82e0aa', Neutral: '#aab7b8',
  Tense: '#f0b27a', Hostile: '#e74c3c', War: '#7b241c',
  Trade: '#5dade2', Vassal: '#af7ac5'
};


export async function showDiplomacy(skipPush) {
  await showSubView('diplomacy', 'diplomacy', renderDiplomacy, { skipPush, errorContainer: 'diplomacy-matrix' });
}


async function renderDiplomacy() {
  const nations = S.allArticles.filter(a => a.category === 'Nation');
  const res = await authFetch(`/api/worlds/${S.currentWorldId}/diplomacy`);
  const relations = await res.json();


  // Populate dropdowns
  const opts = nations.map(n => `<option value="${n.id}">${escapeHtml(n.title)}</option>`).join('');
  document.getElementById('diplo-from').innerHTML = opts;
  document.getElementById('diplo-to').innerHTML = opts;


  if (!nations.length) {
    document.getElementById('diplomacy-matrix').innerHTML = '<p><em>No nations yet. Create Nation articles first.</em></p>';
    return;
  }


  // Build matrix
  const relMap = {};
  relations.forEach(r => { relMap[`${r.from}_${r.to}`] = r; });


  let html = '<div class="diplo-grid"><table><thead><tr><th></th>';
  nations.forEach(n => { html += `<th class="diplo-col-header">${escapeHtml(n.title)}</th>`; });
  html += '</tr></thead><tbody>';


  nations.forEach(row => {
    html += `<tr><td class="diplo-row-header">${escapeHtml(row.title)}</td>`;
    nations.forEach(col => {
      if (row.id === col.id) {
        html += '<td class="diplo-cell diplo-self">—</td>';
      } else {
        const rel = relMap[`${row.id}_${col.id}`];
        const label = rel ? rel.relation : '';
        const color = rel ? RELATION_COLORS[rel.relation] || '#aab7b8' : '';
        html += `<td class="diplo-cell" style="${color ? `background:${color}20;border-color:${color}` : ''}" title="${escapeHtml(row.title)} → ${escapeHtml(col.title)}: ${escapeHtml(label) || 'None'}">`;
        if (rel) {
          html += `<span class="diplo-label" style="color:${color}">${escapeHtml(label)}</span>`;
          if (!playerMode) html += `<button class="diplo-del" data-action="removeDiplomacy" data-id="${rel.id}">×</button>`;
        }
        html += '</td>';
      }
    });
    html += '</tr>';
  });


  html += '</tbody></table></div>';
  document.getElementById('diplomacy-matrix').innerHTML = html;
}


export async function addDiplomacy() {
  const from = document.getElementById('diplo-from').value;
  const to = document.getElementById('diplo-to').value;
  const relation = document.getElementById('diplo-relation').value;
  if (!from || !to || from === to) return;
  try {
    await authFetch(`/api/worlds/${S.currentWorldId}/diplomacy`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, relation })
    });
    await renderDiplomacy();
  } catch (err) {
    alert('Failed to save diplomacy: ' + err.message);
  }
}


export async function removeDiplomacy(id) {
  try {
    await authFetch(`/api/worlds/${S.currentWorldId}/diplomacy/${id}`, { method: 'DELETE' });
    await renderDiplomacy();
  } catch (err) {
    alert('Failed to remove: ' + err.message);
  }
}



