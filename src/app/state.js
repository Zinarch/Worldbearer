// Shared mutable state — all modules import and access/mutate this object
export const S = {
  currentWorldId: null,
  currentArticleId: null,
  allArticles: [],
  gmMode: false,
  editorDirty: false,
  activeTag: null
};


// Registry for module-level state reset functions called on world switch
const resetCallbacks = [];
export function onWorldSwitch(fn) { resetCallbacks.push(fn); }
export function resetWorldState() {
  S.allArticles = [];
  S.currentArticleId = null;
  S.activeTag = null;
  resetCallbacks.forEach(fn => fn());
}


const playerMatch = window.location.pathname.match(/^\/player\/(.+)/);
export const playerMode = !!playerMatch;
export const playerWorldId = playerMatch ? playerMatch[1] : null;



