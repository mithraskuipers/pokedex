/**
 * main.js - Application bootstrap. Wires state, controller, and UI.
 */

import { onChange, getState, setState } from "./state.js";
import {
  loadSources,
  selectSource,
  selectDataset,
  goNext,
  goPrev,
  goToNumber,
  goToIndex,
  runSearch,
  clearSearch,
} from "./controller.js";
import {
  renderPokemon,
  renderSourceSelector,
  renderDatasetSelector,
  renderSearchResults,
} from "./ui.js";

// ── Subscribe to state changes ────────────────────────────────────────────────

onChange(() => {
  renderPokemon();
  renderSourceSelector();
  renderDatasetSelector();
  renderSearchResults(handleResultSelect);
  syncKeypadDisplay();
  const { currentPokemon } = getState();
  if (currentPokemon) speakPokemon(currentPokemon);
});

// ── Source selector ───────────────────────────────────────────────────────────

document.getElementById("source-select")?.addEventListener("change", (e) => {
  selectSource(e.target.value);
});

// ── Dataset (version) selector ────────────────────────────────────────────────

document.getElementById("dataset-select")?.addEventListener("change", (e) => {
  selectDataset(e.target.value);
});

// ── Navigation buttons ────────────────────────────────────────────────────────

document.getElementById("btn-next")?.addEventListener("click", goNext);
document.getElementById("btn-prev")?.addEventListener("click", goPrev);

document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  if (e.key === "ArrowRight" || e.key === "ArrowDown") goNext();
  if (e.key === "ArrowLeft" || e.key === "ArrowUp") goPrev();
});

// ── Keypad ────────────────────────────────────────────────────────────────────

let keypadBuffer = "";

function syncKeypadDisplay() {
  const el = document.getElementById("keypad-display");
  if (el) el.textContent = keypadBuffer || "----";
}

document.querySelectorAll(".keypad-btn[data-digit]").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (keypadBuffer.length < 4) {
      keypadBuffer += btn.dataset.digit;
      syncKeypadDisplay();
    }
  });
});

document.getElementById("keypad-clear")?.addEventListener("click", () => {
  keypadBuffer = "";
  syncKeypadDisplay();
});

document.getElementById("keypad-go")?.addEventListener("click", () => {
  if (!keypadBuffer) return;
  const num = parseInt(keypadBuffer, 10);
  const found = goToNumber(num);
  if (!found) setState({ error: `Pokémon #${num} not found` });
  keypadBuffer = "";
  syncKeypadDisplay();
});

document.getElementById("keypad-backspace")?.addEventListener("click", () => {
  keypadBuffer = keypadBuffer.slice(0, -1);
  syncKeypadDisplay();
});

// ── Search ────────────────────────────────────────────────────────────────────

const searchInput = document.getElementById("search-input");
const searchBtn = document.getElementById("search-btn");
const clearBtn = document.getElementById("search-clear");
let searchDebounce = null;

function doSearch() {
  const q = searchInput?.value.trim();
  if (!q) {
    clearSearch();
    return;
  }
  runSearch(q);
}

searchBtn?.addEventListener("click", doSearch);
searchInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") doSearch();
});
searchInput?.addEventListener("input", () => {
  clearTimeout(searchDebounce);
  const q = searchInput.value.trim();
  if (!q) {
    clearSearch();
    return;
  }
  searchDebounce = setTimeout(doSearch, 400);
});
clearBtn?.addEventListener("click", () => {
  if (searchInput) searchInput.value = "";
  clearSearch();
});

function handleResultSelect(idx) {
  const { searchResults, pokemonList } = getState();
  if (!searchResults) return;
  const picked = searchResults[idx];
  if (!picked) return;
  const mainIdx = pokemonList.findIndex((p) => p.no === picked.no);
  if (mainIdx !== -1) goToIndex(mainIdx);
  else setState({ currentPokemon: picked, searchResults: null });
  if (searchInput) searchInput.value = "";
  clearSearch();
}

// ── Voice / TTS ───────────────────────────────────────────────────────────────

let voiceEnabled = false;
let _lastSpokenNo = null;

const voiceToggleBtn = document.getElementById("voice-toggle");

voiceToggleBtn?.addEventListener("click", () => {
  voiceEnabled = !voiceEnabled;
  voiceToggleBtn.setAttribute("aria-pressed", String(voiceEnabled));
  voiceToggleBtn.classList.toggle("active", voiceEnabled);

  if (voiceEnabled) {
    const { currentPokemon } = getState();
    if (currentPokemon) speakPokemon(currentPokemon, true);
  } else {
    speechSynthesis.cancel();
    _lastSpokenNo = null;
  }
});

function pickVoice() {
  const voices = speechSynthesis.getVoices();
  return (
    voices.find((v) => v.name.includes("Google UK English Male")) ||
    voices.find((v) => v.name.includes("Daniel")) ||
    voices.find((v) => v.lang === "en-GB") ||
    voices.find((v) => v.lang.startsWith("en")) ||
    voices[0]
  );
}

function buildPhrase(p) {
  const types = p.type ? p.type.split(",").map((t) => t.trim()) : [];
  const typeStr = types.join(" and ");
  let phrase = `${p.name}. The ${typeStr} type Pokémon.`;
  if (p.description) phrase += ` ${p.description}`;
  return phrase;
}

function speakPokemon(p, force = false) {
  if (!voiceEnabled) return;
  if (!force && p.no === _lastSpokenNo) return;
  _lastSpokenNo = p.no;

  speechSynthesis.cancel();

  const utter = new SpeechSynthesisUtterance(buildPhrase(p));
  utter.voice = pickVoice();
  utter.rate = 0.88;
  utter.pitch = 1.05;
  utter.volume = 1.0;

  speechSynthesis.speak(utter);
}

// Reload voices when they become available
speechSynthesis.addEventListener("voiceschanged", () => {});

// ── Boot ──────────────────────────────────────────────────────────────────────

loadSources();
