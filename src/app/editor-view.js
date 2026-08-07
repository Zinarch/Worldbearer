import { S, playerMode } from './state.js';
import { authFetch } from './auth.js';
import { navigate, showView } from './router.js';
import { escapeHtml } from './utils.js';


export const SIDEBAR_FIELDS = {
  City: [['Population','edit-city-population'],['Ruler','edit-city-ruler'],['Nation','edit-city-nation'],['Noble Houses','edit-city-noble-houses'],['Religion','edit-city-religion'],['Exports','edit-city-exports'],['Founded','edit-city-founded']],
  Nation: [['Capital','edit-nation-capital'],['Population','edit-nation-population'],['Government','edit-nation-government'],['Ruler','edit-nation-ruler'],['Religion','edit-nation-religion'],['Language','edit-nation-language'],['Founded','edit-nation-founded']],
  Faction: [['Leader','edit-faction-leader'],['Headquarters','edit-faction-headquarters'],['Type','edit-faction-type'],['Members','edit-faction-members'],['Goals','edit-faction-goals'],['Founded','edit-faction-founded']],
  Continent: [['Area','edit-continent-area'],['Population','edit-continent-population'],['Climate','edit-continent-climate'],['Nations','edit-continent-nations'],['Notable Landmarks','edit-continent-landmarks']],
  Character: [['Race','edit-character-race'],['Class','edit-character-class'],['Age','edit-character-age'],['Title','edit-character-title'],['Affiliation','edit-character-affiliation'],['Status','edit-character-status']],
  Creature: [['Type','edit-creature-type'],['AC','edit-creature-ac'],['HP','edit-creature-hp'],['Speed','edit-creature-speed'],['STR','edit-creature-str'],['DEX','edit-creature-dex'],['CON','edit-creature-con'],['INT','edit-creature-int'],['WIS','edit-creature-wis'],['CHA','edit-creature-cha'],['Skills','edit-creature-skills'],['Senses','edit-creature-senses'],['Languages','edit-creature-languages'],['CR','edit-creature-cr']],
  Item: [['Type','edit-item-type'],['Rarity','edit-item-rarity'],['Owner','edit-item-owner'],['Origin','edit-item-origin'],['Properties','edit-item-properties']],
  Event: [['Date','edit-event-date'],['Location','edit-event-location'],['Participants','edit-event-participants'],['Outcome','edit-event-outcome'],['Type','edit-event-type']],
  Lore: [['Type','edit-lore-type'],['Origin','edit-lore-origin'],['Era','edit-lore-era'],['Related To','edit-lore-related']],
  Species: [['Type','edit-species-type'],['Habitat','edit-species-habitat'],['Lifespan','edit-species-lifespan'],['Diet','edit-species-diet'],['Size','edit-species-size'],['Intelligence','edit-species-intelligence']],
  Spell: [['Level','edit-spell-level'],['School','edit-spell-school'],['Casting Time','edit-spell-casting'],['Range','edit-spell-range'],['Components','edit-spell-components'],['Duration','edit-spell-duration']],
  Language: [['Family','edit-language-family'],['Script','edit-language-script'],['Speakers','edit-language-speakers'],['Region','edit-language-region']],
  Vehicle: [['Type','edit-vehicle-type'],['Speed','edit-vehicle-speed'],['Capacity','edit-vehicle-capacity'],['Crew','edit-vehicle-crew'],['Cost','edit-vehicle-cost']],
  Religion: [['Deity','edit-religion-deity'],['Domains','edit-religion-domains'],['Symbol','edit-religion-symbol'],['Followers','edit-religion-followers'],['Alignment','edit-religion-alignment']],
  Material: [['Type','edit-material-type'],['Rarity','edit-material-rarity'],['Origin','edit-material-origin'],['Properties','edit-material-properties'],['Value','edit-material-value']]
};


