"""Policy checks for the Wisrut site build.

Standard library only. Exit code 0 when all checks pass, 1 otherwise.
Run: python3 tools/policy_checks.py
"""

import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "docs")
sys.path.insert(0, os.path.join(ROOT, "tools"))

import check_papers  # noqa: E402
ALLOWED_SCRIPT_HOSTS = (
    "pagead2.googlesyndication.com",
    "static.cloudflareinsights.com",
    "checkout.razorpay.com",
)


def fail(msg):
    print("FAIL: " + msg)
    return 1


def check_ugc_net_negative():
    # UGC NET has no negative marking: every test must use "0".
    path = os.path.join(ROOT, "content", "exams", "ugc-net-management", "exam.json")
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    for t in data.get("tests", []):
        if str(t.get("negative")) != "0":
            return fail("ugc-net-management test %r has negative marking %r; expected 0"
                        % (t.get("id"), t.get("negative")))
    return 0


def check_upsc_prelims_negative():
    # GS and CSAT must use 1/3 negative marking; CSAT must be qualifying at 33.
    path = os.path.join(ROOT, "content", "exams", "upsc-prelims", "exam.json")
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    by_id = {t.get("id"): t for t in data.get("tests", [])}
    for tid in ("gs-paper-1", "csat"):
        t = by_id.get(tid)
        if t is None:
            return fail("upsc-prelims is missing test %r" % tid)
        if str(t.get("negative")) != "1/3":
            return fail("upsc-prelims test %r has negative %r; expected 1/3"
                        % (tid, t.get("negative")))
    csat = by_id.get("csat", {})
    if csat.get("qualifying") != 33:
        return fail("upsc-prelims CSAT qualifying is %r; expected 33" % csat.get("qualifying"))
    return 0


def check_legacy_unchanged():
    # Nothing under legacy/ may change in this push, unless the commit message
    # contains [legacy-ok].
    try:
        changed = subprocess.check_output(
            ["git", "diff", "--name-only", "HEAD~1", "HEAD"],
            cwd=ROOT, text=True, stderr=subprocess.DEVNULL).splitlines()
    except subprocess.CalledProcessError:
        return 0  # no previous commit to compare against
    legacy_changed = [p for p in changed if p.startswith("legacy/")]
    if not legacy_changed:
        return 0
    try:
        msg = subprocess.check_output(
            ["git", "log", "-1", "--pretty=%B"], cwd=ROOT, text=True).strip()
    except subprocess.CalledProcessError:
        msg = ""
    if "[legacy-ok]" in msg:
        return 0
    return fail("legacy/ files changed in this push: %s. Add [legacy-ok] to the "
                "commit message if this is intentional." % ", ".join(legacy_changed))


def check_legacy_scripts_in_docs():
    # Every <script> block in legacy/margo.html and legacy/search.html must
    # appear byte-for-byte in the corresponding docs/ page.
    pairs = (("margo.html", os.path.join(SITE, "current-affairs", "index.html")),
             ("search.html", os.path.join(SITE, "search", "index.html")))
    for legacy_name, doc_path in pairs:
        with open(os.path.join(ROOT, "legacy", legacy_name), encoding="utf-8") as f:
            legacy = f.read()
        with open(doc_path, encoding="utf-8") as f:
            doc = f.read()
        for block in re.findall(r"<script\b.*?</script>", legacy, re.S | re.I):
            # Ad scripts are reformatted by the build into a single line; only
            # the Margo/Search logic must be byte-identical.
            if "pagead2.googlesyndication.com" in block:
                continue
            if block not in doc:
                return fail("a <script> block from legacy/%s is missing or changed in %s"
                            % (legacy_name, os.path.relpath(doc_path, ROOT)))
    return 0


def check_docs_up_to_date():
    # After the build, docs/ must match the committed version.
    try:
        subprocess.check_call(["git", "diff", "--exit-code", "docs/"],
                              cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except subprocess.CalledProcessError:
        return fail("docs/ is out of date. Run python3 build.py and commit the result.")
    return 0


def check_external_assets():
    # Only the allowed hosts may appear in <script src> and <link rel=stylesheet>.
    bad = []
    for folder, _, files in os.walk(SITE):
        for name in files:
            if not name.endswith(".html"):
                continue
            path = os.path.join(folder, name)
            with open(path, encoding="utf-8") as f:
                text = f.read()
            for m in re.finditer(r"<script\b[^>]*\bsrc\s*=\s*\"([^\"]+)\"", text, re.I):
                url = m.group(1)
                host = url.split("/")[2] if url.startswith("http") else ""
                if host and not any(h in host for h in ALLOWED_SCRIPT_HOSTS):
                    bad.append((os.path.relpath(path, ROOT), url))
            for m in re.finditer(r"<link\b[^>]*\brel\s*=\s*\"stylesheet\"[^>]*\bhref\s*=\s*\"([^\"]+)\"", text, re.I):
                url = m.group(1)
                host = url.split("/")[2] if url.startswith("http") else ""
                if host and not any(h in host for h in ALLOWED_SCRIPT_HOSTS):
                    bad.append((os.path.relpath(path, ROOT), url))
    if bad:
        return fail("external asset not on the allowed list: %s" % (bad[0],))
    return 0


def check_site_css():
    # No web fonts, imports or animations in the stylesheet.
    path = os.path.join(ROOT, "assets", "site.css")
    with open(path, encoding="utf-8") as f:
        css = f.read().lower()
    for token in ("@font-face", "@import", "@keyframes"):
        if token in css:
            return fail("assets/site.css contains %s" % token)
    return 0


def main():
    checks = [
        ("ugc-net negative marking", check_ugc_net_negative),
        ("upsc prelims negative marking", check_upsc_prelims_negative),
        ("upsc-mains language papers", check_papers.main),
        ("legacy unchanged", check_legacy_unchanged),
        ("legacy scripts in docs", check_legacy_scripts_in_docs),
        ("docs up to date", check_docs_up_to_date),
        ("external assets allowed", check_external_assets),
        ("site.css no fonts/imports/animations", check_site_css),
    ]
    failed = 0
    for name, fn in checks:
        rc = fn()
        if rc != 0:
            failed += 1
    if os.path.exists(os.path.join(ROOT, "tools", "marking_selftest.html")):
        print("NOTE: tools/marking_selftest.html exists but is not run in CI yet.")
    if failed:
        print("%d check(s) failed." % failed)
        return 1
    print("All policy checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
