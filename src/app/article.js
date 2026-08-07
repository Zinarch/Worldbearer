import { S, playerMode } from './state.js';
import { navigate } from './router.js';
import { renderSidebar_nav } from './world.js';
import { escapeHtml } from './utils.js';


// Tooltip
let tooltipEl = null;
let tooltipTimeout = null;


function initTooltip() {
  if (tooltipEl) return;
  tooltipEl = document.createElement('div');
  tooltipEl.className = 'wiki-tooltip hidden';
  document.body.appendChild(tooltipEl);


  document.addEventListener('mouseenter', (e) => {
    const link = e.target.closest('.wiki-nav');
    if (!link) return;
    clearTimeout(tooltipTimeout);
    tooltipTimeout = setTimeout(() => showTooltip(link), 300);
  }, true);


  document.addEventListener('mouseleave', (e) => {
    if (e.target.closest('.wiki-nav')) {
      clearTimeout(tooltipTimeout);
      tooltipEl.classList.add('hidden');
    }
  }, true);
}


function showTooltip(link) {
  const id = link.dataset.articleId;
  const article = S.allArticles.find(a => a.id === id);
  if (!article) return;


  let html = `<strong>${escapeHtml(article.title)}</strong> <span class="tooltip-cat">${escapeHtml(article.category)}</span>`;
  if (article.sidebar && typeof article.sidebar === 'object') {
    const entries = Object.entries(article.sidebar).slice(0, 4);
    if (entries.length) html += '<div class="tooltip-fields">' + entries.map(([k, v]) => `<div><em>${escapeHtml(k)}:</em> ${escapeHtml(v)}</div>`).join('') + '</div>';
  }
  if (article.contentHtml) {
    const text = article.contentHtml.replace(/<[^>]*>/g, ' ').trim();
    if (text) html += `<p class="tooltip-excerpt">${escapeHtml(text.slice(0, 120))}${text.length > 120 ? '…' : ''}</p>`;
  }


  tooltipEl.innerHTML = html;
  tooltipEl.classList.remove('hidden');


  const rect = link.getBoundingClientRect();
  tooltipEl.style.top = (rect.bottom + window.scrollY + 8) + 'px';
  tooltipEl.style.left = Math.min(rect.left + window.scrollX, window.innerWidth - 320) + 'px';
}


initTooltip();


function fmtAbility(val) {
  if (!val) return '—';
  const n = parseInt(val);
  if (isNaN(n)) return val;
  const mod = Math.floor((n - 10) / 2);
  return `${n} (${mod >= 0 ? '+' : ''}${mod})`;
}