export const ARTICLE_TEMPLATES = {
  City: '<h2>History</h2><h3>Founding</h3><p></p><h3>Key Events</h3><p></p><h2>Districts</h2><p></p><h2>Notable NPCs</h2><p></p><h2>Economy & Trade</h2><p></p><h2>Defenses</h2><p></p>',
  Nation: '<h2>History</h2><p></p><h2>Government</h2><p></p><h2>Military</h2><p></p><h2>Culture & Religion</h2><p></p><h2>Geography</h2><p></p>',
  Character: '<h2>Background</h2><p></p><h2>Personality</h2><p></p><h2>Goals & Motivations</h2><p></p><h2>Relationships</h2><p></p><h2>Notes</h2><p></p>',
  Creature: '<h2>Traits</h2><p></p><h2>Actions</h2><p></p><h2>Reactions</h2><p></p><h2>Legendary Actions</h2><p></p>',
  Faction: '<h2>History</h2><p></p><h2>Goals</h2><p></p><h2>Structure & Ranks</h2><p></p><h2>Notable Members</h2><p></p><h2>Resources</h2><p></p>',
  Continent: '<h2>Geography</h2><p></p><h2>Climate</h2><p></p><h2>Nations</h2><p></p><h2>History</h2><p></p><h2>Notable Landmarks</h2><p></p>',
  Item: '<h2>Description</h2><p></p><h2>History</h2><p></p><h2>Properties</h2><p></p><h2>Current Location</h2><p></p>',
  Event: '<h2>Overview</h2><p></p><h2>Causes</h2><p></p><h2>Key Participants</h2><p></p><h2>Aftermath</h2><p></p>',
  Lore: '<h2>Overview</h2><p></p><h2>Origins</h2><p></p><h2>Significance</h2><p></p><h2>Related Lore</h2><p></p>',
  Species: '<h2>Description</h2><p></p><h2>Biology</h2><p></p><h2>Society & Culture</h2><p></p><h2>Habitat</h2><p></p><h2>Notable Members</h2><p></p>',
  Spell: '<h2>Description</h2><p></p><h2>At Higher Levels</h2><p></p><h2>Notes</h2><p></p>',
  Language: '<h2>Overview</h2><p></p><h2>Phonology</h2><p></p><h2>Common Phrases</h2><p></p><h2>History</h2><p></p>',
  Vehicle: '<h2>Description</h2><p></p><h2>Capabilities</h2><p></p><h2>History</h2><p></p><h2>Notable Examples</h2><p></p>',
  Religion: '<h2>Beliefs</h2><p></p><h2>Practices & Rituals</h2><p></p><h2>History</h2><p></p><h2>Holy Sites</h2><p></p><h2>Relations</h2><p></p>',
  Material: '<h2>Description</h2><p></p><h2>Properties</h2><p></p><h2>Uses</h2><p></p><h2>Sources</h2><p></p>',
};


export function applyTemplate() {
  const cat = document.getElementById('edit-category').value;
  const template = ARTICLE_TEMPLATES[cat];
  if (!template) return;
  const current = window.WorldBearerEditor.getHTML();
  if (current && current !== '<p></p>' && !confirm('Replace current content with template?')) return;
  window.WorldBearerEditor.setContent(template);
}


function initRichEditor(content) {
  window.WorldBearerEditor.destroyEditor();
  const textarea = document.getElementById('edit-content');
  window.WorldBearerEditor.initEditor(textarea, { content, articles: S.allArticles });
  S.editorDirty = false;
  const checkDirty = () => { S.editorDirty = true; document.getElementById('edit-title').removeEventListener('input', checkDirty); };
  document.getElementById('edit-title').addEventListener('input', checkDirty);
  document.getElementById('article-form').addEventListener('input', () => { S.editorDirty = true; }, { once: true });
}


export function showEditor() {
  if (playerMode) return;
  document.getElementById('editor-heading').textContent = 'New Article';
  document.getElementById('article-form').reset();
  document.getElementById('edit-id').value = '';
  document.getElementById('edit-tags').value = '';
  document.getElementById('edit-image-preview').classList.add('hidden');
  Object.values(SIDEBAR_FIELDS).flat().forEach(([, id]) => document.getElementById(id).value = '');
  updateFactionField();
  showView('editor');
  initRichEditor('');
  document.getElementById('view-editor').classList.remove('loading');
}


export async function editArticle() {
  if (playerMode) return;
  const article = await fetch('/api/articles/' + S.currentArticleId).then(r => r.json());
  document.getElementById('editor-heading').textContent = 'Edit Article';
  document.getElementById('edit-id').value = article.id;
  document.getElementById('edit-title').value = article.title;
  document.getElementById('edit-category').value = article.category;
  document.getElementById('edit-tags').value = (article.tags || []).join(', ');
  document.getElementById('edit-gm-only').checked = article.gmOnly || false;
  updateFactionField();
  document.getElementById('edit-faction').value = article.factionId || '';
  document.getElementById('edit-nation').value = article.nationId || '';
  document.getElementById('edit-continent').value = article.continentId || '';


  const sidebarText = article.sidebar ? Object.entries(article.sidebar).map(([k, v]) => `${k}: ${v}`).join('\n') : '';
  document.getElementById('edit-sidebar').value = sidebarText;


  if (SIDEBAR_FIELDS[article.category] && article.sidebar) {
    SIDEBAR_FIELDS[article.category].forEach(([key, id]) => {
      document.getElementById(id).value = article.sidebar[key] || '';
    });
  }


  const preview = document.getElementById('edit-image-preview');
  if (article.image) { preview.src = article.image; preview.classList.remove('hidden'); }
  else { preview.classList.add('hidden'); }
  showView('editor');
  initRichEditor(article.contentHtml || '');
  document.getElementById('view-editor').classList.remove('loading');
}


let saving = false;


