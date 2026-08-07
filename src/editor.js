import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { WikiLink } from './extensions/wiki-link.js';
import { SecretBlock } from './extensions/secret-block.js';


let editor = null;
let autocompleteEl = null;
let articles = [];


function createToolbar(container) {
  const toolbar = document.createElement('div');
  toolbar.className = 'editor-toolbar';
  toolbar.innerHTML = `
    <button type="button" data-cmd="bold" title="Bold (Ctrl+B)"><b>B</b></button>
    <button type="button" data-cmd="italic" title="Italic (Ctrl+I)"><i>I</i></button>
    <span class="toolbar-sep"></span>
    <button type="button" data-cmd="h2" title="Heading 2">H2</button>
    <button type="button" data-cmd="h3" title="Heading 3">H3</button>
    <span class="toolbar-sep"></span>
    <button type="button" data-cmd="bulletList" title="Bullet List">•─</button>
    <button type="button" data-cmd="orderedList" title="Numbered List">1.</button>
    <span class="toolbar-sep"></span>
    <button type="button" data-cmd="blockquote" title="Quote">❝</button>
    <button type="button" data-cmd="link" title="Link">🔗</button>
    <button type="button" data-cmd="image" title="Image">🖼</button>
    <button type="button" data-cmd="wikiLink" title="Wiki Link [[]]">⟦⟧</button>
    <button type="button" data-cmd="secret" title="GM Secret Block">🔮</button>
  `;
  container.prepend(toolbar);


  toolbar.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    e.preventDefault();
    const cmd = btn.dataset.cmd;
    switch (cmd) {
      case 'bold': editor.chain().focus().toggleBold().run(); break;
      case 'italic': editor.chain().focus().toggleItalic().run(); break;
      case 'h2': editor.chain().focus().toggleHeading({ level: 2 }).run(); break;
      case 'h3': editor.chain().focus().toggleHeading({ level: 3 }).run(); break;
      case 'bulletList': editor.chain().focus().toggleBulletList().run(); break;
      case 'orderedList': editor.chain().focus().toggleOrderedList().run(); break;
      case 'blockquote': editor.chain().focus().toggleBlockquote().run(); break;
      case 'link':
        const url = prompt('URL:');
        if (url) editor.chain().focus().setLink({ href: url }).run();
        break;
      case 'image':
        document.getElementById('edit-content-image')?.click();
        break;
      case 'wikiLink':
        showWikiLinkAutocomplete();
        break;
      case 'secret':
        editor.chain().focus().toggleSecretBlock().run();
        break;
    }
  });
}


function showWikiLinkAutocomplete() {
  if (!autocompleteEl) {
    autocompleteEl = document.createElement('div');
    autocompleteEl.className = 'wiki-autocomplete hidden';
    autocompleteEl.innerHTML = '<input type="text" placeholder="Search articles..." id="wiki-link-search"><div class="wiki-autocomplete-results"></div>';
    document.querySelector('.editor-wrap').appendChild(autocompleteEl);
  }
  autocompleteEl.classList.remove('hidden');
  const input = document.getElementById('wiki-link-search');
  input.value = '';
  input.focus();
  renderWikiResults('');


  input.oninput = () => renderWikiResults(input.value);
  input.onkeydown = (e) => {
    if (e.key === 'Escape') autocompleteEl.classList.add('hidden');
  };
}


function renderWikiResults(query) {
  const results = autocompleteEl.querySelector('.wiki-autocomplete-results');
  const filtered = query
    ? articles.filter(a => a.title.toLowerCase().includes(query.toLowerCase()))
    : articles.slice(0, 20);
  results.innerHTML = filtered.map(a =>
    `<div class="wiki-autocomplete-item" data-id="${a.id}" data-title="${a.title}">${a.title} <small>${a.category}</small></div>`
  ).join('') || '<div class="wiki-autocomplete-item">No articles found</div>';


  results.onclick = (e) => {
    const item = e.target.closest('.wiki-autocomplete-item');
    if (!item || !item.dataset.id) return;
    editor.chain().focus().insertContent({
      type: 'wikiLink',
      attrs: { title: item.dataset.title, articleId: item.dataset.id }
    }).run();
    autocompleteEl.classList.add('hidden');
  };
}


function initEditor(element, options = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'editor-wrap';
  element.parentNode.insertBefore(wrap, element);
  element.style.display = 'none';
  wrap.appendChild(element);


  const editorEl = document.createElement('div');
  editorEl.className = 'tiptap-editor';
  wrap.appendChild(editorEl);


  createToolbar(wrap);


  editor = new Editor({
    element: editorEl,
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false }),
      Image,
      Placeholder.configure({ placeholder: 'Start writing...' }),
      WikiLink,
      SecretBlock
    ],
    content: options.content || '',
    onUpdate: ({ editor }) => {
      const text = editor.getText();
      const words = text.split(/\s+/).filter(Boolean).length;
      const counter = wrap.querySelector('.editor-word-count');
      if (counter) counter.textContent = `${words} words`;
      if (window.markEditorDirty) window.markEditorDirty();
    }
  });


  const counter = document.createElement('div');
  counter.className = 'editor-word-count';
  const initWords = (options.content || '').replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;
  counter.textContent = `${initWords} words`;
  wrap.appendChild(counter);


  editor.wikiLinkHandler = showWikiLinkAutocomplete;
  articles = options.articles || [];


  return editor;
}


function destroyEditor() {
  if (editor) {
    editor.destroy();
    editor = null;
  }
  const wrap = document.querySelector('.editor-wrap');
  if (wrap) {
    const textarea = wrap.querySelector('textarea');
    if (textarea) {
      textarea.style.display = '';
      wrap.parentNode.insertBefore(textarea, wrap);
    }
    wrap.remove();
  }
}


function getHTML() {
  return editor ? editor.getHTML() : '';
}


function setContent(html) {
  if (editor) editor.commands.setContent(html);
}


function setArticles(list) {
  articles = list;
}


// Expose globally for the SPA
window.WorldBearerEditor = { initEditor, destroyEditor, getHTML, setContent, setArticles };





