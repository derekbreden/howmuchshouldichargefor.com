"""Serve the four short addresses at http://127.0.0.1:8080/ and their comparison at /review."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "live"
ROUTES = {"/" + p.stem: p for p in PUBLIC.glob("*.html") if "-" in p.stem}
ROUTES["/review"] = ROOT / "research/launch/index.html"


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