export async function loadArticle(id) {
  const article = await fetch('/api/articles/' + id).then(r => r.json());
  if (article.error) return navigate('world', S.currentWorldId);
  if (playerMode && article.gmOnly) return navigate('world', S.currentWorldId);


  if (!S.allArticles.length) {
    S.allArticles = await fetch('/api/worlds/' + article.worldId + '/articles').then(r => r.json());
  }
  S.currentWorldId = article.worldId;


  document.getElementById('article-title').textContent = article.title;
  document.getElementById('article-category').textContent = article.category;


  const tagsContainer = document.getElementById('article-tags');
  tagsContainer.innerHTML = (article.tags && article.tags.length)
    ? article.tags.map(t => `<span class="tag" data-action="filterByTag" data-tag="${escapeHtml(t)}">${escapeHtml(t)}</span>`).join('') : '';


  let contentHtml = DOMPurify.sanitize((article.contentHtml || ''), { ADD_ATTR: ['data-wiki-link', 'data-secret'] }).replace(/<span data-wiki-link=""[^>]*>([^<]+)<\/span>/g, (match, title) => {
    const linked = S.allArticles.find(a => a.title.toLowerCase() === title.toLowerCase());
    if (linked) return `<a class="wiki-nav" data-article-id="${linked.id}">${title}</a>`;
    return `<span style="color:var(--ink-light)" title="Article not found">${title}</span>`;
  });
  document.getElementById('article-content').innerHTML = contentHtml;


  // Table of Contents
  const headings = document.querySelectorAll('#article-content h2, #article-content h3');
  if (headings.length >= 3) {
    headings.forEach((h, i) => h.id = 'heading-' + i);
    const toc = '<details class="toc" open><summary>Table of Contents</summary>' +
      [...headings].map((h, i) =>
        `<a class="toc-${h.tagName.toLowerCase()}" href="#heading-${i}">${h.textContent}</a>`
      ).join('') + '</details>';
    document.getElementById('article-content').insertAdjacentHTML('afterbegin', toc);
  }


  // Sidebar
  const sb = document.getElementById('article-sidebar');
  if (article.category === 'Creature') {
    const s = article.sidebar || {};
    sb.innerHTML = `<div class="stat-block">
      <div class="stat-block-header">
        <h3>${escapeHtml(article.title)}</h3>
        ${s.Type ? `<p class="stat-type">${escapeHtml(s.Type)}</p>` : ''}
      </div>
      <div class="stat-block-rule"></div>
      <div class="stat-block-basics">
        ${s.AC ? `<p><strong>Armor Class</strong> ${escapeHtml(s.AC)}</p>` : ''}
        ${s.HP ? `<p><strong>Hit Points</strong> ${escapeHtml(s.HP)}</p>` : ''}
        ${s.Speed ? `<p><strong>Speed</strong> ${escapeHtml(s.Speed)}</p>` : ''}
      </div>
      <div class="stat-block-rule"></div>
      <div class="stat-block-abilities">
        <div><strong>STR</strong><span>${fmtAbility(s.STR)}</span></div>
        <div><strong>DEX</strong><span>${fmtAbility(s.DEX)}</span></div>
        <div><strong>CON</strong><span>${fmtAbility(s.CON)}</span></div>
        <div><strong>INT</strong><span>${fmtAbility(s.INT)}</span></div>
        <div><strong>WIS</strong><span>${fmtAbility(s.WIS)}</span></div>
        <div><strong>CHA</strong><span>${fmtAbility(s.CHA)}</span></div>
      </div>
      <div class="stat-block-rule"></div>
      <div class="stat-block-details">
        ${s.Skills ? `<p><strong>Skills</strong> ${escapeHtml(s.Skills)}</p>` : ''}
        ${s.Senses ? `<p><strong>Senses</strong> ${escapeHtml(s.Senses)}</p>` : ''}
        ${s.Languages ? `<p><strong>Languages</strong> ${escapeHtml(s.Languages)}</p>` : ''}
        ${s.CR ? `<p><strong>Challenge</strong> ${escapeHtml(s.CR)}</p>` : ''}
      </div>
      <div class="stat-block-rule"></div>
    </div>`;
  } else if (article.category === 'Spell') {
    const s = article.sidebar || {};
    sb.innerHTML = `<div class="spell-card">
      <div class="spell-card-header">
        <h3>${escapeHtml(article.title)}</h3>
        <p class="spell-level">${s.Level ? `${escapeHtml(s.Level)}-level` : 'Cantrip'} ${escapeHtml(s.School || '')}</p>
      </div>
      <div class="stat-block-rule"></div>
      <div class="spell-card-details">
        ${s['Casting Time'] ? `<p><strong>Casting Time:</strong> ${escapeHtml(s['Casting Time'])}</p>` : ''}
        ${s.Range ? `<p><strong>Range:</strong> ${escapeHtml(s.Range)}</p>` : ''}
        ${s.Components ? `<p><strong>Components:</strong> ${escapeHtml(s.Components)}</p>` : ''}
        ${s.Duration ? `<p><strong>Duration:</strong> ${escapeHtml(s.Duration)}</p>` : ''}
      </div>
      <div class="stat-block-rule"></div>
    </div>`;
  } else {
    let html = `<h3>${escapeHtml(article.title)}</h3>`;
    if (article.image) html += `<img src="${escapeHtml(article.image)}" alt="${escapeHtml(article.title)}">`;
    if (article.sidebar && typeof article.sidebar === 'object') {
      Object.entries(article.sidebar).forEach(([key, val]) => { html += `<div class="sidebar-field"><strong>${escapeHtml(key)}:</strong> ${escapeHtml(val)}</div>`; });
    }
    sb.innerHTML = html;
  }


  // Linked articles
  const container = document.getElementById('article-links');
  const linkMatches = (article.contentHtml || '').match(/data-wiki-link[^>]*title="([^"]+)"/g) || [];
  const linkedTitles = linkMatches.map(m => { const r = m.match(/title="([^"]+)"/); return r ? r[1] : ''; }).filter(Boolean);
  const linkedArticles = S.allArticles.filter(a => linkedTitles.some(t => t.toLowerCase() === a.title.toLowerCase()) && a.id !== article.id);
  container.innerHTML = linkedArticles.length
    ? `<h3>Linked Articles</h3>` + linkedArticles.map(a => `<a class="wiki-nav" data-article-id="${a.id}">${escapeHtml(a.title)}</a>`).join('') : '';


  // Backlinks — articles that link TO this article
  const backlinksContainer = document.getElementById('article-backlinks');
  try {
    const blRes = await fetch(`/api/articles/${id}/backlinks`);
    if (blRes.ok) {
      const backlinks = await blRes.json();
      backlinksContainer.innerHTML = backlinks.length
        ? `<h3>What Links Here</h3>` + backlinks.map(a => `<a class="wiki-nav" data-article-id="${a.id}">${escapeHtml(a.title)} <span class="card-category">${escapeHtml(a.category)}</span></a>`).join('')
        : '';
    } else {
      backlinksContainer.innerHTML = '';
    }
  } catch (_) {
    backlinksContainer.innerHTML = '';
  }


  renderSidebar_nav();
  document.getElementById('view-article').classList.remove('loading');
}



