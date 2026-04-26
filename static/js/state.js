/**
 * state.js - Centralised application state with pub/sub.
 */

const _state = {
  sourceKey:      null,   // "compendium" | "ultimate"
  sourceList:     [],     // [{key, label, multi, available}, ...]
  datasetList:    [],     // datasets for current source
  datasetKey:     null,   // composite key e.g. "compendium__rb"
  pokemonList:    [],
  currentIndex:   0,
  currentPokemon: null,
  searchResults:  null,   // null = browse mode
  searchQuery:    "",
  loading:        false,
  error:          null,
};

const _listeners = new Set();

export function onChange(fn) {
  _listeners.add(fn);
  return () => _listeners.delete(fn);
}

export function getState() {
  return { ..._state };
}

export function setState(patch) {
  Object.assign(_state, patch);
  _listeners.forEach(fn => fn({ ..._state }));
}
