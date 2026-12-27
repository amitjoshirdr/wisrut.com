# -*- coding: utf-8 -*-
"""Exam notes and practice tests for Wisrut. Called from build.py (stdlib only, Python 3.8+).

Everything an editor changes lives in content/exams/<exam-id>/:
  exam.json       name, tests (timing, marking), official links
  syllabus.csv    paper, unit_code, unit, topic, note, note_status
  questions.csv   the question bank; questions-extra-*.csv can extend it
  notes/*.html    short notes, one file per topic (named in syllabus.csv)

All valid questions reach the public site. The status tracks whether a teacher
has reviewed each question; unreviewed questions are identified to students.
Run `python3 build.py --drafts` for a noindex preview build.
"""
import csv
import hashlib
import json
import os
import re
import shutil

STATUS_OK = ("draft", "reviewed")
ANSWER_LETTERS = "ABCD"

# Typed question types supported in JSON question files.
TYPED_TYPES = ("mcq_multi", "true_false", "assertion_reason", "fill_blank",
               "numerical", "match", "ordering")
SINGLE_PICK_TYPES = ("mcq", "true_false", "assertion_reason")

# Six-level difficulty scale. The build accepts these values case-insensitively
# and stores them in this exact casing; any other value is kept as written and
# printed as a WARNING (never an error) so no question is lost.
DIFFICULTY_LEVELS = ("Too easy", "Easy", "Medium", "Hard", "Very hard", "Exceptional", "Legendary")

# Live AI question generation disabled on 25 December 2026 by the owner.
# When false, no exam page renders a Worker-powered AI section (mock essay topics, etc.).
LIVE_AI_QUESTIONS = False


def _difficulty(text, where, qid):
    """Normalise a difficulty value to the six-level scale.

    Returns the value to store. A value matching one of DIFFICULTY_LEVELS
    case-insensitively is stored in the canonical casing; any other value is
    printed as a WARNING and kept unchanged so the question is never lost."""
    t = str(text or "").strip()
    for level in DIFFICULTY_LEVELS:
        if t.lower() == level.lower():
            return level
    print("WARNING: %s question %s has difficulty %r (not one of %s); kept as written"
          % (where, qid, t, " / ".join(DIFFICULTY_LEVELS)))
    return t


