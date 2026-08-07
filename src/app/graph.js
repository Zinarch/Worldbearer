import { S, playerMode, onWorldSwitch } from './state.js';
import { authFetch } from './auth.js';
import { navigate, showSubView } from './router.js';
import { escapeHtml } from './utils.js';


const CAT_COLORS = {
  Nation: '#e74c3c', City: '#e67e22', Faction: '#9b59b6', Character: '#3498db',
  Creature: '#1abc9c', Continent: '#2ecc71', Item: '#f1c40f', Event: '#95a5a6',
  Lore: '#7f8c8d', Species: '#16a085', Spell: '#8e44ad', Religion: '#d35400',
  Vehicle: '#2c3e50', Language: '#27ae60', Material: '#c0392b', General: '#bdc3c7'
};


let simulation = null;
let currentFilter = '';


export function resetGraphState() {
  if (simulation) { simulation.stop(); simulation = null; }
  currentFilter = '';
}
onWorldSwitch(resetGraphState);


export async function showGraph(skipPush) {
  await showSubView('graph', 'graph', async () => {
    populateControls();
    await renderGraph();
  }, { skipPush, errorContainer: 'graph-container' });
}


function populateControls() {
  const articles = S.allArticles;
  const opts = articles.map(a => `<option value="${a.id}">${escapeHtml(a.title)}</option>`).join('');
  document.getElementById('graph-from').innerHTML = opts;
  document.getElementById('graph-to').innerHTML = opts;
  const cats = [...new Set(articles.map(a => a.category))].sort();
  document.getElementById('graph-filter').innerHTML = '<option value="">All Categories</option>' +
    cats.map(c => `<option value="${c}">${escapeHtml(c)}</option>`).join('');
}


async function renderGraph() {
  const container = document.getElementById('graph-container');
  container.innerHTML = '';
  const width = container.clientWidth || 800;
  const height = container.clientHeight || 500;


  if (simulation) { simulation.stop(); simulation = null; }


  const res = await authFetch(`/api/worlds/${S.currentWorldId}/relationships`);
  const relationships = await res.json();


  // Filter articles
  let articles = S.allArticles;
  if (currentFilter) articles = articles.filter(a => a.category === currentFilter);
  const articleIds = new Set(articles.map(a => a.id));


  // Build nodes & links
  const connectedIds = new Set();
  const links = relationships
    .filter(r => articleIds.has(r.from) && articleIds.has(r.to))
    .map(r => { connectedIds.add(r.from); connectedIds.add(r.to); return { source: r.from, target: r.to, type: r.type, id: r.id }; });


  const nodes = articles
    .filter(a => connectedIds.has(a.id))
    .map(a => ({ id: a.id, title: a.title, category: a.category }));


  if (!nodes.length) {
    container.innerHTML = '<p style="text-align:center;padding:2rem;color:#888;">No relationships yet. Add connections between articles.</p>';
    return;
  }


  const svg = d3.select(container).append('svg').attr('width', width).attr('height', height);
  const g = svg.append('g');


  // Zoom
  svg.call(d3.zoom().scaleExtent([0.3, 4]).on('zoom', (e) => g.attr('transform', e.transform)));


  // Arrowhead
  svg.append('defs').append('marker').attr('id', 'arrow').attr('viewBox', '0 -5 10 10')
    .attr('refX', 20).attr('refY', 0).attr('markerWidth', 6).attr('markerHeight', 6).attr('orient', 'auto')
    .append('path').attr('d', 'M0,-5L10,0L0,5').attr('fill', '#999');


  simulation = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(links).id(d => d.id).distance(120))
    .force('charge', d3.forceManyBody().strength(-300))
    .force('center', d3.forceCenter(width / 2, height / 2))
    .force('collision', d3.forceCollide(30));


  // Edges
  const link = g.append('g').selectAll('line').data(links).join('line')
    .attr('stroke', '#666').attr('stroke-width', 1.5).attr('marker-end', 'url(#arrow)');


  // Edge labels
  const linkLabel = g.append('g').selectAll('text').data(links).join('text')
    .attr('font-size', 9).attr('fill', '#999').attr('text-anchor', 'middle').text(d => d.type);


  // Nodes
  const node = g.append('g').selectAll('circle').data(nodes).join('circle')
    .attr('r', 12).attr('fill', d => CAT_COLORS[d.category] || '#bdc3c7')
    .attr('stroke', '#fff').attr('stroke-width', 1.5).attr('cursor', 'pointer')
    .call(d3.drag().on('start', dragStart).on('drag', dragged).on('end', dragEnd));


  // Node labels
  const label = g.append('g').selectAll('text').data(nodes).join('text')
    .attr('font-size', 10).attr('fill', '#eee').attr('text-anchor', 'middle').attr('dy', -18).text(d => d.title);


  // Click to navigate
  node.on('click', (e, d) => navigate('article', d.id));


  // Right-click to delete edge
  if (!playerMode) {
    link.on('contextmenu', async (e, d) => {
      e.preventDefault();
      if (confirm(`Delete "${d.type}" relationship?`)) {
        await authFetch(`/api/relationships/${d.id}`, { method: 'DELETE' });
        renderGraph();
      }
    });
  }


  simulation.on('tick', () => {
    link.attr('x1', d => d.source.x).attr('y1', d => d.source.y).attr('x2', d => d.target.x).attr('y2', d => d.target.y);
    linkLabel.attr('x', d => (d.source.x + d.target.x) / 2).attr('y', d => (d.source.y + d.target.y) / 2);
    node.attr('cx', d => d.x).attr('cy', d => d.y);
    label.attr('x', d => d.x).attr('y', d => d.y);
  });


  function dragStart(e, d) { if (!e.active) simulation.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; }
  function dragged(e, d) { d.fx = e.x; d.fy = e.y; }
  function dragEnd(e, d) { if (!e.active) simulation.alphaTarget(0); d.fx = null; d.fy = null; }
}


export function filterGraph(category) {
  currentFilter = category;
  renderGraph().catch(err => {
    document.getElementById('graph-container').innerHTML = `<p style="text-align:center;padding:2rem;color:#e74c3c;">Failed to load graph: ${err.message}</p>`;
  });
}


export async function addRelationship() {
  const from = document.getElementById('graph-from').value;
  const to = document.getElementById('graph-to').value;
  const type = document.getElementById('graph-type').value;
  if (!from || !to || from === to) return;
  try {
    await authFetch(`/api/worlds/${S.currentWorldId}/relationships`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, type })
    });
    await renderGraph();
  } catch (err) {
    alert('Failed to add relationship: ' + err.message);
  }
}



