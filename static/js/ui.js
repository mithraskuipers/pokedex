/**
 * ui.js - DOM rendering. Called on every state change.
 */

import { getState } from "./state.js";

const TYPE_COLOURS = {
  normal:"#A8A878",fire:"#F08030",water:"#6890F0",electric:"#F8D030",
  grass:"#78C850",ice:"#98D8D8",fighting:"#C03028",poison:"#A040A0",
  ground:"#E0C068",flying:"#A890F0",psychic:"#F85888",bug:"#A8B820",
  rock:"#B8A038",ghost:"#705898",dragon:"#7038F8",dark:"#705848",
  steel:"#B8B8D0",fairy:"#EE99AC",
};
function typeColor(t) { return TYPE_COLOURS[t?.toLowerCase().trim()] ?? "#888"; }

// ── Source selector ───────────────────────────────────────────────────────────

export function renderSourceSelector() {
  const { sourceList, sourceKey } = getState();
  const sel = document.getElementById("source-select");
  if (!sel) return;
  sel.innerHTML = "";
  sourceList.forEach(s => {
    const opt = document.createElement("option");
    opt.value = s.key;
    opt.textContent = s.label;
    opt.disabled = !s.available;
    if (s.key === sourceKey) opt.selected = true;
    sel.appendChild(opt);
  });
}

// ── Dataset selector ──────────────────────────────────────────────────────────

export function renderDatasetSelector() {
  const { datasetList, datasetKey, sourceKey } = getState();
  const sel  = document.getElementById("dataset-select");
  const row  = document.getElementById("version-row");
  if (!sel || !row) return;

  // Hide version row for Ultimate (single dataset, no choice needed)
  const sourceInfo = getState().sourceList.find(s => s.key === sourceKey);
  if (sourceInfo && !sourceInfo.multi) {
    row.classList.add("hidden");
    return;
  }
  row.classList.remove("hidden");

  sel.innerHTML = "";
  datasetList.forEach(ds => {
    const opt = document.createElement("option");
    opt.value = ds.key;
    opt.textContent = ds.label;
    opt.disabled = !ds.available;
    if (ds.key === datasetKey) opt.selected = true;
    sel.appendChild(opt);
  });
}

// ── Main Pokédex display ──────────────────────────────────────────────────────

export function renderPokemon() {
  const { currentPokemon, pokemonList, currentIndex, loading, error, searchResults } = getState();

  _renderStatus(loading, error);

  if (!currentPokemon) {
    document.getElementById("pokemon-name").textContent    = "---";
    document.getElementById("pokemon-number").textContent  = "#---";
    document.getElementById("type-badges").innerHTML       = "";
    document.getElementById("stat-bars").innerHTML         = "";
    document.getElementById("abilities-text").textContent  = "—";
    document.getElementById("screen-sprite").innerHTML     = _emptyScreen();
    _renderMeta(null);
    _renderDescription(null);
    return;
  }

  const p = currentPokemon;

  document.getElementById("pokemon-number").textContent = `#${String(p.no).padStart(4,"0")}`;
  document.getElementById("pokemon-name").textContent   = p.name;

  // Types
  const types = p.type ? p.type.split(",").map(t=>t.trim()).filter(Boolean) : [];
  document.getElementById("type-badges").innerHTML = types.map(t =>
    `<span class="type-badge" style="background:${typeColor(t)}">${t}</span>`
  ).join("");

  document.getElementById("abilities-text").textContent = p.abilities || "—";

  _renderStats(p);
  _renderSprite(p);
  _renderMeta(p);
  _renderDescription(p);

  // Navigation counter
  const total      = searchResults ? searchResults.length : pokemonList.length;
  const displayIdx = searchResults
    ? searchResults.findIndex(sp => sp.no === p.no) + 1
    : currentIndex + 1;
  document.getElementById("nav-counter").textContent = `${displayIdx} / ${total}`;
}

function _renderStatus(loading, error) {
  const el = document.getElementById("status-bar");
  if (!el) return;
  if (loading) { el.textContent = "Loading…"; el.className = "status-bar loading"; }
  else if (error) { el.textContent = `⚠ ${error}`; el.className = "status-bar error"; }
  else { el.textContent = ""; el.className = "status-bar"; }
}

