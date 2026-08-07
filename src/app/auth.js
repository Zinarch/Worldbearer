import { S, playerMode } from './state.js';


function getWorldToken(worldId) { return sessionStorage.getItem('wt_' + worldId); }
export function setWorldToken(worldId, token) { sessionStorage.setItem('wt_' + worldId, token); }


function authHeaders() {
  const token = S.currentWorldId ? getWorldToken(S.currentWorldId) : null;
  const headers = {};
  if (S.currentWorldId) headers['x-world-id'] = S.currentWorldId;
  if (token) headers['x-world-token'] = token;
  return headers;
}


/**
 * Wrapper around fetch that adds auth headers and handles common error cases.
 * On non-ok responses (except 401 which triggers re-auth), throws an error
 * so callers can handle it in a catch block.
 */
export async function authFetch(url, opts = {}) {
  opts.headers = { ...opts.headers, ...authHeaders() };
  let res;
  try {
    res = await fetch(url, opts);
  } catch (err) {
    console.error('Network error:', err);
    throw new Error('Connection error. Please check the server.');
  }
  if (res.status === 401) {
    sessionStorage.removeItem('wt_' + S.currentWorldId);
    alert('Session expired. Please re-enter password.');
    checkWorldAuth(S.currentWorldId);
    throw new Error('Unauthorized');
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body.error) message = body.error;
    } catch (_) { /* no JSON body */ }
    throw new Error(message);
  }
  return res;
}


let pendingWorldId = null;


export async function checkWorldAuth(worldId) {
  if (playerMode) return true;
  const res = await fetch(`/api/worlds/${worldId}/locked`);
  const { locked } = await res.json();
  if (!locked) return true;
  if (getWorldToken(worldId)) return true;
  pendingWorldId = worldId;
  document.getElementById('password-overlay').classList.remove('hidden');
  document.getElementById('password-input').value = '';
  document.getElementById('password-error').classList.add('hidden');
  document.getElementById('password-input').focus();
  return false;
}


export async function submitPassword() {
  const pw = document.getElementById('password-input').value;
  const res = await fetch(`/api/worlds/${pendingWorldId}/auth`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw })
  });
  if (!res.ok) {
    document.getElementById('password-error').textContent = 'Wrong password';
    document.getElementById('password-error').classList.remove('hidden');
    return;
  }
  const { token } = await res.json();
  setWorldToken(pendingWorldId, token);
  document.getElementById('password-overlay').classList.add('hidden');
  window.navigate('world', pendingWorldId);
}



