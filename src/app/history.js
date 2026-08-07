import { S } from './state.js';
import { authFetch } from './auth.js';
import { timeAgo } from './recent.js';


export async function showHistory() {
  const res = await fetch(`/api/articles/${S.currentArticleId}/versions`);
  const versions = await res.json();
  const list = document.getElementById('history-list');
  document.getElementById('history-preview').classList.add('hidden');


  if (!versions.length) {
    list.innerHTML = '<p>No previous versions.</p>';
  } else {
    list.innerHTML = versions.map(v =>
      `<div class="history-item">
        <span>v${versions.length - v.index} — ${timeAgo(v.timestamp)}</span>
        <button data-action="viewVersion" data-idx="${v.index}">View</button>
        <button data-action="diffVersion" data-idx="${v.index}">Diff</button>
        <button data-action="restoreVersion" data-idx="${v.index}">Restore</button>
      </div>`
    ).join('');
  }
  document.getElementById('history-overlay').classList.remove('hidden');
}


export async function viewVersion(idx) {
  const res = await fetch(`/api/articles/${S.currentArticleId}/versions/${idx}`);
  const version = await res.json();
  const preview = document.getElementById('history-preview');
  preview.innerHTML = `<h3>Version Preview</h3><div class="history-content">${version.contentHtml || '<em>Empty</em>'}</div>`;
  preview.classList.remove('hidden');
}


export async function diffVersion(idx) {
  const [versionRes, currentRes] = await Promise.all([
    fetch(`/api/articles/${S.currentArticleId}/versions/${idx}`),
    fetch(`/api/articles/${S.currentArticleId}`)
  ]);
  const version = await versionRes.json();
  const current = await currentRes.json();


  const oldHtml = version.contentHtml || '';
  const newHtml = current.contentHtml || '';


  const preview = document.getElementById('history-preview');


  if (oldHtml === newHtml) {
    preview.innerHTML = '<h3>Diff — old version vs. current</h3><p><em>No changes between these versions.</em></p>';
    preview.classList.remove('hidden');
    return;
  }


  const diffHtml = computeBlockDiff(oldHtml, newHtml);
  preview.innerHTML = `<h3>Diff — old version vs. current</h3><div class="history-content diff-view">${diffHtml}</div>`;
  preview.classList.remove('hidden');
}


function parseBlocks(html) {
  const div = document.createElement('div');
  div.innerHTML = html;
  const blocks = [];
  for (const child of div.childNodes) {
    if (child.nodeType === 1) blocks.push({ tag: child.tagName.toLowerCase(), html: child.outerHTML, text: child.textContent });
    else if (child.nodeType === 3 && child.textContent.trim()) blocks.push({ tag: 'span', html: `<span>${child.textContent}</span>`, text: child.textContent });
  }
  return blocks;
}


function computeBlockDiff(oldHtml, newHtml) {
  const oldBlocks = parseBlocks(oldHtml);
  const newBlocks = parseBlocks(newHtml);
  const lcs = buildBlockLCS(oldBlocks, newBlocks);


  const parts = [];
  let oi = 0, ni = 0;


  for (const match of lcs) {
    while (oi < match.ai) { parts.push(wrapBlock(oldBlocks[oi], 'del')); oi++; }
    while (ni < match.bi) { parts.push(wrapBlock(newBlocks[ni], 'ins')); ni++; }
    // Blocks match in text — show with inline word diff if HTML differs
    if (oldBlocks[match.ai].html === newBlocks[match.bi].html) {
      parts.push(newBlocks[match.bi].html);
    } else {
      parts.push(inlineWordDiff(oldBlocks[match.ai], newBlocks[match.bi]));
    }
    oi = match.ai + 1;
    ni = match.bi + 1;
  }
  while (oi < oldBlocks.length) { parts.push(wrapBlock(oldBlocks[oi], 'del')); oi++; }
  while (ni < newBlocks.length) { parts.push(wrapBlock(newBlocks[ni], 'ins')); ni++; }


  return parts.join('');
}


function buildBlockLCS(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1].text === b[j - 1].text ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  const result = [];
  let i = m, j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1].text === b[j - 1].text) { result.unshift({ ai: i - 1, bi: j - 1 }); i--; j--; }
    else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
    else j--;
  }
  return result;
}


function wrapBlock(block, type) {
  const tag = block.tag;
  const cls = type === 'del' ? 'diff-removed' : 'diff-added';
  return `<${tag} class="${cls}">${block.text}</${tag}>`;
}


function inlineWordDiff(oldBlock, newBlock) {
  const oldWords = oldBlock.text.split(/(\s+)/);
  const newWords = newBlock.text.split(/(\s+)/);
  const lcs = buildWordLCS(oldWords, newWords);


  const parts = [];
  let oi = 0, ni = 0;


  for (const match of lcs) {
    while (oi < match.ai) { parts.push(`<del>${escHtml(oldWords[oi])}</del>`); oi++; }
    while (ni < match.bi) { parts.push(`<ins>${escHtml(newWords[ni])}</ins>`); ni++; }
    parts.push(escHtml(match.val));
    oi = match.ai + 1;
    ni = match.bi + 1;
  }
  while (oi < oldWords.length) { parts.push(`<del>${escHtml(oldWords[oi])}</del>`); oi++; }
  while (ni < newWords.length) { parts.push(`<ins>${escHtml(newWords[ni])}</ins>`); ni++; }


  const tag = newBlock.tag;
  return `<${tag}>${parts.join('')}</${tag}>`;
}


function buildWordLCS(a, b) {
  const m = a.length, n = b.length;
  if (m * n > 1000000) return buildWordLCSGreedy(a, b);
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  const result = [];
  let i = m, j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) { result.unshift({ val: a[i - 1], ai: i - 1, bi: j - 1 }); i--; j--; }
    else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
    else j--;
  }
  return result;
}


function buildWordLCSGreedy(a, b) {
  const result = [];
  let j = 0;
  for (let i = 0; i < a.length && j < b.length; i++) {
    const idx = b.indexOf(a[i], j);
    if (idx !== -1) { result.push({ val: a[i], ai: i, bi: idx }); j = idx + 1; }
  }
  return result;
}


function escHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}


export async function restoreVersion(idx) {
  if (!confirm('Restore this version? Current content will be saved as a new version.')) return;
  await authFetch(`/api/articles/${S.currentArticleId}/restore/${idx}`, { method: 'POST' });
  document.getElementById('history-overlay').classList.add('hidden');
  const { loadArticle } = await import('./article.js');
  loadArticle(S.currentArticleId);
}


export function closeHistory() {
  document.getElementById('history-overlay').classList.add('hidden');
}



