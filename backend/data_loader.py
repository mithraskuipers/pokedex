"""
data_loader.py - Handles loading and caching of Pokémon CSV data.

Supports two data sources:
  1. Pokemon_Compendium  - 9 per-generation CSVs (RB, GS, RS, DP, BW, XY, SM, SWSH, SV)
     Columns: No, Name, Type, Abilities, HP, Att, Def, S.Att, S.Def, Spd

  2. Ultimate_Pokemon_Dataset_2026 - single comprehensive CSV
     Columns: pokedex_id, name, genus, generation, type_1, type_2, ..., sprite_url, ...
"""

import os
import csv

# ── Base paths ────────────────────────────────────────────────────────────────

_BASE = os.path.join(os.path.dirname(__file__), "..", "data", "csv")

COMPENDIUM_DIR  = os.path.join(_BASE, "Pokemon_Compendium")
ULTIMATE_DIR    = os.path.join(_BASE, "Ultimate_Pok\u00e9mon_Dataset_2026")
ULTIMATE_FILE   = os.path.join(ULTIMATE_DIR, "pokemon_complete_2025.csv")

# ── Source registry ───────────────────────────────────────────────────────────

SOURCES = {
    "compendium": {
        "label":       "Pok\u00e9mon Compendium",
        "description": "Per-generation CSVs (RB \u2192 SV)",
        "multi":       True,
    },
    "ultimate": {
        "label":       "Ultimate Pok\u00e9mon Dataset 2026",
        "description": "Full 1025-Pok\u00e9mon dataset with sprites & descriptions",
        "multi":       False,
    },
}

# ── Compendium datasets ───────────────────────────────────────────────────────

COMPENDIUM_DATASETS = {
    "rb":   ("pokemon_rb.csv",   "Red / Blue"),
    "gs":   ("pokemon_gs.csv",   "Gold / Silver"),
    "rs":   ("pokemon_rs.csv",   "Ruby / Sapphire"),
    "dp":   ("pokemon_dp.csv",   "Diamond / Pearl"),
    "bw":   ("pokemon_bw.csv",   "Black / White"),
    "xy":   ("pokemon_xy.csv",   "X / Y"),
    "sm":   ("pokemon_sm.csv",   "Sun / Moon"),
    "swsh": ("pokemon_swsh.csv", "Sword / Shield"),
    "sv":   ("pokemon_sv.csv",   "Scarlet / Violet"),
}

# ── In-memory cache ───────────────────────────────────────────────────────────

_cache: dict = {}


# ── Public API ────────────────────────────────────────────────────────────────

def get_sources() -> list:
    """Return all data sources with availability."""
    result = []
    for key, meta in SOURCES.items():
        if meta["multi"]:
            available = any(
                os.path.isfile(os.path.join(COMPENDIUM_DIR, fname))
                for fname, _ in COMPENDIUM_DATASETS.values()
            )
        else:
            available = os.path.isfile(ULTIMATE_FILE)
        result.append({
            "key":         key,
            "label":       meta["label"],
            "description": meta["description"],
            "multi":       meta["multi"],
            "available":   available,
        })
    return result


def get_datasets_for_source(source_key: str) -> list:
    """For a source, return selectable datasets. Ultimate returns one-item list."""
    if source_key == "compendium":
        result = []
        for key, (filename, label) in COMPENDIUM_DATASETS.items():
            path = os.path.join(COMPENDIUM_DIR, filename)
            result.append({
                "key":       f"compendium__{key}",
                "label":     label,
                "available": os.path.isfile(path),
            })
        return result

    if source_key == "ultimate":
        return [{
            "key":       "ultimate__main",
            "label":     "All 1025 Pok\u00e9mon",
            "available": os.path.isfile(ULTIMATE_FILE),
        }]

    raise ValueError(f"Unknown source: '{source_key}'")


