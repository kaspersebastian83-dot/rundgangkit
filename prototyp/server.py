#!/usr/bin/env python3
"""Local server for the virtual tour.

Serves the tour as a normal website and adds two small endpoints the
editor needs: listing the photos in panos/ and saving tour.json.
Only listens on this computer (127.0.0.1).

Run:  python3 server.py        then open http://localhost:8360
"""
import json
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
PANOS = os.path.join(ROOT, "panos")
TOUR = os.path.join(ROOT, "tour.json")
IMAGE_EXT = (".jpg", ".jpeg", ".png", ".webp")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def send_json(self, code, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?")[0] == "/api/panos":
            os.makedirs(PANOS, exist_ok=True)
            files = sorted(
                f for f in os.listdir(PANOS)
                if f.lower().endswith(IMAGE_EXT) and not f.startswith(".")
            )
            return self.send_json(200, files)
        return super().do_GET()

    def do_POST(self):
        if self.path != "/api/tour":
            return self.send_json(404, {"error": "not found"})
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > 2_000_000:
            return self.send_json(413, {"error": "bad size"})
        try:
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict) or not isinstance(data.get("scenes"), list):
                raise ValueError("not a tour")
        except ValueError:
            return self.send_json(400, {"error": "invalid tour"})
        tmp = TOUR + ".tmp"
        with open(tmp, "w", encoding="utf-8") as fh:
            json.dump(data, fh, indent=2, ensure_ascii=False)
        os.replace(tmp, TOUR)
        return self.send_json(200, {"ok": True})


if __name__ == "__main__":
    port = int(sys.argv[1] if len(sys.argv) > 1 else os.environ.get("PORT", 8360))
    print(f"Virtual tour running at http://localhost:{port}  (Ctrl+C to stop)")
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
