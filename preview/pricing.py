"""Serve the pricing tools at http://127.0.0.1:8080/ with comparisons at /review and /six."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "live"
ROUTES = {"/" + p.stem: p for p in PUBLIC.glob("*.html") if p.with_suffix("").is_dir()}
ROUTES["/review"] = ROOT / "research/launch/index.html"
ROUTES["/six"] = ROOT / "research/launch/six.html"


class Pricing(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        route = urlsplit(path).path.rstrip("/")
        if route in ROUTES:
            return str(ROUTES[route])
        return super().translate_path(path)


if __name__ == "__main__":
    handler = partial(Pricing, directory=str(PUBLIC))
    with ThreadingHTTPServer(("127.0.0.1", 8080), handler) as server:
        server.serve_forever()
