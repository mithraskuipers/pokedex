/**
 * controller.js - Business logic connecting API ↔ state.
 */

import { fetchSources, fetchDatasetsForSource, fetchPokemonList, searchPokemon } from "./api.js";
import { setState, getState } from "./state.js";

/** Boot: load sources, auto-select first available. */
export async function loadSources() {
  try {
    const sources = await fetchSources();
    setState({ sourceList: sources });
    const first = sources.find(s => s.available);
    if (first) await selectSource(first.key);
  } catch (e) {
    setState({ error: e.message });
  }
}

/** Switch data source (e.g. compendium → ultimate). */
export async function selectSource(sourceKey) {
  setState({ loading: true, error: null, searchResults: null, searchQuery: "" });
  try {
    const datasets = await fetchDatasetsForSource(sourceKey);
    setState({ sourceKey, datasetList: datasets, loading: false });
    const first = datasets.find(d => d.available);
    if (first) await selectDataset(first.key);
  } catch (e) {
    setState({ loading: false, error: e.message });
  }
}

/** Switch dataset within the current source. */
export async function selectDataset(datasetKey) {
  setState({ loading: true, error: null, searchResults: null, searchQuery: "" });
  try {
    const list = await fetchPokemonList(datasetKey);
    setState({
      datasetKey,
      pokemonList: list,
      currentIndex: 0,
      currentPokemon: list[0] ?? null,
      loading: false,
    });
  } catch (e) {
    setState({ loading: false, error: e.message });
  }
}

export function goToIndex(idx) {
  const { pokemonList } = getState();
  if (!pokemonList.length) return;
  const i = Math.max(0, Math.min(idx, pokemonList.length - 1));
  setState({ currentIndex: i, currentPokemon: pokemonList[i], searchResults: null });
}

export function goNext() { const { currentIndex } = getState(); goToIndex(currentIndex + 1); }
export function goPrev() { const { currentIndex } = getState(); goToIndex(currentIndex - 1); }

export function goToNumber(no) {
  const { pokemonList } = getState();
  const idx = pokemonList.findIndex(p => parseInt(p.no) === parseInt(no));
  if (idx !== -1) { goToIndex(idx); return true; }
  return false;
}

export async function runSearch(query) {
  const { datasetKey } = getState();
  if (!datasetKey) return;
  setState({ loading: true, searchQuery: query });
  try {
    const results = await searchPokemon(datasetKey, query);
    setState({ searchResults: results, currentPokemon: results[0] ?? null, loading: false });
  } catch (e) {
    setState({ loading: false, error: e.message });
  }
}

export function clearSearch() {
  const { pokemonList, currentIndex } = getState();
  setState({ searchResults: null, searchQuery: "", currentPokemon: pokemonList[currentIndex] ?? null });
}
