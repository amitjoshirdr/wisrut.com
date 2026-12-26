import os
import csv

rows = list(csv.DictReader(open('content/exams/upsc-mains/questions.csv', encoding='utf-8-sig')))
stems = [r.get('question', '')[:30] for r in rows if r.get('question')]
print("MCQ count in questions.csv:", len(stems))

hits = []
for root, dirs, files in os.walk('docs'):
    for f in files:
        if not f.endswith('.html'):
            continue
        p = os.path.join(root, f)
        try:
            s = open(p, encoding='utf-8', errors='ignore').read()
        except Exception:
            continue
        for st in stems[:8]:
            if st and st in s:
                hits.append((p, st[:30]))
                break
print("Docs HTML pages containing upsc-mains MCQ text:", len(hits))
for p, st in hits[:20]:
    print("  ", p, "->", st)

print("\n=== pages with 'Concept Check' ===")
cc = 0
for root, dirs, files in os.walk('docs'):
    for f in files:
        if not f.endswith('.html'):
            continue
        p = os.path.join(root, f)
        s = open(p, encoding='utf-8', errors='ignore').read().lower()
        if 'concept check' in s:
            cc += 1
            if cc <= 20:
                print("  ", p)
print("total:", cc)
