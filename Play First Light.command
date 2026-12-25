#!/usr/bin/python3 -I
"""Finder shortcut for this local copy. Never installs or publishes anything."""
from errno import EADDRINUSE
from functools import partial
from http.client import HTTPConnection, HTTPException
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from subprocess import run
import sys

HOST, PORT = "127.0.0.1", 4173
ROOT = Path(__file__).resolve().parent / "dist"
SITE = f"http://{HOST}:{PORT}/"


def existing_preview():
    probe = HTTPConnection(HOST, PORT, timeout=2)
    try:
        probe.request("GET", "/")
        page = probe.getresponse()
        return page.status == 200 and "<title>First Light · Pallikaranai Marsh</title>".encode() in page.read(4096)
    except (HTTPException, OSError):
        return False
    finally:
        probe.close()


def play():
    print("First Light  ·  Pallikaranai Marsh", SITE, flush=True)
    if "--no-open" not in sys.argv:
        run(["/usr/bin/open", SITE], check=True)


class GameFiles(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def main():
    try:
        server = ThreadingHTTPServer((HOST, PORT), partial(GameFiles, directory=str(ROOT)))
    except OSError as error:
        if error.errno != EADDRINUSE or not existing_preview():
            sys.exit("Could not start First Light on port 4173. The existing service was left alone.")
        return play()

    with server:
        if not (ROOT / "index.html").is_file():
            sys.exit("The local build is missing. Follow Run locally in README.md in the game folder.")
        print("Keep this window open while you play. Press Control+C here to stop the game server.")
        play()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nGame server stopped. Saved sightings stay in this browser.")


if __name__ == "__main__":
    main()
