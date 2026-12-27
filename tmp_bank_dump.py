import csv, sys

rows = list(csv.DictReader(open('content/exams/upsc-mains/subjective-questions.csv', encoding='utf-8-sig', newline='')))
out = []
for rid in sorted({r['id'] for r in rows}):
    r = [x for x in rows if x['id'] == rid][0]
    key = (r['paper'], r['unit_code'])
    out.append('%s | %s | %s | %s | %s' % (rid, r['paper'], r['unit_code'], r['marks'], r['topic'][:70]))
open(sys.argv[1], 'w', encoding='utf-8').write('\n'.join(out))
print('done', len(rows))