export async function saveArticle(e) {
  e.preventDefault();


  // Prevent double-click / concurrent saves
  if (saving) return;


  const title = document.getElementById('edit-title').value.trim();
  if (!title) {
    alert('Title is required.');
    document.getElementById('edit-title').focus();
    return;
  }


  saving = true;
  const saveBtn = document.querySelector('#article-form button[type="submit"]');
  if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Saving...'; }


  try {
    let imageUrl = '';
    const fileInput = document.getElementById('edit-image');
    if (fileInput.files.length) {
      const formData = new FormData();
      formData.append('image', fileInput.files[0]);
      const uploadRes = await authFetch('/api/upload', { method: 'POST', body: formData });
      const uploadData = await uploadRes.json();
      imageUrl = uploadData.url || '';
    }


    const category = document.getElementById('edit-category').value;
    const sidebar = {};
    if (SIDEBAR_FIELDS[category]) {
      SIDEBAR_FIELDS[category].forEach(([key, id]) => {
        const val = document.getElementById(id).value.trim();
        if (val) sidebar[key] = val;
      });
    } else {
      const sidebarText = document.getElementById('edit-sidebar').value;
      sidebarText.split('\n').forEach(line => {
        const idx = line.indexOf(':');
        if (idx > 0) sidebar[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      });
    }


    const data = {
      worldId: S.currentWorldId,
      title,
      category,
      contentHtml: window.WorldBearerEditor.getHTML(),
      sidebar,
      tags: document.getElementById('edit-tags').value.split(',').map(t => t.trim()).filter(Boolean),
      gmOnly: document.getElementById('edit-gm-only').checked,
      factionId: category === 'Character' ? document.getElementById('edit-faction').value : '',
      nationId: (category === 'City' || category === 'Faction') ? document.getElementById('edit-nation').value : '',
      continentId: category === 'Nation' ? document.getElementById('edit-continent').value : ''
    };
    if (imageUrl) data.image = imageUrl;


    S.editorDirty = false;
    const editId = document.getElementById('edit-id').value;
    if (editId) {
      await authFetch('/api/articles/' + editId, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      navigate('article', editId);
    } else {
      const res = await authFetch('/api/articles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const created = await res.json();
      navigate('article', created.id);
    }
  } catch (err) {
    S.editorDirty = true;
    alert('Save failed: ' + err.message);
  } finally {
    saving = false;
    if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Save'; }
  }
}


export function cancelEdit() {
  if (S.editorDirty && !confirm('You have unsaved changes. Discard?')) return;
  S.editorDirty = false;
  window.WorldBearerEditor.destroyEditor();
  if (S.currentArticleId) navigate('article', S.currentArticleId);
  else navigate('world', S.currentWorldId);
}


export async function deleteArticle() {
  if (playerMode) return;
  if (!confirm('Delete this article?')) return;
  try {
    await authFetch('/api/articles/' + S.currentArticleId, { method: 'DELETE' });
    navigate('world', S.currentWorldId);
  } catch (err) {
    alert('Delete failed: ' + err.message);
  }
}


export function updateFactionField() {
  const cat = document.getElementById('edit-category').value;
  const factionField = document.getElementById('faction-field');
  const nationField = document.getElementById('nation-field');
  const continentField = document.getElementById('continent-field');


  const sidebarCategories = ['city','nation','faction','continent','character','creature','item','event','lore','species','spell','language','vehicle','religion','material'];
  const genericFields = document.getElementById('generic-sidebar-fields');
  const catLower = cat.toLowerCase();
  let hasCustomFields = false;
  sidebarCategories.forEach(c => {
    const el = document.getElementById(c + '-sidebar-fields');
    if (c === catLower) { el.classList.remove('hidden'); hasCustomFields = true; }
    else el.classList.add('hidden');
  });
  if (hasCustomFields) genericFields.classList.add('hidden');
  else genericFields.classList.remove('hidden');


  if (cat === 'Character') {
    const factions = S.allArticles.filter(a => a.category === 'Faction');
    document.getElementById('edit-faction').innerHTML = '<option value="">None (Independent)</option>' +
      factions.map(f => `<option value="${f.id}">${escapeHtml(f.title)}</option>`).join('');
    factionField.classList.remove('hidden');
  } else { factionField.classList.add('hidden'); }


  if (cat === 'City' || cat === 'Faction') {
    const nations = S.allArticles.filter(a => a.category === 'Nation');
    document.getElementById('edit-nation').innerHTML = '<option value="">None</option>' +
      nations.map(n => `<option value="${n.id}">${escapeHtml(n.title)}</option>`).join('');
    nationField.classList.remove('hidden');
  } else { nationField.classList.add('hidden'); }


  if (cat === 'Nation') {
    const continents = S.allArticles.filter(a => a.category === 'Continent');
    document.getElementById('edit-continent').innerHTML = '<option value="">None</option>' +
      continents.map(c => `<option value="${c.id}">${escapeHtml(c.title)}</option>`).join('');
    continentField.classList.remove('hidden');
  } else { continentField.classList.add('hidden'); }
}



