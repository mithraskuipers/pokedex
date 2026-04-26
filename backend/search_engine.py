"""
search_engine.py - Smart search over a Pokémon dataset.

Supports:
  - Name prefix / substring match
  - Pokédex number (exact / prefix)
  - Type filter  (e.g. "fire", "fire flying")
  - Ability substring match
  - Stat comparisons: hp>50, att>=80, spd<60, def=45
  - Combined free-text query mixing any of the above
"""

import re
from backend.data_loader import load_dataset

# Map user-facing stat aliases to internal dict keys
STAT_ALIASES = {
    "hp":    "hp",
    "att":   "att",
    "atk":   "att",
    "attack": "att",
    "def":   "def_",
    "defense": "def_",
    "defence": "def_",
    "sp.att":  "sp_att",
    "sp.atk":  "sp_att",
    "s.att":   "sp_att",
    "spatt":   "sp_att",
    "spatk":   "sp_att",
    "sp.def":  "sp_def",
    "s.def":   "sp_def",
    "spdef":   "sp_def",
    "spd":     "spd",
    "speed":   "spd",
}

_STAT_RE = re.compile(
    r"(?P<stat>[a-z_.]+)\s*(?P<op>>=|<=|!=|>|<|=)\s*(?P<val>\d+)",
    re.IGNORECASE,
)

POKEMON_TYPES = [
    "normal", "fire", "water", "electric", "grass", "ice", "fighting",
    "poison", "ground", "flying", "psychic", "bug", "rock", "ghost",
    "dragon", "dark", "steel", "fairy",
]


def search(dataset_key: str, query: str, limit: int = 50) -> list[dict]:
    """
    Search a dataset with a free-text query.
    Returns up to `limit` matching Pokémon dicts.
    """
    pokemon_list = load_dataset(dataset_key)
    query = query.strip()

    if not query:
        return pokemon_list[:limit]

    # --- Parse stat filters out of the query ---
    stat_filters = []
    remaining = query
    for m in _STAT_RE.finditer(query):
        alias = m.group("stat").lower()
        op    = m.group("op")
        val   = int(m.group("val"))
        key   = STAT_ALIASES.get(alias)
        if key:
            stat_filters.append((key, op, val))
            remaining = remaining.replace(m.group(0), "").strip()

    # Remaining tokens are text-based filters
    tokens = [t.lower() for t in remaining.split() if t]

    # Separate type tokens from name/ability tokens
    type_tokens  = [t for t in tokens if t in POKEMON_TYPES]
    other_tokens = [t for t in tokens if t not in POKEMON_TYPES]

    results = []
    for p in pokemon_list:
        if not _matches(p, stat_filters, type_tokens, other_tokens):
            continue
        results.append(p)
        if len(results) >= limit:
            break

    return results


def _matches(p: dict, stat_filters, type_tokens, other_tokens) -> bool:
    # Stat filters
    for key, op, val in stat_filters:
        pval = p.get(key)
        if pval is None:
            return False
        if op == ">"  and not (pval >  val): return False
        if op == ">=" and not (pval >= val): return False
        if op == "<"  and not (pval <  val): return False
        if op == "<=" and not (pval <= val): return False
        if op == "="  and not (pval == val): return False
        if op == "!=" and not (pval != val): return False

    # Type tokens (all must match)
    if type_tokens:
        ptype = p.get("type", "").lower()
        for tt in type_tokens:
            if tt not in ptype:
                return False

    # Other tokens: match against name, no, or abilities (any token must match)
    if other_tokens:
        name      = p.get("name", "").lower()
        no        = p.get("no", "").lower()
        abilities = p.get("abilities", "").lower()
        for tok in other_tokens:
            if tok in name or tok in no or tok in abilities:
                continue  # this token matched
            return False  # token didn't match anything

    return True
