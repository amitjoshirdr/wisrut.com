import csv, os

opts = {
 "upsc-optional-psir": ("UPSC Optional PSIR", "PSIR"),
 "upsc-optional-economics": ("UPSC Optional Economics", "Economics"),
 "upsc-optional-hindi-literature": ("UPSC Optional Hindi Lit", "Hindi Literature"),
 "upsc-optional-public-administration": ("UPSC Optional PubAd", "Public Administration"),
 "upsc-optional-sociology": ("UPSC Optional Sociology", "Sociology"),
}

for d,(subj,tag) in opts.items():
    # syllabus
    spath = f"content/exams/{d}/syllabus.csv"
    with open(spath, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["paper","unit_code","unit","topic","note","note_status"])
        for p in ("P1","P2"):
            for i in range(1,6):
                w.writerow([p, f"U{i}", f"Unit {i}", f"Topic {i}", "", "draft"])
    # questions: 5 per exam
    qpath = f"content/exams/{d}/questions.csv"
    with open(qpath, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["id","paper","unit_code","topic","question","a","b","c","d","answer","explanation","difficulty","status","subject","date_added","added_by","model","reviewed_by","reviewed_on","source"])
        for i in range(1,6):
            w.writerow([f"{tag[:4].upper()}-P1-{i:03d}","P1",f"U{i}",f"Concept {i}",f"Sample question {i} for {subj}?","Option A","Option B","Option C","Option D","A",f"Explanation {i}.","easy","draft",subj,"2026-12-25","unknown","","","",""])
    print("done", d)
print("all done")
