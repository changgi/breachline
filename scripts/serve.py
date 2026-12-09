#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""로컬 확인용 정적 서버 — 스레드로 여러 요청을 동시에 받는다(http.server 기본보다 안정).

  python3 scripts/serve.py 8291 [폴더]
"""
from __future__ import annotations

import functools
import http.server
import pathlib
import socketserver
import sys


class Quiet(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def main() -> None:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    root = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else pathlib.Path(__file__).resolve().parents[1]
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", port), functools.partial(Quiet, directory=str(root)))
    httpd.daemon_threads = True
    httpd.serve_forever()


if __name__ == "__main__":
    main()
