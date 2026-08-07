import { S } from './state.js';
import { authFetch } from './auth.js';
import { updateFactionField, ARTICLE_TEMPLATES } from './editor-view.js';
import { createWorld } from './world.js';


export function initEventListeners() {
  // Category change → update fields + auto-apply template
  document.getElementById('edit-category').addEventListener('change', () => {
    updateFactionField();
    if (!document.getElementById('edit-id').value) {
      const current = window.WorldBearerEditor ? window.WorldBearerEditor.getHTML() : '';
      if (!current || current === '<p></p>') {
        const template = ARTICLE_TEMPLATES[document.getElementById('edit-category').value];
        if (template) window.WorldBearerEditor.setContent(template);
      }
    }
  });


  // Image preview in editor
  document.getElementById('edit-image').addEventListener('change', function() {
    const preview = document.getElementById('edit-image-preview');
    if (this.files.length) { preview.src = URL.createObjectURL(this.files[0]); preview.classList.remove('hidden'); }
  });


  // Enter key to create world
  document.getElementById('new-world-name').addEventListener('keydown', e => {
    if (e.key === 'Enter') createWorld();
  });


  // World image upload
  document.getElementById('world-image-upload').addEventListener('change', async function() {
    if (!this.files.length || !S.currentWorldId) return;
    try {
      const formData = new FormData();
      formData.append('image', this.files[0]);
      const res = await authFetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.url) {
        await fetch('/api/worlds/' + S.currentWorldId, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: data.url }) });
        const img = document.getElementById('world-image');
        img.src = data.url;
        img.classList.remove('hidden');
      }
    } catch (err) {
      alert('Image upload failed: ' + err.message);
    } finally {
      this.value = '';
    }
  });


  // Insert image into editor content
  document.getElementById('edit-content-image').addEventListener('change', async function() {
    if (!this.files.length) return;
    try {
      const formData = new FormData();
      formData.append('image', this.files[0]);
      const res = await authFetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.url && window.WorldBearerEditor) {
        window.WorldBearerEditor.setContent(window.WorldBearerEditor.getHTML() + `<img src="${data.url}">`);
      }
    } catch (err) {
      alert('Image upload failed: ' + err.message);
    } finally {
      this.value = '';
    }
  });


  // Unsaved changes warning
  window.addEventListener('beforeunload', (e) => {
    if (S.editorDirty) { e.preventDefault(); e.returnValue = ''; }
  });


  // Mark editor dirty from Tiptap
  window.markEditorDirty = () => { S.editorDirty = true; };
}