def load_dataset(dataset_key: str) -> list:
    """Load and cache a dataset by composite key (source__id)."""
    if dataset_key in _cache:
        return _cache[dataset_key]

    if "__" not in dataset_key:
        raise ValueError(f"Invalid dataset key: '{dataset_key}'")

    source, sub = dataset_key.split("__", 1)

    if source == "compendium":
        data = _load_compendium(sub)
    elif source == "ultimate":
        data = _load_ultimate()
    else:
        raise ValueError(f"Unknown source: '{source}'")

    _cache[dataset_key] = data
    return data


def clear_cache():
    _cache.clear()


# ── Loaders ───────────────────────────────────────────────────────────────────

def _load_compendium(sub_key: str) -> list:
    if sub_key not in COMPENDIUM_DATASETS:
        raise ValueError(f"Unknown compendium dataset: '{sub_key}'")
    filename, _ = COMPENDIUM_DATASETS[sub_key]
    path = os.path.join(COMPENDIUM_DIR, filename)
    if not os.path.isfile(path):
        raise FileNotFoundError(f"CSV not found: {path}")

    pokemon_list = []
    with open(path, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for row in reader:
            entry = {k.strip(): (v.strip() if v else "") for k, v in row.items()}
            pokemon_list.append(_normalise_compendium(entry))
    return pokemon_list


def _load_ultimate() -> list:
    if not os.path.isfile(ULTIMATE_FILE):
        raise FileNotFoundError(f"CSV not found: {ULTIMATE_FILE}")

    pokemon_list = []
    with open(ULTIMATE_FILE, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for row in reader:
            entry = {k.strip(): (v.strip() if v else "") for k, v in row.items()}
            pokemon_list.append(_normalise_ultimate(entry))
    return pokemon_list


# ── Normalisers ───────────────────────────────────────────────────────────────

def _int(val):
    try:
        return int(float(val))
    except (ValueError, TypeError):
        return None

def _float(val):
    try:
        return float(val)
    except (ValueError, TypeError):
        return None


def _normalise_compendium(e: dict) -> dict:
    return {
        "no":           e.get("No", "").lstrip("0") or "0",
        "no_padded":    e.get("No", ""),
        "name":         e.get("Name", ""),
        "type":         e.get("Type", ""),
        "abilities":    e.get("Abilities", ""),
        "hp":           _int(e.get("HP", "")),
        "att":          _int(e.get("Att", "")),
        "def_":         _int(e.get("Def", "")),
        "sp_att":       _int(e.get("S.Att", "")),
        "sp_def":       _int(e.get("S.Def", "")),
        "spd":          _int(e.get("Spd", "")),
        "description":  "",
        "sprite_url":   "",
        "genus":        "",
        "generation":   "",
        "height_m":     None,
        "weight_kg":    None,
        "is_legendary": False,
        "is_mythical":  False,
        "source":       "compendium",
    }


def _normalise_ultimate(e: dict) -> dict:
    t1 = e.get("type_1", "")
    t2 = e.get("type_2", "")
    type_str = f"{t1}, {t2}" if t2 else t1

    abilities = ", ".join(filter(None, [
        e.get("ability_1", ""),
        e.get("ability_2", ""),
        e.get("hidden_ability", ""),
    ]))

    no = e.get("pokedex_id", "0")

    return {
        "no":           no.lstrip("0") or "0",
        "no_padded":    no.zfill(4),
        "name":         e.get("name", "").capitalize(),
        "type":         type_str,
        "abilities":    abilities,
        "hp":           _int(e.get("hp", "")),
        "att":          _int(e.get("attack", "")),
        "def_":         _int(e.get("defense", "")),
        "sp_att":       _int(e.get("sp_attack", "")),
        "sp_def":       _int(e.get("sp_defense", "")),
        "spd":          _int(e.get("speed", "")),
        "description":  e.get("description", ""),
        "sprite_url":   e.get("sprite_url", ""),
        "genus":        e.get("genus", ""),
        "generation":   e.get("generation", ""),
        "height_m":     _float(e.get("height_m", "")),
        "weight_kg":    _float(e.get("weight_kg", "")),
        "is_legendary": e.get("is_legendary", "").lower() == "true",
        "is_mythical":  e.get("is_mythical", "").lower() == "true",
        "source":       "ultimate",
    }
