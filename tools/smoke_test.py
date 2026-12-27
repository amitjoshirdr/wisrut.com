"""Smoke test for the Wisrut site using Playwright.

Serve docs/ with python3 -m http.server, then run this script.
Install: pip install playwright; playwright install --with-deps chromium
"""
import http.server
import os
import socket
import socketserver
import sys
import threading
import time

SITE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs")
HOST = "127.0.0.1"
WORKER_HOST = "margo-api.amitjoshirdr.workers.dev"
VIEWPORT = {"width": 360, "height": 640}


def free_port():
    with socket.socket() as s:
        s.bind(("", 0))
        return s.getsockname()[1]


def serve(port):
    handler = http.server.SimpleHTTPRequestHandler
    os.chdir(SITE)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer((HOST, port), handler)
    httpd.serve_forever()


def main():
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("FAIL: playwright is not installed")
        return 1

    port = free_port()
    t = threading.Thread(target=serve, args=(port,), daemon=True)
    t.start()
    for _ in range(50):
        s = socket.socket(); s.settimeout(0.2)
        try:
            s.connect((HOST, port)); s.close(); break
        except OSError:
            time.sleep(0.1)
    base = "http://%s:%d" % (HOST, port)

    # Pick the first test page found in docs/tests/.
    test_page = None
    tests_dir = os.path.join(SITE, "tests")
    if os.path.isdir(tests_dir):
        for folder, dirs, files in os.walk(tests_dir):
            if "index.html" in files and folder != tests_dir:
                rel = os.path.relpath(folder, SITE).replace(os.sep, "/")
                test_page = "/" + rel + "/"
                break

    pages = ["/", "/notes/", "/exam-notes/", "/tests/"]
    if test_page:
        pages.append(test_page)
    upsc = "/exam-notes/upsc-mains/"
    if os.path.exists(os.path.join(SITE, "exam-notes", "upsc-mains", "index.html")):
        pages.append(upsc)
    essay = "/exam-notes/upsc-mains/essay/"
    if os.path.exists(os.path.join(SITE, "exam-notes", "upsc-mains", "essay", "index.html")):
        pages.append(essay)
    # Dedicated language-paper pages, with expected non-essay sections.
    paper_pages = {}
    for slug, secs in (("paper-a-hindi", ("B", "C", "D", "E")), ("paper-b-english", ("B", "C", "D", "E"))):
        ppath = "/exam-notes/upsc-mains/%s/" % slug
        if os.path.exists(os.path.join(SITE, "exam-notes", "upsc-mains", slug, "index.html")):
            pages.append(ppath)
            paper_pages[ppath] = secs

    rc = 0
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for path in pages:
            url = base + path
            context = browser.new_context(viewport=VIEWPORT)
            page = context.new_page()
            errors = []
            requests_to_worker = []
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("request", lambda r: requests_to_worker.append(r.url) if WORKER_HOST in r.url else None)
            resp = None
            for attempt in range(2):
                try:
                    resp = page.goto(url, wait_until="domcontentloaded", timeout=30000)
                    break
                except Exception as e:
                    last_err = "goto: " + str(e)[:160]
                    time.sleep(0.5)
            if resp is None:
                errors.append(last_err)
            status = resp.status if resp else 0
            try:
                final_url = page.url
            except Exception:
                final_url = url
            try:
                scroll_ok = bool(page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
            except Exception:
                scroll_ok = False
                errors.append("evaluate: execution context destroyed (page redirected?)")
            real_errors = [e for e in errors if "cloudflareinsights" not in e and "googlesyndication" not in e
                           and "pagead" not in e and "beacon" not in e]
            # Dedicated paper pages: assert EXAM_DATA has passage-backed sections.
            if path in paper_pages:
                try:
                    edata = page.evaluate("window.EXAM_DATA")
                except Exception as e:
                    edata = None
                    real_errors.append("EXAM_DATA: %s" % str(e)[:160])
                if edata:
                    by_sec = {}
                    for q in edata.get("questions", []):
                        by_sec.setdefault(q.get("section"), []).append(q)
                    for sec in paper_pages[path]:
                        qs = by_sec.get(sec, [])
                        if len(qs) != 1:
                            real_errors.append("section %s has %d question(s)" % (sec, len(qs)))
                        else:
                            q = qs[0]
                            if q.get("type") in ("comprehension", "precis") and not q.get("passage"):
                                real_errors.append("section %s question has no passage" % sec)
                            sqs = q.get("subQuestions") or []
                            try:
                                ssum = sum(int(s.get("marks", 0)) for s in sqs)
                            except (TypeError, ValueError):
                                ssum = -1
                            if ssum != int(q.get("marks", 0)):
                                real_errors.append("section %s sub-question marks %d != %d"
                                                   % (sec, ssum, q.get("marks")))
            ok = (status == 200 and not real_errors and scroll_ok)
            is_test_page = (path == test_page) or (path == upsc) or (path == essay)
            if is_test_page and requests_to_worker:
                ok = False
                real_errors.append("request to %s" % WORKER_HOST)
            reason = ""
            if status != 200:
                reason = "HTTP %d" % status
            elif real_errors:
                reason = real_errors[0]
            elif not scroll_ok:
                reason = "horizontal scroll"
            elif is_test_page and requests_to_worker:
                reason = "request to " + WORKER_HOST
            print("%s %s%s" % ("PASS" if ok else "FAIL", path, (" - " + reason) if reason else ""))
            if not ok:
                rc = 1
            context.close()
        browser.close()
    return rc


if __name__ == "__main__":
    sys.exit(main())
