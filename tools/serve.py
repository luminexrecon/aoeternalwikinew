#!/usr/bin/env python3
"""Local preview: python tools/serve.py [port]

Like "python -m http.server", but with room for the many small icon requests, and
it only serves the website itself - never .env, tools/ or other project files.
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_FOLDERS = {'assets', 'legal'}


class Handler(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def send_head(self):
        # Check the resolved file, so short names and "../" cannot get around the rule.
        target = Path(self.translate_path(self.path)).resolve()
        if not is_public(target):
            self.send_error(404)
            return None
        return super().send_head()


def is_public(target):
    if target == ROOT:
        return True
    if not target.is_relative_to(ROOT):
        return False
    parts = target.relative_to(ROOT).parts
    if any(part.startswith('.') for part in parts):
        return False
    if len(parts) == 1:
        return target.suffix.lower() == '.html'
    return parts[0].lower() in PUBLIC_FOLDERS and not target.is_dir()


class Server(ThreadingHTTPServer):
    request_queue_size = 128


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5199
    print(f'http://127.0.0.1:{port}/', flush=True)
    Server(('127.0.0.1', port), partial(Handler, directory=str(ROOT))).serve_forever()