def _read_csv(path):
    rows = []
    with open(path, encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            r = {}
            for k, v in row.items():
                if k is None:
                    continue
                r[k.strip()] = (v or "").strip()
            if any(r.values()):
                rows.append(r)
    return rows


def _fraction(text, where):
    """'0', '1/3', '0.25' to a float between 0 and 1."""
    t = str(text or "0").strip()
    try:
        if "/" in t:
            a, b = t.split("/")
            val = float(a) / float(b)
        else:
            val = float(t)
    except (ValueError, ZeroDivisionError):
        print("WARNING: %s: negative marking %r is not a number or a fraction; using none" % (where, text))
        return 0.0
    if val < 0 or val > 1:
        print("WARNING: %s: negative marking %r should be between 0 and 1; using none" % (where, text))
        return 0.0
    return val


def _num(v):
    """Whole numbers without a decimal point."""
    f = float(v)
    return str(int(f)) if f == int(f) else ("%.2f" % f).rstrip("0").rstrip(".")


def _validate_typed_question(q, ex, units, seen_ids):
    """Validate a typed question object. Returns None if valid, or a problem string."""
    if not isinstance(q, dict):
        return "question is not an object"
    qid = q.get("id", "")
    if not isinstance(qid, str) or not qid.strip():
        return "a row has no id"
    if qid in seen_ids:
        return "%s is listed twice" % qid
    qtype = q.get("type", "")
    if qtype not in TYPED_TYPES:
        return "unknown type %r" % qtype
    paper = q.get("paper", "")
    if not isinstance(paper, str) or paper not in ex["papers"]:
        return "paper %r is not in exam.json" % paper
    unit_code = q.get("unit_code", "")
    if not isinstance(unit_code, str) or (paper, unit_code) not in units:
        return "unit_code %r is not in syllabus.csv for that paper" % unit_code
    topic = q.get("topic", "")
    if topic is not None and not isinstance(topic, str):
        return "topic must be text"
    question = q.get("question", "")
    if question is not None and not isinstance(question, str):
        return "the question text must be text"
    if not question and qtype != "assertion_reason":
        return "the question text is empty"
    explanation = q.get("explanation", "")
    if explanation is not None and not isinstance(explanation, str):
        return "explanation must be text"
    difficulty = q.get("difficulty", "")
    if difficulty is not None and not isinstance(difficulty, str):
        return "difficulty must be text"
    status = q.get("status", "draft")
    if status is not None and not isinstance(status, str):
        return "status must be text"
    if q.get("marks") is not None:
        marks = q.get("marks")
        if isinstance(marks, bool) or not isinstance(marks, (int, float)) or not _is_finite(marks) or marks <= 0:
            return "marks must be a positive number"

    if qtype == "mcq_multi":
        opts = q.get("options", {})
        if not isinstance(opts, dict):
            return "options must be an object"
        if set(opts.keys()) - set("abcdef"):
            return "options may only use keys a to f"
        keys = [k for k in ("a", "b", "c", "d", "e", "f") if k in opts and isinstance(opts[k], str) and opts[k].strip()]
        if len(keys) < 3:
            return "at least 3 non-empty options are required"
        if any(k in opts and not (isinstance(opts[k], str) and opts[k].strip()) for k in opts):
            return "option values must be non-empty text"
        answers = q.get("answers", [])
        if not isinstance(answers, list) or not answers:
            return "answers must be a non-empty array"
        if len(set(answers)) != len(answers):
            return "answers must not repeat"
        for ans in answers:
            if not isinstance(ans, str) or ans not in opts or not isinstance(opts[ans], str) or not opts[ans].strip():
                return "answer key %r does not exist among the options" % ans
        scoring = q.get("scoring", "partial")
        if scoring not in ("partial", "all"):
            return "scoring must be 'partial' or 'all'"
    elif qtype == "true_false":
        if type(q.get("answer")) is not bool:
            return "answer must be true or false"
    elif qtype == "assertion_reason":
        if not isinstance(q.get("assertion"), str) or not q.get("assertion").strip():
            return "assertion text is required"
        if not isinstance(q.get("reason"), str) or not q.get("reason").strip():
            return "reason text is required"
        if q.get("answer") not in ("a", "b", "c", "d"):
            return "answer must be one of a, b, c, d"
    elif qtype == "fill_blank":
        accepted = q.get("accepted", [])
        if not isinstance(accepted, list) or not accepted:
            return "accepted must be a non-empty array"
        if any(not isinstance(a, str) or not a.strip() for a in accepted):
            return "accepted answers must be non-empty text"
    elif qtype == "numerical":
        answer = q.get("answer")
        if isinstance(answer, bool) or not isinstance(answer, (int, float)) or not _is_finite(answer):
            return "answer must be a finite number"
        tolerance = q.get("tolerance", 0)
        if isinstance(tolerance, bool) or not isinstance(tolerance, (int, float)) or not _is_finite(tolerance) or tolerance < 0:
            return "tolerance must be a non-negative number"
        tolerance_type = q.get("tolerance_type", "abs")
        if tolerance_type not in ("abs", "percent"):
            return "tolerance_type must be 'abs' or 'percent'"
        unit = q.get("unit", "")
        if not isinstance(unit, str):
            return "unit must be text"
    elif qtype == "match":
        left = q.get("left", [])
        right = q.get("right", [])
        pairs = q.get("pairs", {})
        if not isinstance(left, list) or len(left) < 2 or len(left) > 6:
            return "left must have 2 to 6 items"
        if any(not isinstance(x, str) or not x.strip() for x in left):
            return "left items must be non-empty text"
        if not isinstance(right, list) or len(right) < len(left) or len(right) > 8:
            return "right must have at least as many items as left, up to 8"
        if any(not isinstance(x, str) or not x.strip() for x in right):
            return "right items must be non-empty text"
        if not isinstance(pairs, dict):
            return "pairs must be an object"
        for i in range(1, len(left) + 1):
            key = str(i)
            if key not in pairs:
                return "left item %d has no pair" % i
            val = pairs[key]
            if isinstance(val, bool) or not isinstance(val, (int, str)):
                return "pair for left item %d is not a number" % i
            try:
                ri = int(val)
            except (ValueError, TypeError):
                return "pair for left item %d is not a number" % i
            if ri < 1 or ri > len(right):
                return "pair for left item %d points outside the right list" % i
    elif qtype == "ordering":
        items = q.get("items", [])
        if not isinstance(items, list) or len(items) < 3 or len(items) > 7:
            return "items must have 3 to 7 texts"
        if any(not isinstance(x, str) or not x.strip() for x in items):
            return "items must be non-empty text"
    return None


def _is_finite(value):
    try:
        import math
        return math.isfinite(value)
    except (TypeError, ValueError):
        return False


def _typed_to_bank(q, ex, units, status, where):
    """Convert a validated typed question into the internal bank dict."""
    qtype = q["type"]
    bank_item = {
        "i": q["id"], "p": q["paper"], "u": units[(q["paper"], q["unit_code"])],
        "t": q.get("topic", ""), "q": q.get("question", ""),
        "type": qtype, "e": q.get("explanation", ""), "s": status,
        "d": _difficulty(q.get("difficulty", ""), where, q["id"]),
    }
    if q.get("marks") is not None:
        bank_item["m"] = float(q["marks"])
    if qtype == "mcq_multi":
        bank_item["options"] = q["options"]
        bank_item["answers"] = q["answers"]
        bank_item["scoring"] = q.get("scoring", "partial")
    elif qtype == "true_false":
        bank_item["answer"] = q["answer"]
    elif qtype == "assertion_reason":
        bank_item["assertion"] = q["assertion"]
        bank_item["reason"] = q["reason"]
        bank_item["answer"] = q["answer"]
    elif qtype == "fill_blank":
        bank_item["accepted"] = q["accepted"]
    elif qtype == "numerical":
        bank_item["answer"] = q["answer"]
        bank_item["tolerance"] = q.get("tolerance", 0)
        bank_item["tolerance_type"] = q.get("tolerance_type", "abs")
        bank_item["unit"] = q.get("unit", "")
    elif qtype == "match":
        bank_item["left"] = q["left"]
        bank_item["right"] = q["right"]
        bank_item["pairs"] = q["pairs"]
    elif qtype == "ordering":
        bank_item["items"] = q["items"]
    return bank_item


def _minutes_text(m):
    m = int(m)
    h, r = divmod(m, 60)
    if h and r:
        return "%d hr %d min" % (h, r)
    if h:
        return "%d hour%s" % (h, "" if h == 1 else "s")
    return "%d min" % m


def load_exams(root, drafts=False):
    base = os.path.join(root, "content", "exams")
    exams = []
    if not os.path.isdir(base):
        return exams
    for folder in sorted(os.listdir(base)):
        if folder.startswith("_") and not drafts:
            continue
        fdir = os.path.join(base, folder)
        jpath = os.path.join(fdir, "exam.json")
        if not os.path.isfile(jpath):
            continue
        where = "content/exams/%s" % folder
        try:
            with open(jpath, encoding="utf-8-sig") as f:
                ex = json.load(f)
        except ValueError as err:
            print("WARNING: %s/exam.json is not valid JSON (%s); the exam was skipped" % (where, err))
            continue
        ex["id"] = folder
        ex.setdefault("name", folder)
        ex.setdefault("category", "Exams")
        ex.setdefault("papers", {})
        ex.setdefault("tests", [])
        ex.setdefault("official_links", [])
        ex["_dir"] = fdir

        # Syllabus
        syl = []
        spath = os.path.join(fdir, "syllabus.csv")
        if os.path.isfile(spath):
            for r in _read_csv(spath):
                if r.get("paper") and r.get("unit_code") and r.get("topic"):
                    syl.append(r)
        else:
            print("WARNING: %s has no syllabus.csv" % where)
        ex["syllabus"] = syl
        units = {}
        for r in syl:
            units.setdefault((r["paper"], r["unit_code"]), r.get("unit") or r["unit_code"])
        ex["_units"] = units
        for r in syl:
            if r["paper"] not in ex["papers"]:
                print("WARNING: %s: syllabus paper %r is not listed under papers in exam.json" % (where, r["paper"]))
                ex["papers"][r["paper"]] = r["paper"]

        # Question bank
        bank, seen_ids = [], set()
        qpath = os.path.join(fdir, "questions.csv")
        qpaths = [qpath] if os.path.isfile(qpath) else []
        qpaths.extend(
            os.path.join(fdir, name)
            for name in sorted(os.listdir(fdir))
            if name.startswith("questions-extra-") and name.endswith(".csv")
        )
        counts = {"draft": 0, "reviewed": 0}
        type_counts = {"mcq": 0}
        for source_path in qpaths:
            for r in _read_csv(source_path):
                qid = r.get("id", "")
                tag = "%s question %s" % (where, qid or "(no id)")
                if not qid:
                    print("WARNING: %s: a row has no id and was skipped" % where)
                    continue
                if qid in seen_ids:
                    print("WARNING: %s is listed twice; the second one was skipped" % tag)
                    continue
                seen_ids.add(qid)
                status = r.get("status", "").lower()
                if status not in STATUS_OK:
                    print("WARNING: %s has status %r (use draft or reviewed); treated as draft" % (tag, r.get("status", "")))
                    status = "draft"
                difficulty = _difficulty(r.get("difficulty", ""), where, qid)
                if status == "reviewed" and (not r.get("reviewed_by", "") or not r.get("reviewed_on", "")):
                    print("WARNING: %s is reviewed but reviewed_by or reviewed_on is empty"
                          " (reviewed_by=%r, reviewed_on=%r)"
                          % (tag, r.get("reviewed_by", ""), r.get("reviewed_on", "")))
                if not r.get("date_added", ""):
                    print("WARNING: %s has an empty date_added" % tag)
                opts = [r.get(k, "") for k in ("a", "b", "c", "d")]
                ans = r.get("answer", "").upper()
                problem = None
                if r.get("paper") not in ex["papers"]:
                    problem = "paper %r is not in exam.json" % r.get("paper")
                elif (r.get("paper"), r.get("unit_code")) not in units:
                    problem = "unit_code %r is not in syllabus.csv for that paper" % r.get("unit_code")
                elif not r.get("question"):
                    problem = "the question text is empty"
                elif len([o for o in opts if o]) < 2 or not opts[0] or not opts[1]:
                    problem = "options A and B are required"
                elif ans not in list(ANSWER_LETTERS) or not opts[ANSWER_LETTERS.index(ans)]:
                    problem = "answer %r must be A, B, C or D and match a filled option" % r.get("answer", "")
                if problem:
                    print("WARNING: %s was skipped: %s" % (tag, problem))
                    continue
                counts[status] += 1
                type_counts["mcq"] = type_counts.get("mcq", 0) + 1
                bank.append({
                    "i": qid, "p": r["paper"], "u": units[(r["paper"], r["unit_code"])],
                    "t": r.get("topic", ""), "q": r["question"],
                    "o": [o for o in opts if o],
                    "a": ANSWER_LETTERS.index(ans), "e": r.get("explanation", ""),
                    "s": status, "d": difficulty,
                })

        # Typed questions from JSON files (questions-typed.json / questions-typed-*.json)
        typed_paths = []
        for name in sorted(os.listdir(fdir)):
            if name.startswith("questions-typed-") and name.endswith(".json"):
                typed_paths.append(os.path.join(fdir, name))
        if os.path.isfile(os.path.join(fdir, "questions-typed.json")):
            typed_paths.insert(0, os.path.join(fdir, "questions-typed.json"))

        for source_path in typed_paths:
            try:
                with open(source_path, encoding="utf-8-sig") as f:
                    typed = json.load(f)
            except ValueError as err:
                print("WARNING: %s: %s is not valid JSON (%s); skipped" % (where, source_path, err))
                continue
            if not isinstance(typed, list):
                print("WARNING: %s: %s does not contain a JSON array; skipped" % (where, source_path))
                continue
            for q in typed:
                fname = os.path.basename(source_path)
                tag = "%s/%s question %s" % (where, fname, q.get("id", "(no id)") if isinstance(q, dict) else "(not an object)")
                problem = _validate_typed_question(q, ex, units, seen_ids)
                if problem:
                    print("WARNING: %s was skipped: %s" % (tag, problem))
                    continue
                qid = q["id"]
                seen_ids.add(qid)
                status = q.get("status", "draft").lower()
                if status not in STATUS_OK:
                    print("WARNING: %s has status %r (use draft or reviewed); treated as draft" % (tag, status))
                    status = "draft"
                counts[status] += 1
                type_counts[q["type"]] = type_counts.get(q["type"], 0) + 1
                bank.append(_typed_to_bank(q, ex, units, status, "%s/%s" % (where, fname)))
        ex["bank"] = bank
        ex["_counts"] = counts
        ex["_type_counts"] = type_counts

        # Subjective (written) questions from subjective-questions.csv
        subj_bank, subj_seen = [], set()
        subj_path = os.path.join(fdir, "subjective-questions.csv")
        if os.path.isfile(subj_path):
            for r in _read_csv(subj_path):
                qid = r.get("id", "")
                tag = "%s subjective question %s" % (where, qid or "(no id)")
                if not qid:
                    print("WARNING: %s: a row has no id and was skipped" % where)
                    continue
                if qid in subj_seen:
                    print("WARNING: %s is listed twice; the second one was skipped" % tag)
                    continue
                subj_seen.add(qid)
                status = r.get("status", "").lower()
                if status not in STATUS_OK:
                    print("WARNING: %s has status %r (use draft or reviewed); treated as draft" % (tag, r.get("status", "")))
                    status = "draft"
                difficulty = _difficulty(r.get("difficulty", ""), where, qid)
                if not r.get("date_added", ""):
                    print("WARNING: %s has an empty date_added" % tag)
                problem = None
                if r.get("paper") not in ex["papers"]:
                    problem = "paper %r is not in exam.json" % r.get("paper")
                elif (r.get("paper"), r.get("unit_code")) not in units:
                    problem = "unit_code %r is not in syllabus.csv for that paper" % r.get("unit_code")
                elif not r.get("question"):
                    problem = "the question text is empty"
                elif not r.get("marks"):
                    problem = "marks are required"
                if problem:
                    print("WARNING: %s was skipped: %s" % (tag, problem))
                    continue
                subj_bank.append({
                    "i": qid, "p": r["paper"], "u": units[(r["paper"], r["unit_code"])],
                    "t": r.get("topic", ""), "q": r["question"],
                    "m": r.get("marks", ""), "s": status, "d": difficulty,
                })
        ex["subjective_bank"] = sorted(subj_bank, key=lambda r: r["p"])

        # Tests
        tests, used = [], set()
        for t in ex["tests"]:
            tid = t.get("id")
            if not tid or tid in used or not t.get("sections"):
                print("WARNING: %s: a test in exam.json has no id, a repeated id or no sections; it was skipped" % where)
                continue
            used.add(tid)
            t["neg"] = _fraction(t.get("negative", "0"), "%s test %s" % (where, tid))
            t.setdefault("name", tid)
            t.setdefault("official", True)
            ok = True
            for s in t["sections"]:
                if s.get("paper") not in ex["papers"]:
                    print("WARNING: %s test %s: section paper %r is not in exam.json" % (where, tid, s.get("paper")))
                    ok = False
            if not ok:
                continue
            test_questions = sum(int(s["questions"]) for s in t["sections"])
            t["official_questions"] = int(t.get("reference_questions", test_questions))
            t["max_marks"] = sum(int(s["questions"]) * float(s["marks"]) for s in t["sections"])
            t["official_marks"] = float(t.get("reference_marks", t["max_marks"]))
            avail = 0
            for s in t["sections"]:
                pool = len([q for q in bank if q["p"] == s["paper"]])
                s["pool"] = pool
                avail += min(pool, int(s["questions"]))
            t["available"] = avail
            tests.append(t)
        ex["tests"] = tests
        exams.append(ex)
    exams.sort(key=lambda x: (x.get("order", 99), x["name"]))
    return exams


def _json_in_script(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def _answer_upload_markup(e, topic, require_topic=False, mobile="", subject=""):
    required = ' data-topic-required="true"' if require_topic else ""
    mobile_attr = ' data-mobile="%s"' % e(mobile) if mobile else ""
    subject_attr = ' data-subject="%s"' % e(subject) if subject else ""
    marker = '<section class="answer-upload" data-topic="%s"%s%s%s>' % (e(topic), required, mobile_attr, subject_attr)
    marker += '<h2>Submit your handwritten answers</h2>'
    marker += '<ol class="answer-upload-steps">'
    marker += "<li>Write your answers by hand on paper.</li>"
    marker += "<li>Scan them to a single PDF using a PDF scanner app.</li>"
    marker += "<li>Upload the PDF here.</li>"
    marker += "<li>Share the PDF on WhatsApp to +91 83848 49799 or email it to wisdomroots@outlook.com.</li>"
    marker += "</ol>"
    marker += ('<p class="notice">Your PDF stays on your device until you share it. Wisrut does not '
               'receive or store it. Reply time is not guaranteed. This is free practice feedback, '
               'not an official evaluation.</p>')
    marker += '<p class="answer-upload-topic">Selected topic: %s</p>' % e(topic or "None")
    marker += '<div class="answer-upload-controls">'
    marker += '<input class="answer-upload-input" id="answer-upload-files" type="file" accept="application/pdf" multiple>'
    marker += '<label class="btn answer-upload-add" for="answer-upload-files">Add PDF</label>'
    marker += '<ol class="answer-upload-pages" aria-label="Added PDF"></ol>'
    marker += '<button class="btn answer-upload-make" type="button" disabled>Submit</button>'
    marker += '<p class="answer-upload-limit" aria-live="polite"></p>'
    marker += '<div class="answer-upload-result" hidden>'
    marker += '<p class="answer-upload-summary"></p>'
    marker += '<p class="answer-upload-large notice warn" hidden></p>'
    marker += '<button class="btn answer-upload-share" type="button">Share on WhatsApp</button>'
    marker += '<button class="btn answer-upload-email" type="button">Share through Email</button>'
    marker += '<button class="btn ghost answer-upload-download" type="button">Download PDF</button>'
    marker += '<div class="answer-upload-fallback" hidden>'
    marker += '<p>Download the PDF, then attach it in WhatsApp to +91 83848 49799 or email it to wisdomroots@outlook.com.</p>'
    marker += '<a class="answer-upload-chat" target="_blank" rel="noopener">Open WhatsApp chat</a>'
    marker += "</div></div></div>"
    marker += '<p class="answer-upload-status" role="status" aria-live="polite"></p></section>'
    return marker


def _essay_marks(text):
    """A question's marks as a number, falling back to 125."""
    try:
        marks = float(text)
    except (TypeError, ValueError):
        return 125.0
    if marks.is_integer():
        return int(marks)
    return marks


def _essay_int(value, default=None):
    """An integer config value, or default when it is not a number."""
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def _essay_config(ex):
    """Load and validate the fixed Essay paper config, or return None."""
    path = os.path.join(ex["_dir"], "essay-paper.json")
    if not os.path.isfile(path):
        print("WARNING: %s/essay-paper.json is missing; the dedicated Essay paper is not built" % ex["id"])
        return None
    try:
        with open(path, encoding="utf-8-sig") as f:
            cfg = json.load(f)
    except ValueError as err:
        print("WARNING: %s/essay-paper.json is not valid JSON (%s); skipped" % (ex["id"], err))
        return None
    problems = []
    if cfg.get("code") != "ESSAY":
        problems.append("code must be ESSAY")
    if _essay_int(cfg.get("maxMarks")) != 250:
        problems.append("maxMarks must be 250")
    if _essay_int(cfg.get("durationMinutes")) != 180:
        problems.append("durationMinutes must be 180")
    if _essay_int(cfg.get("essays")) != 2:
        problems.append("essays must be 2")
    if _essay_int(cfg.get("marksPerEssay")) != 125:
        problems.append("marksPerEssay must be 125")
    if cfg.get("published") is not True:
        problems.append("published must be true")
    sections = cfg.get("sections")
    if not isinstance(sections, list) or len(sections) != 2 or not all(isinstance(s, dict) for s in sections):
        problems.append("sections must be a list of two objects")
        sections = []
    else:
        if [s.get("id") for s in sections] != ["A", "B"]:
            problems.append("section ids must be A and B")
    bank = {r["i"]: r for r in ex["subjective_bank"] if r["p"] == "ESSAY"}
    seen = set()
    for section in sections:
        if not isinstance(section, dict):
            problems.append("a section is not an object")
            continue
        topics = section.get("topics")
        if not isinstance(topics, list) or not topics:
            problems.append("section %s needs at least one topic" % section.get("id"))
            continue
        for qid in topics:
            if qid not in bank:
                problems.append("unknown essay topic %s" % qid)
            elif qid in seen:
                problems.append("topic %s appears in more than one section" % qid)
            seen.add(qid)
    if problems:
        print("WARNING: %s/essay-paper.json is invalid: %s; the dedicated Essay paper is not built"
              % (ex["id"], "; ".join(problems)))
        return None
    return cfg


def _essay_topics(ex, cfg):
    """The published topic records, keyed by question id, for the paper page."""
    bank = {r["i"]: r for r in ex["subjective_bank"] if r["p"] == "ESSAY"}
    topics = {}
    for section in cfg["sections"]:
        for qid in section["topics"]:
            r = bank[qid]
            topics[qid] = {
                "id": qid,
                "question": r["q"],
                "theme": r["t"],
                "marks": _essay_marks(r["m"]),
                "unit_code": r["u"],
                "status": r["s"],
            }
    return topics


def _essay_developer_json(ex, cfg):
    """All Essay records, with the fixed paper's sections and published flags."""
    sections = cfg.get("sections", [])
    published = set()
    for section in sections:
        published.update(section.get("topics", []))
    questions = []
    for r in sorted((x for x in ex["subjective_bank"] if x["p"] == "ESSAY"), key=lambda x: x["i"]):
        questions.append({
            "id": r["i"],
            "paper": r["p"],
            "unit_code": r["u"],
            "topic": r["t"],
            "question": r["q"],
            "marks": _essay_marks(r["m"]),
            "status": r["s"],
            "difficulty": r["d"],
            "sections": [s.get("id") for s in sections if r["i"] in s.get("topics", [])],
            "published": r["i"] in published,
        })
    return {
        "examId": ex["id"],
        "paperCode": "ESSAY",
        "title": cfg.get("title"),
        "maxMarks": cfg.get("maxMarks"),
        "durationMinutes": cfg.get("durationMinutes"),
        "essays": cfg.get("essays"),
        "marksPerEssay": cfg.get("marksPerEssay"),
        "published": cfg.get("published"),
        "sections": sections,
        "questions": questions,
    }


def _build_essay_page(h, ex, cfg, shell_page):
    """Write the fixed Essay paper page and the developer/admin JSON files."""
    write = h.write
    topics = _essay_topics(ex, cfg)
    data = {"config": cfg, "topics": topics}
    essay_js = open(os.path.join(h.ROOT, "assets", "essay-paper.js"), encoding="utf-8").read()
    write("/essay-paper.js", essay_js)
    essay_ver = hashlib.md5(essay_js.encode("utf-8")).hexdigest()[:8]
    answer_js = open(os.path.join(h.ROOT, "assets", "answer-upload.js"), encoding="utf-8").read()
    write("/answer-upload.js", answer_js)
    answer_ver = hashlib.md5(answer_js.encode("utf-8")).hexdigest()[:8]
    b = h.crumbs([("Exam notes", "/exam-notes/"), (ex["name"], "/exam-notes/upsc-mains/"), ("Essay Paper", None)])
    b += "<h1>UPSC Civil Services Mains - Essay Paper</h1>"
    b += '<p class="lead">Two essays, one from SECTION A and one from SECTION B. Each essay is worth 125 marks; the paper is worth 250 marks in 3 hours.</p>'
    b += '<div id="essay-root"></div>'
    b += '<noscript><p class="notice">This paper needs JavaScript. Please turn it on in your browser.</p></noscript>'
    b += '<script>window.ESSAY_DATA = %s;</script>' % _json_in_script(data)
    b += '<script src="/essay-paper.js?v=%s" defer></script>' % essay_ver
    b += '<script src="/answer-upload.js?v=%s" defer></script>' % answer_ver
    write("/exam-notes/upsc-mains/essay/", shell_page(
        "UPSC Mains Essay Paper %s Wisrut" % h.MIDDOT,
        "UPSC Civil Services Mains Essay Paper: 250 marks, 3 hours, two 125-mark essays, "
        "one from Section A and one from Section B.",
        b, "/exam-notes/upsc-mains/essay/", "/exam-notes/"))
    write("/essay-paper.json", json.dumps(cfg, ensure_ascii=False, indent=2) + "\n")
    write("/developers/essay-questions.json",
          json.dumps(_essay_developer_json(ex, cfg), ensure_ascii=False, indent=2) + "\n")
    return "/exam-notes/upsc-mains/essay/"


def _load_passages(ex):
    """Load optional passage/comprehension items keyed by question id.

    Missing or malformed files are non-fatal; they simply mean this build has no
    extra passage metadata. Existing single-question records keep working.
    """
    path = os.path.join(ex["_dir"], "passages.json")
    if not os.path.isfile(path):
        return {}
    try:
        with open(path, encoding="utf-8-sig") as f:
            data = json.load(f)
    except ValueError as err:
        print("WARNING: %s/passages.json is not valid JSON (%s); passages ignored" % (ex["id"], err))
        return {}
    if not isinstance(data, dict):
        print("WARNING: %s/passages.json must contain an object keyed by question id; ignored" % ex["id"])
        return {}
    return data


def _merge_passage_item(r, meta):
    """Attach passage metadata to a subjective bank record for serialization."""
    item = {
        "id": r["i"],
        "question": r["q"],
        "marks": r["m"],
        "topic": r["t"],
        "unit_code": r["u"],
    }
    if not isinstance(meta, dict):
        return item
    item["type"] = meta.get("type", "essay")
    if meta.get("section"):
        item["section"] = meta["section"]
    if meta.get("language"):
        item["language"] = meta["language"]
    if meta.get("title"):
        item["title"] = meta["title"]
    if meta.get("passage"):
        item["passage"] = meta["passage"]
        item["totalMarks"] = meta.get("totalMarks", r["m"])
    if meta.get("subQuestions") is not None:
        item["subQuestions"] = meta["subQuestions"]
    return item


def _build_paper_page(h, ex, pcode, pslug, pname, data, shell_page):
    """Write a dedicated examination page for a single UPSC Mains paper."""
    write = h.write
    exam_js = open(os.path.join(h.ROOT, "assets", "exam-paper.js"), encoding="utf-8").read()
    write("/exam-paper.js", exam_js)
    exam_ver = hashlib.md5(exam_js.encode("utf-8")).hexdigest()[:8]
    answer_js = open(os.path.join(h.ROOT, "assets", "answer-upload.js"), encoding="utf-8").read()
    write("/answer-upload.js", answer_js)
    answer_ver = hashlib.md5(answer_js.encode("utf-8")).hexdigest()[:8]
    b = h.crumbs([("Exam notes", "/exam-notes/"), (ex["name"], "/exam-notes/upsc-mains/"), (pname, None)])
    b += "<h1>UPSC Civil Services Mains - " + h.e(pname) + "</h1>"
    b += '<p class="lead">' + h.e(data["config"].get("description", "")) + "</p>"
    b += '<div id="exam-root-container"></div>'
    b += '<noscript><p class="notice">This paper needs JavaScript. Please turn it on in your browser.</p></noscript>'
    b += '<script>window.EXAM_DATA = %s;</script>' % _json_in_script(data)
    b += '<script src="/exam-paper.js?v=%s" defer></script>' % exam_ver
    b += '<script src="/answer-upload.js?v=%s" defer></script>' % answer_ver
    path = "/exam-notes/upsc-mains/%s/" % pslug
    write(path, shell_page(
        "UPSC Mains " + pname + " %s Wisrut" % h.MIDDOT,
        "UPSC Civil Services Mains " + pname + ": " + str(data["config"].get("maxMarks", 250)) +
        " marks, " + _minutes_text(data["config"].get("durationMinutes", 180)) + ".",
        b, path, "/exam-notes/"))
    return path


def build(h, drafts):
    """Write /exam-notes/, /tests/ and the data files. Returns the list of public paths."""
    e, write, shell, crumbs, slug, mid = h.e, h.write, h.shell, h.crumbs, h.slug, h.MIDDOT
    urls = []
    exams = load_exams(h.ROOT, drafts)

    # The test engine, versioned like the stylesheet so phones fetch a new copy after a change.
    jspath = os.path.join(h.ROOT, "assets", "test.js")
    with open(jspath, "rb") as f:
        raw = f.read()
    jsver = hashlib.md5(raw).hexdigest()[:8]
    write("/test.js", raw.decode("utf-8"))

    preview_note = ""
    if drafts:
        preview_note = ('<p class="notice warn"><strong>Preview build.</strong> This build is for checking the site. '
                        'Do not publish it.</p>')
    robots = '<meta name="robots" content="noindex">' if drafts else ""

    def shell_page(title, desc, body, path, active):
        return shell(title, desc, body, path, active=active, head_extra=robots)

    # ------------------------------------------------------------------ Exam notes
    groups = {}
    for ex in exams:
        if ex.get("show_exam_notes", True) and ex["id"] != "upsc-mains":
            groups.setdefault(ex["category"], []).append(ex)

    body = "<h1>Exam notes</h1>"
    body += '<p class="lead">The syllabus, short notes and practice for competitive exams, arranged paper by paper and unit by unit.</p>'
    for cat, lst in groups.items():
        body += "<h2>%s</h2><div class=\"cards\">" % e(cat)
        for ex in lst:
            topics = len(ex["syllabus"])
            notes = len([r for r in ex["syllabus"] if r.get("note")])
            body += ('<a class="card" href="/exam-notes/%s/"><strong>%s</strong>'
                     '<span>%d topics, %d with notes</span></a>' % (e(ex["id"]), e(ex["name"]), topics, notes))
        body += "</div>"
    if not exams:
        body += "<p>Exam notes are being prepared.</p>"
    body += ('<p class="small">Wisrut is an independent study site. It is not connected with the exam bodies. '
             'Always check the official notice for the latest syllabus and pattern.</p>')
    write("/exam-notes/", shell_page("Exam notes %s Wisrut" % mid,
          "Syllabus, short notes and practice for competitive exams such as UGC NET and UPSC.",
          body, "/exam-notes/", "/exam-notes/"))
    urls.append("/exam-notes/")

    for ex in exams:
        if not ex.get("show_exam_notes", True):
            continue
        base = "/exam-notes/%s/" % ex["id"]
        note_rows = [r for r in ex["syllabus"] if r.get("note")]
        # Paths for notes, in syllabus order
        paths = {}
        for r in note_rows:
            paths[id(r)] = base + slug("%s %s %s" % (r["paper"], r["unit_code"], r["topic"])) + "/"

        b = crumbs([("Exam notes", "/exam-notes/"), (ex["name"], None)])
        b += "<h1>%s</h1>" % e(ex["name"])
        if ex.get("about"):
            b += '<p class="lead">%s</p>' % e(ex["about"])
        b += preview_note

        official = [t for t in ex["tests"] if t.get("official")]
        if official:
            b += "<h2>Exam pattern</h2>"
            b += '<div class="tablewrap"><table class="plain"><thead><tr><th>Test</th><th>Questions</th><th>Marks</th><th>Time</th><th>Negative marking</th></tr></thead><tbody>'
            for t in official:
                neg = "None" if t["neg"] == 0 else "%s of the marks" % (t.get("negative") or _num(t["neg"]))
                q = t.get("qualifying")
                extra = " (qualifying: %s%%)" % _num(q) if q else ""
                b += "<tr><td>%s%s</td><td>%d</td><td>%s</td><td>%s</td><td>%s</td></tr>" % (
                    e(t["name"]), e(extra), t["official_questions"], _num(t["official_marks"]),
                    e(_minutes_text(t["minutes"])), e(neg))
            b += "</tbody></table></div>"
            if ex.get("pattern_note"):
                b += '<p class="small">%s</p>' % e(ex["pattern_note"])
        elif ex.get("pattern_table"):
            b += "<h2>Exam pattern</h2>"
            b += '<div class="tablewrap"><table class="plain"><thead><tr><th>Paper</th><th>Pattern</th><th>Marks</th><th>Time</th></tr></thead><tbody>'
            for row in ex["pattern_table"]:
                b += "<tr><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>" % (
                    e(row.get("paper", "")), e(row.get("pattern", "")),
                    e(row.get("marks", "")), e(row.get("time", "")))
            b += "</tbody></table></div>"
            if ex.get("pattern_note"):
                b += '<p class="small">%s</p>' % e(ex["pattern_note"])
        if ex["tests"]:
            b += '<p><a class="btn" href="/tests/#%s">Take a practice test</a></p>' % e(ex["id"])
        if ex["id"] == "upsc-mains" and LIVE_AI_QUESTIONS:
            b += '<section class="essay-mock" data-essay-mock data-endpoint="%s">' % e(h.WORKER_URL.rstrip("/") + "/api/generate")
            b += "<h2>AI-generated mock essay topics</h2>"
            b += ('<p>Generate four mock topics for each essay section. These are not official UPSC questions. '
                  'The request sends a fixed prompt to Wisrut’s AI service; no answers or photos are sent, '
                  'and generated topics are not saved.</p>')
            b += '<button class="btn essay-mock-generate" type="button">Generate mock topics</button>'
            b += '<p class="essay-mock-status" role="status" aria-live="polite">Choose the button to request mock topics.</p>'
            b += '<div class="essay-mock-results" hidden>'
            b += '<h3>Section A</h3><ul class="essay-mock-section-a"></ul>'
            b += '<h3>Section B</h3><ul class="essay-mock-section-b"></ul>'
            b += "</div></section>"
        if ex["id"] == "upsc-mains":
            b += '<div class="mobile-entry" id="mobile-entry">'
            b += '<h3>Enter your mobile number</h3>'
            b += '<p class="small">Enter your 10-digit mobile number. It will be used in your reference code when you submit answers.</p>'
            b += '<input class="answer-upload-input-mobile" id="mobile-number" type="tel" maxlength="10" placeholder="Enter 10-digit mobile number">'
            b += '<button class="btn answer-upload-set-mobile" type="button">Save mobile number</button>'
            b += '<p class="mobile-status" role="status" aria-live="polite"></p>'
            b += '</div>'

        b += '<div class="syllabus-collapse">'
        b += '<button type="button" class="syllabus-toggle" aria-expanded="false" aria-controls="syllabus-content">'
        b += '<span class="syllabus-toggle-label">Syllabus</span>'
        b += '<span class="syllabus-toggle-btn">+ View Syllabus</span>'
        b += '</button>'
        b += '<div id="syllabus-content" class="syllabus-content" hidden>'
        if ex.get("syllabus_note"):
            b += '<p class="small">%s</p>' % e(ex["syllabus_note"])
        cur_paper = cur_unit = None
        open_ul = False
        open_details = False
        for r in ex["syllabus"]:
            if r["paper"] != cur_paper:
                if open_ul:
                    b += "</ul>"
                    open_ul = False
                if open_details:
                    b += "</details>"
                cur_paper, cur_unit = r["paper"], None
                b += '<details class="paper-card"><summary>%s</summary>' % e(ex["papers"].get(r["paper"], r["paper"]))
                open_details = True
            if r["unit_code"] != cur_unit:
                if open_ul:
                    b += "</ul>"
                cur_unit = r["unit_code"]
                b += '<h4>%s</h4><ul class="topics">' % e(ex["_units"][(r["paper"], r["unit_code"])])
                open_ul = True
            if r.get("note"):
                label = ""
                if r.get("note_status", "").lower() != "reviewed":
                    label = ' <span class="tag">Draft</span>'
                b += '<li><a href="%s">%s</a>%s</li>' % (e(paths[id(r)]), e(r["topic"]), label)
            else:
                b += "<li>%s</li>" % e(r["topic"])
        if open_ul:
            b += "</ul>"
        if open_details:
            b += "</details>"
        b += '</div>'
        b += '</div>'
        b += '<script>'
        b += '(function(){var btn=document.querySelector(".syllabus-toggle");var content=document.getElementById("syllabus-content");if(!btn||!content)return;btn.addEventListener("click",function(){var expanded=btn.getAttribute("aria-expanded")==="true";btn.setAttribute("aria-expanded",String(!expanded));content.hidden=expanded;var label=btn.querySelector(".syllabus-toggle-btn");if(label)label.textContent=expanded?"+ View Syllabus":"- Hide Syllabus";});})();'
        b += '</script>'

        # Subjective questions section
        essay_cfg = _essay_config(ex) if ex["id"] == "upsc-mains" else None
        papers_cfg = {}
        if ex["id"] == "upsc-mains":
            papers_path = os.path.join(ex["_dir"], "papers.json")
            if os.path.isfile(papers_path):
                try:
                    with open(papers_path, encoding="utf-8-sig") as pf:
                        papers_cfg = json.load(pf)
                except ValueError:
                    papers_cfg = {}
        published_path = os.path.join(ex["_dir"], "published-papers.json")
        published = {}
        if os.path.isfile(published_path):
            try:
                with open(published_path, encoding="utf-8-sig") as pf:
                    published = json.load(pf)
            except ValueError:
                published = {}
        by_id = {r["i"]: r for r in ex["subjective_bank"]}

        # Paper cards on the overview page - Core Papers
        b += "<h2>CORE PAPERS</h2>"
        b += '<p class="small">Compulsory papers of the UPSC Civil Services Mains examination.</p>'
        b += '<div class="exam-paper-cards core-papers">'
        core_order = ["ESSAY", "GS1", "GS2", "GS3", "GS4", "PAPERA", "PAPERB"]
        for pcode in core_order:
            if pcode not in ex["papers"]:
                continue
            pname = ex["papers"][pcode]
            pcfg = papers_cfg.get(pcode, {})
            pmarks = int(pcfg.get("maxMarks", 250))
            pdur = _minutes_text(pcfg.get("durationMinutes", 180))
            pdesc = pcfg.get("description", "")
            pslug = pcfg.get("slug", slug(pname))
            qualifying = pcode in ("PAPERA", "PAPERB")
            qual_text = " (Qualifying)" if qualifying else ""
            b += '<a class="card exam-card" href="/exam-notes/upsc-mains/%s/">' % e(pslug)
            b += '<div><strong>%s</strong></div>' % e(pname)
            b += '<div class="exam-card-meta">%s Marks %s %s%s</div>' % (pmarks, mid, pdur, qual_text)
            b += '<p class="exam-card-desc">%s</p>' % e(pdesc)
            b += '<p class="exam-card-btn">Open %s</p>' % e(pname)
            b += '</a>'
        b += '</div>'

        # Paper cards on the overview page - Optional Papers (grouped by subject)
        b += "<h2>OPTIONAL PAPERS</h2>"
        b += '<p class="small">Choose one optional subject. Each subject has Paper I and Paper II.</p>'
        subjects = {}
        for pcode, pcfg in papers_cfg.items():
            if pcfg.get("category") != "optional":
                continue
            subj = pcfg.get("subject", "Optional Subject")
            if subj not in subjects:
                subjects[subj] = []
            subjects[subj].append((pcode, pcfg))
        for subj in sorted(subjects.keys()):
            papers_list = subjects[subj]
            papers_list.sort(key=lambda x: x[0])
            b += '<h3 class="optional-subject-heading">%s</h3>' % e(subj)
            b += '<div class="exam-paper-cards optional-papers">'
            for pcode, pcfg in papers_list:
                pname = ex["papers"].get(pcode, pcfg.get("name", pcode))
                pmarks = int(pcfg.get("maxMarks", 250))
                pdur = _minutes_text(pcfg.get("durationMinutes", 180))
                pdesc = pcfg.get("description", "")
                pslug = pcfg.get("slug", slug(pname))
                b += '<a class="card exam-card" href="/exam-notes/upsc-mains/%s/">' % e(pslug)
                b += '<div><strong>%s</strong></div>' % e(pname)
                b += '<div class="exam-card-meta">%s Marks %s %s</div>' % (pmarks, mid, pdur)
                b += '<p class="exam-card-desc">%s</p>' % e(pdesc)
                b += '<p class="exam-card-btn">Open %s</p>' % e(pname)
                b += '</a>'
            b += '</div>'

        # Build dedicated pages for each paper
        if ex["id"] == "upsc-mains":
            passages = _load_passages(ex)
            all_papers = ["ESSAY", "GS1", "GS2", "GS3", "GS4", "PAPERA", "PAPERB",
                          "HINLIT1", "HINLIT2", "PSIR1", "PSIR2", "PUBAD1", "PUBAD2",
                          "ECON1", "ECON2", "SOC1", "SOC2", "GEO1", "GEO2", "ANTH1", "ANTH2"]
            for pcode in all_papers:
                if pcode not in ex["papers"]:
                    continue
                pname = ex["papers"][pcode]
                pcfg = papers_cfg.get(pcode, {})
                pslug = pcfg.get("slug", slug(pname))
                pmarks = int(pcfg.get("maxMarks", 250))
                pdur_min = int(pcfg.get("durationMinutes", 180))
                pdesc = pcfg.get("description", "")
                ptype = pcfg.get("paperType", "general")
                pinstructions = pcfg.get("instructions", [])
                psections = pcfg.get("sections", [])
                pub_ids = published.get(pcode, [])
                pub_questions = []
                for qid in pub_ids:
                    if qid in by_id:
                        r = by_id[qid]
                        pub_questions.append(_merge_passage_item(r, passages.get(qid)))
                is_published = len(pub_questions) > 0
                exam_id = "UPSCM-" + pcode
                subject = "UPSC Mains " + pname
                data = {
                    "config": {
                        "code": pcode,
                        "name": pname,
                        "maxMarks": pmarks,
                        "durationMinutes": pdur_min,
                        "paperType": ptype,
                        "description": pdesc,
                        "instructions": pinstructions,
                        "sections": psections
                    },
                    "questions": pub_questions,
                    "published": is_published,
                    "examId": exam_id,
                    "subject": subject,
                    "paper": pcode
                }
                _build_paper_page(h, ex, pcode, pslug, pname, data, shell_page)

        if ex["official_links"]:
            b += "<h2>Official sources</h2><ul>"
            for L in ex["official_links"]:
                u = L.get("url", "")
                if u.startswith("https://"):
                    b += '<li><a href="%s" target="_blank" rel="noopener">%s</a></li>' % (e(u), e(L.get("label", u)))
            b += "</ul>"
        b += ('<p class="small">The unit grouping here is Wisrut\'s own summary of the official syllabus. '
              'The official wording and any change in pattern are on the official site.</p>')
        b += '<p><a href="%s">Report a problem with this page</a></p>' % e(h.mailto("Report: " + ex["name"]))
        page_scripts = ""
        if ex["subjective_bank"]:
            page_scripts += '<script>(function(){function fisherYates(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}document.addEventListener("DOMContentLoaded",function(){document.querySelectorAll(".paper-card").forEach(function(card){var group=card.querySelector(".wp-group");if(!group)return;var name=card.querySelector(".paper-name");var key="wp-shuffle-"+(name?name.textContent.trim().replace(/\\s+/g,"-"):"");var qs=Array.prototype.slice.call(group.querySelectorAll(".wp-question"));if(!qs.length)return;var order;try{order=JSON.parse(sessionStorage.getItem(key));}catch(e){order=null;}if(!Array.isArray(order)||order.length!==qs.length){order=qs.map(function(_,i){return i;});fisherYates(order);try{sessionStorage.setItem(key,JSON.stringify(order));}catch(e){}}order.forEach(function(i){group.appendChild(qs[i]);});var shown=group.querySelectorAll(".wp-question");shown.forEach(function(q,i){var n=q.querySelector(".wp-num");if(n){n.textContent="Q"+(i+1)+".";}});});});})();</script>'
        if ex["id"] == "upsc-mains" or ex["subjective_bank"]:
            asset_path = os.path.join(h.ROOT, "assets", "answer-upload.js")
            with open(asset_path, "rb") as f:
                asset = f.read()
            version = hashlib.md5(asset).hexdigest()[:8]
            write("/answer-upload.js", asset.decode("utf-8"))
            page_scripts += '<script src="/answer-upload.js?v=%s" defer></script>' % version
        write(base, shell_page("%s %s Exam notes %s Wisrut" % (ex["name"], mid, mid),
              "%s: exam pattern, syllabus and short notes, with practice tests." % ex["name"],
              b + page_scripts, base, "/exam-notes/"))
        urls.append(base)
        if essay_cfg:
            urls.append(_build_essay_page(h, ex, essay_cfg, shell_page))

        # Topic notes
        for i, r in enumerate(note_rows):
            npath = os.path.join(ex["_dir"], "notes", r["note"])
            if not os.path.isfile(npath):
                print("WARNING: note file content/exams/%s/notes/%s was not found" % (ex["id"], r["note"]))
                continue
            with open(npath, encoding="utf-8-sig") as f:
                inner = f.read()
            p = paths[id(r)]
            unit_name = ex["_units"][(r["paper"], r["unit_code"])]
            nb = crumbs([("Exam notes", "/exam-notes/"), (ex["name"], base), (r["topic"], None)])
            nb += "<h1>%s</h1>" % e(r["topic"])
            nb += '<p class="meta">%s %s %s</p>' % (e(ex["papers"].get(r["paper"], r["paper"])), mid, e(unit_name))
            if r.get("note_status", "").lower() != "reviewed":
                nb += '<p class="notice"><strong>Draft.</strong> This note has not been checked yet. Compare it with the official syllabus and your textbook.</p>'
            has_upload = ("<!--answer-upload-->" in inner and ex["id"] != "upsc-mains")
            if has_upload:
                inner = inner.replace("<!--answer-upload-->",
                                      _answer_upload_markup(e, r["topic"]), 1)
            nb += '<div class="body">%s</div>' % inner
            if ex["tests"]:
                nb += '<p><a class="btn" href="/tests/#%s">Practise with a test</a></p>' % e(ex["id"])
            nb += '<p><a href="%s">Report a problem with this note</a></p>' % e(h.mailto("Report: " + r["topic"]))
            prev_html = next_html = "<span></span>"
            if i > 0:
                pr = note_rows[i - 1]
                prev_html = '<a href="%s">&larr; Previous: %s</a>' % (e(paths[id(pr)]), e(pr["topic"]))
            if i < len(note_rows) - 1:
                nx = note_rows[i + 1]
                next_html = '<a href="%s">Next: %s &rarr;</a>' % (e(paths[id(nx)]), e(nx["topic"]))
            nb += '<nav class="pn" aria-label="Previous and next notes">%s%s</nav>' % (prev_html, next_html)
            if has_upload:
                apath = os.path.join(h.ROOT, "assets", "answer-upload.js")
                with open(apath, "rb") as f:
                    answer_js = f.read()
                answer_ver = hashlib.md5(answer_js).hexdigest()[:8]
                write("/answer-upload.js", answer_js.decode("utf-8"))
                nb += '<script src="/answer-upload.js?v=%s" defer></script>' % answer_ver
            write(p, shell_page("%s %s %s %s Wisrut" % (r["topic"], mid, ex["name"], mid),
                  "%s: short notes for %s." % (r["topic"], ex["name"]), nb, p, "/exam-notes/"))
            urls.append(p)

    # ------------------------------------------------------------------ Tests
    tb = "<h1>Test yourself</h1>"
    page_scripts = ""
    tb += '<p class="lead">Practice tests for competitive exams, with a score, a unit-wise breakdown and answer explanations.</p>'
    tb += preview_note
    tb += '<div class="sum"><h2>How the tests work</h2><ul>'
    tb += "<li>Each test has a test clock. You can pause it. A longer overall limit keeps running, so finish the test in one sitting.</li>"
    tb += "<li>Your progress and results are saved in this browser only. Wisrut does not keep them. Use the same browser and do not clear site data until you finish.</li>"
    tb += "<li>Questions may still be under teacher review. These are practice tests, not official papers.</li>"
    tb += "</ul></div>"
    tb += '<p class="small">Written practice is separate from the timed objective tests.</p>'

    def test_exam_section(ex, heading):
        test_heading = "h%d" % (int(heading[1]) + 1)
        section = '<%s id="%s">%s</%s>' % (
            heading, e(ex["id"]), e(ex["name"]), heading)
        section += '<div class="test-grid">'
        for t in ex["tests"]:
            tpath = "/tests/%s/%s/" % (ex["id"], t["id"])
            test_id = "%s/%s" % (ex["id"], t["id"])
            section += '<article class="test-tile" data-test-id="%s">' % e(test_id)
            section += "<%s>%s</%s>" % (test_heading, e(t["name"]), test_heading)
            if t["available"] > 0:
                minutes = max(1, -(-int(t["minutes"]) * t["available"] // t["official_questions"]))
                section += '<p class="test-meta">%d questions %s %s marks %s %s</p>' % (
                    t["available"], mid, _num(t["official_marks"]), mid, e(_minutes_text(minutes)))
                section += '<a class="btn test-start" href="%s">Start</a>' % e(tpath)
            else:
                section += '<p class="test-meta">Questions are being reviewed</p>'
                section += '<button class="btn test-start" type="button" disabled>Coming soon</button>'
            section += "</article>"
        section += "</div>"
        return section

    grouped_categories = ("UPSC Civil Services", "Class 11 Exams", "Class 12 Exams", "Competitive exams")
    for ex in exams:
        if not ex["tests"] or ex["category"] in grouped_categories:
            continue
        tb += test_exam_section(ex, "h2")

    net_exams = [ex for ex in exams if ex["category"] == "Competitive exams" and ex["tests"]]
    if net_exams:
        tb += '<details class="test-category">'
        tb += '<summary><h2>UGC NET Management</h2><span>Paper 1 and Paper 2 practice tests</span></summary>'
        tb += '<div class="test-category-content">'
        for ex in net_exams:
            tb += test_exam_section(ex, "h3")
        tb += "</div></details>"

    upsc_exams = [ex for ex in exams if ex["category"] == "UPSC Civil Services" and ex["tests"]]
    if upsc_exams:
        tb += '<details class="test-category">'
        tb += '<summary><h2>UPSC Civil Services</h2><span>Prelims, Mains optional tests and Essay written practice</span></summary>'
        tb += '<div class="test-category-content">'
        for ex in upsc_exams:
            tb += test_exam_section(ex, "h3")
        tb += "<h3>UPSC Civil Services Mains (Hand written)</h3>"
        tb += '<div class="test-grid"><article class="test-tile">'
        tb += "<h4>UPSC Mains Exam</h4>"
        tb += "<p class=\"test-meta\">Write by hand, send your answer for review</p>"
        tb += '<a class="btn test-start" href="/exam-notes/upsc-mains/">Start Mains</a>'
        tb += "</article></div>"
        tb += _answer_upload_markup(e, "", require_topic=True)
        tb += "</div></details>"
        page_scripts = ""
        asset_path = os.path.join(h.ROOT, "assets", "answer-upload.js")
        with open(asset_path, "rb") as f:
            asset = f.read()
        version = hashlib.md5(asset).hexdigest()[:8]
        write("/answer-upload.js", asset.decode("utf-8"))
        page_scripts = '<script src="/answer-upload.js?v=%s" defer></script>' % version

    cbse_exams = [ex for ex in exams if ex["category"] in ("Class 11 Exams", "Class 12 Exams") and ex["tests"]]
    if cbse_exams:
        tb += '<details class="test-category">'
        tb += '<summary><h2>CBSE</h2><span>Class 11 and Class 12 practice tests</span></summary>'
        tb += '<div class="test-category-content">'
        for category in ("Class 11 Exams", "Class 12 Exams"):
            class_exams = [ex for ex in cbse_exams if ex["category"] == category]
            if class_exams:
                tb += "<h3>%s</h3>" % e(category)
                for ex in class_exams:
                    tb += test_exam_section(ex, "h4")
        tb += "</div></details>"
    if not exams:
        tb += "<p>Tests are being prepared.</p>"
    tb += '<div id="test-history" class="history" hidden></div>'
    tb += ('<p class="test-feedback"><a href="https://wa.me/918384849799?text=Feedback%20on%20Wisrut%3A%20" '
           'target="_blank" rel="noopener">Send feedback on WhatsApp</a></p>')
    write("/tests/", shell_page("Test yourself %s Wisrut" % mid,
          "Free timed practice tests for UGC NET and UPSC with pause and resume, scores and explanations.",
           tb + '<script src="/test.js?v=%s" defer></script>' % jsver + page_scripts, "/tests/", "/tests/"))
    urls.append("/tests/")

    for ex in exams:
        for t in ex["tests"]:
            tpath = "/tests/%s/%s/" % (ex["id"], t["id"])
            dpath = "/tests/data/%s-%s.json" % (ex["id"], t["id"])
            papers_used = []
            for s in t["sections"]:
                if s["paper"] not in papers_used:
                    papers_used.append(s["paper"])
            qs = [q for q in ex["bank"] if q["p"] in papers_used]
            data = {"questions": [dict(q, pn=ex["papers"].get(q["p"], q["p"])) for q in qs]}
            dtext = _json_in_script(data)
            dver = hashlib.md5(dtext.encode("utf-8")).hexdigest()[:8]
            cfg = {
                "id": "%s/%s" % (ex["id"], t["id"]),
                "exam": ex["name"], "name": t["name"], "data": dpath + "?v=" + dver,
                "aiEndpoint": h.WORKER_URL.rstrip("/") + "/api/generate",
                "minutes": int(t["minutes"]), "neg": t["neg"],
                "negText": (t.get("negative") or "0"),
                "official": bool(t.get("official")),
                "officialQuestions": t["official_questions"],
                "qualifying": t.get("qualifying"),
                "preview": bool(drafts),
                "url": h.SITE + tpath,
                "sections": [{"paper": s["paper"], "name": ex["papers"].get(s["paper"], s["paper"]),
                              "questions": int(s["questions"]), "marks": float(s["marks"])}
                             for s in t["sections"]],
            }
            b = crumbs([("Tests", "/tests/"), (ex["name"], "/tests/#" + ex["id"]), (t["name"], None)])
            b += "<h1>%s</h1>" % e(t["name"])
            b += '<p class="lead">%s</p>' % e(ex["name"])
            b += preview_note
            if t["available"] > 0:
                b += '<div id="test-app" class="testapp"><p>Loading the test&hellip;</p></div>'
                b += '<noscript><p>This test needs JavaScript. Please turn it on in your browser.</p></noscript>'
                b += '<script type="application/json" id="test-config">%s</script>' % _json_in_script(cfg)
                b += '<script src="/test.js?v=%s" defer></script>' % jsver
                write(dpath, dtext)
            else:
                b += "<p>The questions for this test are being reviewed. Please check back soon.</p>"
                b += '<p><a href="/tests/">Back to all tests</a></p>'
            b += '<p class="small"><a href="%s">Report a wrong question or a problem</a></p>' % e(h.mailto("Report: " + ex["name"] + " " + t["name"]))
            write(tpath, shell_page("%s %s %s %s Wisrut" % (t["name"], mid, ex["name"], mid),
                  "Free practice test for %s. Timed, with pause and resume, scores and explanations." % ex["name"],
                  b, tpath, "/tests/"))
            urls.append(tpath)

    if drafts:
        print("")
        print("PREVIEW BUILD: draft questions are included. Do not commit or publish this docs folder.")
    summary = []
    for ex in exams:
        c = ex["_counts"]
        tc = ex.get("_type_counts", {})
        order = ["mcq"] + [t for t in TYPED_TYPES if t in tc]
        parts = []
        for t in order:
            if tc.get(t):
                parts.append("%s %d" % (t, tc[t]))
        type_text = ", ".join(parts)
        line = "%s: %d reviewed, %d draft questions" % (ex["name"], c["reviewed"], c["draft"])
        if type_text:
            line += " (%s)" % type_text
        summary.append(line)
    for line in summary:
        print("  " + line)
    return urls
