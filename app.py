"""
Pokédex Web App - Main Entry Point
Starts the Flask development server.
"""

from flask import Flask
from backend.routes import register_routes

def create_app():
    app = Flask(__name__)
    app.config["JSON_SORT_KEYS"] = False
    register_routes(app)
    return app

if __name__ == "__main__":
    app = create_app()
    app.run(debug=True, port=5000)
