/**
 * api.js - Thin client for the Pokédex backend API.
 */

const BASE = "";

export async function fetchSources() {
  const res = await fetch(`${BASE}/api/sources`);
  if (!res.ok) throw new Error("Failed to load sources");
  return res.json();
}

export async function fetchDatasetsForSource(sourceKey) {
  const res = await fetch(`${BASE}/api/sources/${sourceKey}/datasets`);
  if (!res.ok) throw new Error(`Failed to load datasets for source: ${sourceKey}`);
  return res.json();
}

export async function fetchPokemonList(datasetKey) {
  const res = await fetch(`${BASE}/api/pokemon/${datasetKey}`);
  if (!res.ok) throw new Error(`Failed to load dataset: ${datasetKey}`);
  return res.json();
}

export async function fetchPokemonByNumber(datasetKey, number) {
  const res = await fetch(`${BASE}/api/pokemon/${datasetKey}/${number}`);
  if (!res.ok) return null;
  return res.json();
}

export async function searchPokemon(datasetKey, query, limit = 50) {
  const params = new URLSearchParams({ q: query, limit });
  const res = await fetch(`${BASE}/api/search/${datasetKey}?${params}`);
  if (!res.ok) throw new Error("Search failed");
  return res.json();
}
