import { S } from './state.js';
import { authFetch } from './auth.js';
import { navigate } from './router.js';
import { escapeHtml } from './utils.js';


export async function exportWorld() {
  try {
    const res = await authFetch(`/api/worlds/${S.currentWorldId}/export`);
    const data = await res.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.world.name}-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    alert('Export failed: ' + err.message);
  }
}


export async function importWorld(input) {
  const file = input.files[0];
  if (!file) return;
  input.value = '';
  try {
    const text = await file.text();
    let data;
    try { data = JSON.parse(text); } catch { alert('Invalid JSON file'); return; }
    if (!data.worldbearer_export) { alert('Not a WorldBearer export file'); return; }
    if (!confirm(`Import world "${data.world.name}" with ${(data.articles || []).length} articles?`)) return;
    const res = await fetch('/api/worlds/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: text });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || `Import failed (${res.status})`);
    }
    const world = await res.json();
    navigate('world', world.id);
  } catch (err) {
    alert('Import failed: ' + err.message);
  }
}


export async function exportPDF() {
  let container = null;
  try {
    const res = await authFetch(`/api/worlds/${S.currentWorldId}/export`);
    const data = await res.json();
    const { jsPDF } = window.jspdf;
    if (!jsPDF) throw new Error('jsPDF library not loaded');
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 10;
    const contentW = pageW - margin * 2;


    // Create an off-screen container for rendering
    container = document.createElement('div');
    container.className = 'parchment pdf-render';
    container.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px;padding:40px;background:#eee5ce;';
    document.body.appendChild(container);


    // Title page
    container.innerHTML = `<div style="text-align:center;padding:100px 20px;">
      <h1 style="font-family:Cinzel,serif;font-size:36px;color:#58180d;">${escapeHtml(data.world.name)}</h1>
      ${data.world.description ? `<p style="font-size:16px;margin-top:12px;">${escapeHtml(data.world.description)}</p>` : ''}
      <p style="margin-top:40px;color:#666;font-size:12px;">${data.articles.length} articles — Exported ${new Date().toLocaleDateString()}</p>
    </div>`;
    let canvas = await html2canvas(container, { scale: 2, backgroundColor: '#eee5ce' });
    doc.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', margin, margin, contentW, (canvas.height / canvas.width) * contentW);


    // Each article
    for (const article of data.articles) {
      doc.addPage();
      let sidebar = '';
      if (article.sidebar && Object.keys(article.sidebar).length) {
        sidebar = '<div style="float:right;width:200px;margin-left:20px;padding:10px;border-top:3px solid #9c2b1b;border-bottom:3px solid #9c2b1b;font-size:12px;">' +
          `<h3 style="font-family:Cinzel,serif;color:#58180d;font-size:14px;text-align:center;margin:0 0 8px;">${escapeHtml(article.title)}</h3>` +
          Object.entries(article.sidebar).map(([k, v]) => `<div><strong style="color:#58180d;">${escapeHtml(k)}:</strong> ${escapeHtml(v)}</div>`).join('') +
          '</div>';
      }
      container.innerHTML = `
        ${sidebar}
        <h2 style="font-family:Cinzel,serif;color:#58180d;font-size:24px;margin:0 0 4px;">${escapeHtml(article.title)}</h2>
        <span style="font-size:11px;color:#666;font-variant:small-caps;">${escapeHtml(article.category)}</span>
        <div style="margin-top:12px;line-height:1.6;font-size:13px;text-align:justify;">${article.contentHtml || ''}</div>
      `;
      canvas = await html2canvas(container, { scale: 2, backgroundColor: '#eee5ce' });
      const imgH = (canvas.height / canvas.width) * contentW;
      if (imgH > pageH - margin * 2) {
        const scale = (pageH - margin * 2) / imgH;
        doc.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, contentW * scale, pageH - margin * 2);
      } else {
        doc.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, contentW, imgH);
      }
    }


    doc.save(`${data.world.name}.pdf`);
  } catch (err) {
    alert('PDF export failed: ' + err.message);
  } finally {
    if (container && container.parentNode) {
      document.body.removeChild(container);
    }
  }
}



