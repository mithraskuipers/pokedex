"""
routes.py - Flask route definitions for the Pokédex API.

Endpoints:
  GET  /                                    → Serve the main HTML page
  GET  /api/sources                         → List data sources
  GET  /api/sources/<source>/datasets       → Datasets for a source
  GET  /api/pokemon/<dataset_key>           → Full list
  GET  /api/pokemon/<dataset_key>/<no>      → Single Pokémon by number
  GET  /api/search/<dataset_key>?q=..       → Smart search
"""

from flask import render_template, jsonify, request, abort
from backend.data_loader import load_dataset, get_sources, get_datasets_for_source
from backend.search_engine import search


def register_routes(app):

    @app.route("/")
    def index():
        return render_template("index.html")

    # ── Sources ───────────────────────────────────────────────────────────────

    @app.route("/api/sources")
    def api_sources():
        return jsonify(get_sources())

    @app.route("/api/sources/<source_key>/datasets")
    def api_source_datasets(source_key):
        try:
            return jsonify(get_datasets_for_source(source_key))
        except ValueError as e:
            abort(404, description=str(e))

    # ── Pokemon list ──────────────────────────────────────────────────────────

    @app.route("/api/pokemon/<path:dataset_key>")
    def api_pokemon_list(dataset_key):
        try:
            return jsonify(load_dataset(dataset_key))
        except (ValueError, FileNotFoundError) as e:
            abort(404, description=str(e))

    # ── Single Pokémon ────────────────────────────────────────────────────────

    @app.route("/api/pokemon/<path:dataset_key>/<int:number>")
    def api_pokemon_by_number(dataset_key, number):
        try:
            data = load_dataset(dataset_key)
        except (ValueError, FileNotFoundError) as e:
            abort(404, description=str(e))
        match = next((p for p in data if p["no"] == str(number)), None)
        if not match:
            abort(404, description=f"Pokémon #{number} not found")
        return jsonify(match)

    # ── Search ────────────────────────────────────────────────────────────────

    @app.route("/api/search/<path:dataset_key>")
    def api_search(dataset_key):
        query = request.args.get("q", "").strip()
        limit = min(int(request.args.get("limit", 50)), 200)
        try:
            results = search(dataset_key, query, limit=limit)
        except (ValueError, FileNotFoundError) as e:
            abort(404, description=str(e))
        return jsonify(results)

    # ── Error handlers ────────────────────────────────────────────────────────

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": str(e)}), 404

    @app.errorhandler(500)
    def server_error(e):
        return jsonify({"error": "Internal server error"}), 500
