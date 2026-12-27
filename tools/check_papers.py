"""Audit of UPSC Mains language papers (PAPERA/PAPERB).

Checks that every published question has the passage metadata it needs and that
marks are consistent across question, sub-questions and section config.
Standard library only. Exit code 0 when all checks pass, 1 otherwise.
Run: python3 tools/check_papers.py
"""
import csv
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXAM_DIR = os.path.join(ROOT, "content", "exams", "upsc-mains")
BANK = os.path.join(EXAM_DIR, "subjective-questions.csv")
PUBLISHED = os.path.join(EXAM_DIR, "published-papers.json")
PAPERS = os.path.join(EXAM_DIR, "papers.json")
PASSAGES = os.path.join(EXAM_DIR, "passages.json")

# Per paper: question type -> expected section id.
PAPERA_TYPE_SECTION = {
    "essay": "A",
    "comprehension": "B",
    "precis": "C",
    "translation": "D",
    "grammar": "E",
}
PAPERB_TYPE_SECTION = {
    "essay": "A",
    "comprehension": "B",
    "grammar": "C",
    "usage": "D",
    "precis": "E",
}

TYPE_SECTION = {
    "PAPERA": PAPERA_TYPE_SECTION,
    "PAPERB": PAPERB_TYPE_SECTION,
}

# Papers this audit covers, with the sections expected to have a published question.
PAPERS_AUDIT = {
    "PAPERA": ("PAPERA", ("B", "C", "D", "E")),
    "PAPERB": ("PAPERB", ("B", "C", "D", "E")),
}


def fail(msg):
    print("FAIL: " + msg)
    return 1


def load_json(path, what):
    try:
        with open(path, encoding="utf-8-sig") as f:
            return json.load(f)
    except ValueError as err:
        print("FAIL: %s is not valid JSON (%s)" % (what, err))
        sys.exit(1)


def load_bank():
    rows = {}
    with open(BANK, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            rows[r["id"]] = r
    return rows


def check_papers(papers_cfg, published, bank, passages):
    problems = []
    for pcode, (name, expected_sections) in PAPERS_AUDIT.items():
        cfg = papers_cfg.get(pcode, {})
        sections = cfg.get("sections", [])
        sec_by_id = {s.get("id"): s for s in sections}
        sec_maxmarks = {s.get("id"): int(s.get("marksPerQuestion") or 0) for s in sections}
        pub_ids = published.get(pcode, [])
        if not pub_ids:
            problems.append("%s: no published question ids" % pcode)
            continue
        qmarks_seen = {}
        for qid in pub_ids:
            if qid not in bank:
                problems.append("%s: published id %s not in subjective-questions.csv" % (pcode, qid))
                continue
            r = bank[qid]
            try:
                qmarks = int(r["marks"])
            except (ValueError, KeyError):
                problems.append("%s: %s has non-integer marks %r" % (pcode, qid, r.get("marks")))
                continue
            meta = passages.get(qid)
            qtype = meta.get("type") if isinstance(meta, dict) else None
            section = meta.get("section") if isinstance(meta, dict) else None
            paper_type_section = TYPE_SECTION.get(pcode, {})
            if qtype not in paper_type_section:
                problems.append("%s: %s has no recognizable type (%r)" % (pcode, qid, qtype))
                continue
            expected_section = paper_type_section[qtype]
            if section != expected_section:
                problems.append("%s: %s type=%s section=%s; expected section %s"
                                % (pcode, qid, qtype, section, expected_section))
                continue
            if qtype == "essay":
                if qmarks != sec_maxmarks.get("A"):
                    problems.append("%s: %s essay marks %d != section A marksPerQuestion %d"
                                    % (pcode, qid, qmarks, sec_maxmarks.get("A")))
                qmarks_seen.setdefault("A", []).append(qmarks)
                continue
            # Comprehension and precis need a passage; translation, usage and grammar do not.
            if qtype in ("comprehension", "precis"):
                if not isinstance(meta, dict) or not meta.get("passage"):
                    problems.append("%s: %s (%s, section %s) has no passage" % (pcode, qid, qtype, section))
                    continue
            subqs = meta.get("subQuestions") or []
            if not subqs:
                problems.append("%s: %s (%s) has no sub-questions" % (pcode, qid, qtype))
                continue
            subsum = 0
            for s in subqs:
                try:
                    subsum += int(s.get("marks", 0))
                except (TypeError, ValueError):
                    problems.append("%s: %s sub-question %s has non-integer marks"
                                    % (pcode, qid, s.get("id")))
            total = int(meta.get("totalMarks", qmarks))
            if subsum != total:
                problems.append("%s: %s sub-question marks sum %d != totalMarks %d"
                                % (pcode, qid, subsum, total))
            if total != qmarks:
                problems.append("%s: %s totalMarks %d != bank marks %d" % (pcode, qid, total, qmarks))
            if section in sec_maxmarks and total != sec_maxmarks[section]:
                problems.append("%s: %s totalMarks %d != section %s maxMarks %d"
                                % (pcode, qid, total, section, sec_maxmarks[section]))
            qmarks_seen.setdefault(section, []).append(qmarks)
        # Section count sanity: each expected section must have exactly one published question.
        for sec_id in expected_sections:
            seen = qmarks_seen.get(sec_id, [])
            if len(seen) != 1:
                problems.append("%s: section %s has %d published question(s); expected 1 (%s)"
                                % (pcode, sec_id, len(seen), seen))
    if problems:
        for p in problems:
            print("FAIL: " + p)
        return 1
    print("PAPERA/PAPERB paper audit passed (%d published questions)."
          % sum(len(published.get(p, [])) for p in PAPERS_AUDIT))
    return 0


def main():
    bank = load_bank()
    papers_cfg = load_json(PAPERS, "papers.json")
    published = load_json(PUBLISHED, "published-papers.json")
    passages = load_json(PASSAGES, "passages.json") if os.path.isfile(PASSAGES) else {}
    rc = check_papers(papers_cfg, published, bank, passages)
    return rc


if __name__ == "__main__":
    sys.exit(main())