function _renderStats(p) {
  const container = document.getElementById("stat-bars");
  const stats = [
    { label:"HP",     value:p.hp,     max:255 },
    { label:"ATT",    value:p.att,    max:190 },
    { label:"DEF",    value:p.def_,   max:230 },
    { label:"SP.ATT", value:p.sp_att, max:194 },
    { label:"SP.DEF", value:p.sp_def, max:230 },
    { label:"SPD",    value:p.spd,    max:200 },
  ];
  container.innerHTML = stats.map(s => {
    const val = s.value ?? "—";
    const pct = s.value != null ? Math.min(100,(s.value/s.max)*100).toFixed(1) : 0;
    const hue = s.value != null ? Math.round((s.value/s.max)*120) : 0;
    return `<div class="stat-row">
      <span class="stat-label">${s.label}</span>
      <div class="stat-bar-bg"><div class="stat-bar-fill" style="width:${pct}%;background:hsl(${hue},70%,45%)"></div></div>
      <span class="stat-value">${val}</span>
    </div>`;
  }).join("");
}

function _renderSprite(p) {
  const screen = document.getElementById("screen-sprite");
  if (p.sprite_url) {
    const img = document.createElement("img");
    img.src = p.sprite_url;
    img.alt = p.name;
    img.className = "pokemon-sprite";
    img.addEventListener("error", () => { screen.innerHTML = _pokeballHTML(p); });
    screen.innerHTML = "";
    screen.appendChild(img);
  } else {
    screen.innerHTML = _pokeballHTML(p);
  }
}

function _pokeballHTML(p) {
  const types = p.type ? p.type.split(",").map(t=>t.trim()) : ["normal"];
  const c1 = typeColor(types[0]);
  const c2 = typeColor(types[1] ?? types[0]);
  return `<div class="sprite-placeholder" style="background:radial-gradient(circle at 40% 35%,${c1}55,${c2}33)">
    <div class="sprite-pokeball">
      <div class="pb-top" style="background:${c1}"></div>
      <div class="pb-band"></div>
      <div class="pb-bottom"></div>
      <div class="pb-button"></div>
    </div>
  </div>`;
}

function _emptyScreen() {
  return `<div class="sprite-placeholder empty"><span>?</span></div>`;
}

function _renderMeta(p) {
  const el = document.getElementById("pokemon-meta");
  if (!el) return;
  if (!p || p.source !== "ultimate") { el.innerHTML = ""; return; }
  const parts = [];
  if (p.genus)      parts.push(`<span class="meta-item"><span class="meta-lbl">GENUS</span> ${p.genus}</span>`);
  if (p.generation) parts.push(`<span class="meta-item"><span class="meta-lbl">GEN</span> ${p.generation}</span>`);
  if (p.height_m)   parts.push(`<span class="meta-item"><span class="meta-lbl">HT</span> ${p.height_m}m</span>`);
  if (p.weight_kg)  parts.push(`<span class="meta-item"><span class="meta-lbl">WT</span> ${p.weight_kg}kg</span>`);
  if (p.is_legendary) parts.push(`<span class="meta-badge legendary">LEGENDARY</span>`);
  if (p.is_mythical)  parts.push(`<span class="meta-badge mythical">MYTHICAL</span>`);
  el.innerHTML = parts.join("");
}

function _renderDescription(p) {
  const el = document.getElementById("pokemon-description");
  if (!el) return;
  if (!p || !p.description) { el.textContent = ""; el.classList.remove("visible"); return; }
  el.textContent = p.description;
  el.classList.add("visible");
}

// ── Search results ────────────────────────────────────────────────────────────

export function renderSearchResults(onSelect) {
  const { searchResults, searchQuery } = getState();
  const container = document.getElementById("search-results");
  if (!container) return;

  if (!searchResults) { container.innerHTML = ""; container.classList.remove("visible"); return; }
  container.classList.add("visible");

  if (searchResults.length === 0) {
    container.innerHTML = `<div class="no-results">No Pokémon found for "<em>${searchQuery}</em>"</div>`;
    return;
  }

  container.innerHTML = searchResults.slice(0,30).map((p,i) => {
    const types = p.type ? p.type.split(",").map(t=>t.trim()) : [];
    const badges = types.map(t=>`<span class="mini-badge" style="background:${typeColor(t)}">${t}</span>`).join("");
    return `<div class="result-item" data-idx="${i}">
      <span class="result-no">#${String(p.no).padStart(4,"0")}</span>
      <span class="result-name">${p.name}</span>
      <span class="result-types">${badges}</span>
    </div>`;
  }).join("");

  container.querySelectorAll(".result-item").forEach(el => {
    el.addEventListener("click", () => onSelect(parseInt(el.dataset.idx)));
  });
}
