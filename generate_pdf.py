from fpdf import FPDF

pdf = FPDF()
pdf.set_auto_page_break(auto=True, margin=20)
pdf.add_page()
pdf.set_font('Helvetica', 'B', 18)
pdf.cell(0, 12, 'Wisrut.com - Complete Project Overview', new_x='LMARGIN', new_y='NEXT', align='C')
pdf.ln(3)
pdf.set_font('Helvetica', '', 11)
pdf.cell(0, 7, 'Comprehensive Non-Technical Reference Guide', new_x='LMARGIN', new_y='NEXT', align='C')
pdf.cell(0, 7, 'Generated: 23 December 2026', new_x='LMARGIN', new_y='NEXT', align='C')
pdf.ln(10)

def section(title, level=1):
    pdf.ln(5)
    if level == 1:
        pdf.set_font('Helvetica', 'B', 15)
    elif level == 2:
        pdf.set_font('Helvetica', 'B', 13)
    else:
        pdf.set_font('Helvetica', 'B', 11)
    pdf.cell(0, 9, title, new_x='LMARGIN', new_y='NEXT')
    pdf.set_font('Helvetica', '', 10)

def body(text):
    pdf.set_font('Helvetica', '', 10)
    pdf.multi_cell(0, 5.5, text)
    pdf.ln(2)

def bullet(text):
    pdf.set_font('Helvetica', '', 10)
    x = pdf.get_x()
    pdf.set_x(x + 5)
    w = pdf.w - pdf.r_margin - pdf.get_x()
    pdf.multi_cell(w, 5.5, '- ' + text)
    pdf.set_x(x)

def sub_bullet(text):
    pdf.set_font('Helvetica', '', 9)
    x = pdf.get_x()
    pdf.set_x(x + 10)
    w = pdf.w - pdf.r_margin - pdf.get_x()
    pdf.multi_cell(w, 5, '> ' + text)
    pdf.set_x(x)

# ============================================================
# SECTION 1: EXECUTIVE SUMMARY
# ============================================================
section('1. Executive Summary: What Is Wisrut?')
body('Wisrut (wisrut.com) is a free, privacy-first study website for college students in India. It is built and maintained by a single person (the owner) with help from teachers who contribute notes. The entire site runs on static files hosted free on GitHub Pages - no database, no server, no monthly hosting costs.')
body('Core offerings:')
bullet('University Notes: Semester-wise study guides for Kumaon University (B.Com, BBA) and Uttarakhand Technical University (MBA) - 20+ subjects covered')
bullet('Exam Notes & Practice Tests: UGC NET Management, UPSC Civil Services (Prelims, Mains Essay, Management Optional), CBSE Class 11 & 12 - all with syllabus, notes, question banks, and timed practice tests')
bullet('School Notes: Official CBSE 2026-27 curriculum for Class 11 & 12 across 10+ subjects with concept-check tests')
bullet('Margo AI Tools: Daily current-affairs briefs (/current-affairs/) and AI-powered search with sourced answers (/search/)')
bullet('Developer Dashboard: Private password-protected tools for content creation (note drafting, search, page building, analytics)')
body('Key philosophy: Teachers write notes in their own words. Files stay on teacher storage (Google Drive). Students practice with tests that run entirely in their browser - no data leaves their device. AI features are clearly labelled and can be wrong.')

# ============================================================
# SECTION 2: THE EVERYDAY WORKFLOW (DETAILED)
# ============================================================
section('2. The Everyday Workflow - Step by Step')
body('You do not need programming skills. The daily loop is designed for content editors:')

section('2.1 Prerequisites (One-Time Setup)', 2)
bullet('Install Python 3.8+ from python.org (Windows: tick "Add Python to PATH")')
bullet('Install Visual Studio Code and open this folder')
bullet('Accept recommended extensions: Live Server, CSV Editor, CSV syntax highlighting')
bullet('GitHub account with push access to amitjoshirdr/wisrut.com')

section('2.2 Daily Content Update Loop', 2)
body('Step 1: Open notes.csv in VS Code (or Excel) and add/edit rows. Each row = one note.')
body('Step 2: Press Ctrl+Shift+B in VS Code. This runs the build task which executes:')
sub_bullet('py build.py  (rebuilds entire site into docs/)')
sub_bullet('py tools/check_links.py  (validates all internal links)')
body('Step 3: Right-click docs/index.html and choose "Open with Live Server" to preview locally.')
body('Step 4: Check the terminal for WARNINGS (yellow) or PROBLEMS (red). Fix in source files, re-run build.')
body('Step 5: Commit and push to main branch. IMPORTANT: Commit the docs/ folder too - GitHub Pages serves it.')
body('Step 6: Wait 1-2 minutes, then visit https://wisrut.com/ to verify live.')

section('2.3 Draft Preview Build (For Review Before Publishing)', 2)
body('Run: py build.py --drafts  (or set environment variable WISRUT_DRAFTS=1)')
body('This creates a "noindex" build that includes draft questions and notes. Use for review only.')
body('WARNING: Do NOT commit or publish a draft build. Run normal build again before publishing.')

# ============================================================
# SECTION 3: FOLDER STRUCTURE - COMPLETE MAP
# ============================================================
section('3. Complete Folder Structure & Purpose')
folders = [
    ('ROOT FILES', ''),
    ('notes.csv', 'MASTER SPREADSHEET - one row per university note. Edit this daily.'),
    ('build.py', 'Main build script (1073 lines). Reads notes.csv, content/, legacy/, assets/ -> writes docs/.'),
    ('build_exams.py', 'Exam build script (800+ lines). Reads content/exams/* -> writes exam notes & tests to docs/.'),
    ('tools/check_links.py', 'Post-build validator. Checks every href/src in docs/ for dead links. Run after every build.'),
    ('', ''),
    ('ASSETS/ (Shared static files)', ''),
    ('assets/site.css', 'Single stylesheet for entire site. Versioned via MD5 hash in build.py.'),
    ('assets/test.js', 'Practice test engine: timer, pause/resume, scoring, AI question generation, localStorage persistence.'),
    ('assets/answer-upload.js', 'Handwritten answer tool: photos -> PDF with reference code (ESS-YYMMDD-XXXX) -> WhatsApp share.'),
    ('assets/dev.js', 'Developer dashboard tools: note drafting, search, free build, parts build, analytics.'),
    ('assets/dev_gate.js', 'Password dialog for /developers/ link. Loaded on-demand (not by regular visitors).'),
    ('assets/dev_page.html', 'Developer dashboard HTML structure.'),
    ('', ''),
    ('CONTENT/ (Source content - edit when adding notes)', ''),
    ('content/Kumaon_University_*/', '18 university study guide folders (B.Com, BBA, MBA). Each has one HTML file.'),
    ('content/UTU_MBA_*/', 'MBA semester guides (Sem 1-4). Each has one HTML file per subject.'),
    ('content/exams/', 'Competitive exam data - see Section 6 for full detail.'),
    ('content/school-notes/', 'CBSE Class 11/12 notes and curriculum config - see Section 7.'),
    ('', ''),
    ('DOCS/ (GENERATED - NEVER EDIT MANUALLY)', ''),
    ('docs/', 'Entire live website. Wiped and rebuilt every build. GitHub Pages serves this folder.'),
    ('docs/index.html', 'Home page.'),
    ('docs/notes/', 'University notes hub, selector, semester pages, subject pages, note pages.'),
    ('docs/exam-notes/', 'Exam notes hub + individual exam pages (UGC NET, UPSC, CBSE).'),
    ('docs/school-notes/', 'CBSE Class 11/12 subject pages, unit pages, lesson pages.'),
    ('docs/tests/', 'Practice test hub + individual test pages + test data JSON files.'),
    ('docs/current-affairs/', 'Margo current affairs (converted from legacy/margo.html).'),
    ('docs/search/', 'Margo AI search (converted from legacy/search.html).'),
    ('docs/developers/', 'Private developer dashboard (password protected).'),
    ('docs/about/, /contact/, /privacy/, /terms/, /support/, /for-business/, /report/', 'Static info pages.'),
    ('docs/site.css, /test.js, /answer-upload.js, /dev-gate.js', 'Copied from assets/ with version hashes.'),
    ('docs/_redirects, /CNAME, /.nojekyll, /robots.txt, /sitemap.xml', 'GitHub Pages config files.'),
    ('', ''),
    ('LEGACY/ (Original 6 files - NEVER EDIT)', ''),
    ('legacy/margo.html', 'Original current affairs app. Converted to /current-affairs/ by build.py.'),
    ('legacy/search.html', 'Original AI search app. Converted to /search/ by build.py.'),
    ('legacy/privacy.html', 'Original privacy policy. Converted to /privacy/ with Cloudflare analytics note added.'),
    ('legacy/terms.html', 'Original terms of use. Converted to /terms/.'),
    ('legacy/index.html', 'Original home page. Kept for reference.'),
    ('legacy/margo_brief.html', 'Original brief version. Kept for reference.'),
    ('', ''),
    ('TOOLS/', ''),
    ('tools/check_links.py', 'Link validator. Run after build. Exit code 0 = OK, 1 = problems found.'),
    ('', ''),
    ('VSCODE/', ''),
    ('.vscode/tasks.json', 'Defines Ctrl+Shift+B build task (runs build.py then check_links.py).'),
    ('.vscode/settings.json', 'Editor settings (format on save, etc.).'),
    ('.vscode/extensions.json', 'Recommended extensions: Live Server, Edit CSV, Rainbow CSV.'),
]
for name, desc in folders:
    if name == '':
        pdf.ln(2)
        continue
    if desc == '':
        pdf.set_font('Helvetica', 'B', 10)
        pdf.cell(0, 6, name, new_x='LMARGIN', new_y='NEXT')
        pdf.ln(1)
    else:
        pdf.set_font('Helvetica', 'B', 9)
        pdf.cell(45, 5.5, name)
        pdf.set_font('Helvetica', '', 9)
        pdf.multi_cell(0, 5.5, desc)
        pdf.ln(1)

# ============================================================
# SECTION 4: GOLDEN RULES (CRITICAL)
# ============================================================
section('4. Golden Rules - NEVER VIOLATE THESE')
rules = [
    'NEVER edit anything in docs/ - it is wiped and regenerated on every build.',
    'NEVER edit anything in legacy/ - these 6 files are the source of truth for Margo, Search, Privacy, Terms.',
    'NEVER rename or remove a published URL without adding a redirect in REDIRECTS list in build.py.',
    'NEVER change Margo or Search logic in this pass - only frame and styling.',
    'Notes must be in teacher own words or openly licensed. Link to teacher storage. Do NOT re-host other PDFs.',
    'Every note in notes.csv must have either a link (https://) OR a body_file (HTML in content/).',
    'Identical spelling groups notes together - write "Semester 3" the same way every single time.',
    'If a CSV cell contains a comma, wrap the whole cell in double quotes (Excel does this on CSV save).',
    'Developer passwords are Cloudflare Worker Secrets (DEV_PW_<code>). NEVER commit to repo or share in chat.',
    'Draft builds (--drafts) are for review only. NEVER publish them. Run normal build before deploy.',
]
for r in rules:
    bullet(r)

# ============================================================
# SECTION 5: NOTES.CSV - COMPLETE COLUMN REFERENCE
# ============================================================
section('5. notes.csv - Complete Column Reference')
body('This single CSV file controls ALL university notes on the site. 20+ notes currently. Each row = one note.')
body('Columns (in order):')

cols = [
    ('university', 'Exact university name. Example: "Kumaon University", "Uttarakhand Technical University". Must match exactly across rows to group correctly.'),
    ('course', 'Exact course name. Example: "B.Com (H)", "B.Com", "BBA", "MBA".'),
    ('semester', 'Exact semester label. Example: "Semester 1", "Semester 3", "Semester 5".'),
    ('subject', 'Exact subject name. Example: "Marketing for Beginners", "Advanced Accounting", "Financial Management".'),
    ('topic', 'Topic within subject. Example: "Study guide", "Unit 1: Introduction". Used for URL path.'),
    ('title', 'REQUIRED. Display title on note page. Example: "Marketing for Beginners: quick study guide". Rows without title are skipped.'),
    ('author', 'Teacher name. Shows "Wisrut" if empty. Example: "Amit Joshi", "Saurabh Das (Asst Professor)".'),
    ('updated', 'Date as YYYY-MM-DD. Example: "2026-10-15", "2026-12-20". Shows as "Updated 2026-10-15" on page.'),
    ('summary', 'Three lines in teacher own words. Shown in "In 3 lines" box on note page. Line breaks preserved.'),
    ('link', 'REQUIRED (unless body_file). Google Drive, Docs, PDF, or YouTube link. Must start with https://. For Drive PDFs: sharing must be "Anyone with the link can view" for preview to work.'),
    ('syllabus_url', 'Optional. Official syllabus link (https://). Shows "Official syllabus" button on note page.'),
    ('body_file', 'Optional. Filename of HTML file in content/ to show inline on note page. Example: "Kumaon_University_B.Com_Sem_1_Marketing_For_Beginners/MFB_for_KU_BCom_Sem_1.html". If file is a full HTML page, build keeps only <body>, drops its CSS/JS/first <h1>, scopes its CSS to .body class.'),
]
for col, desc in cols:
    pdf.set_font('Helvetica', 'B', 9)
    pdf.cell(30, 5.5, col)
    pdf.set_font('Helvetica', '', 9)
    pdf.multi_cell(0, 5.5, desc)
    pdf.ln(1)

body('URL Generation: /notes/college/<university>/<course>/<semester>/<subject>/<topic>/ (slugified, lowercase, hyphens). Duplicates get -2, -3 suffix with warning.')

# ============================================================
# SECTION 6: EXAM NOTES & PRACTICE TESTS - DEEP DIVE
# ============================================================
section('6. Exam Notes & Practice Tests - Complete Architecture')
body('All competitive exam content lives in content/exams/<exam-id>/. Each exam is self-contained.')

section('6.1 Exam Folder Structure', 2)
exam_folders = [
    ('content/exams/cbse-class-11-accountancy/', 'CBSE Class 11 Accountancy'),
    ('content/exams/cbse-class-11-business-studies/', 'CBSE Class 11 Business Studies'),
    ('content/exams/cbse-class-11-chemistry/', 'CBSE Class 11 Chemistry'),
    ('content/exams/cbse-class-11-economics/', 'CBSE Class 11 Economics'),
    ('content/exams/cbse-class-11-mathematics/', 'CBSE Class 11 Mathematics'),
    ('content/exams/cbse-class-11-physics/', 'CBSE Class 11 Physics'),
    ('content/exams/cbse-class-12-accountancy/', 'CBSE Class 12 Accountancy'),
    ('content/exams/cbse-class-12-business-studies/', 'CBSE Class 12 Business Studies'),
    ('content/exams/cbse-class-12-chemistry/', 'CBSE Class 12 Chemistry'),
    ('content/exams/cbse-class-12-economics/', 'CBSE Class 12 Economics'),
    ('content/exams/cbse-class-12-mathematics/', 'CBSE Class 12 Mathematics'),
    ('content/exams/cbse-class-12-physics/', 'CBSE Class 12 Physics'),
    ('content/exams/ugc-net-management/', 'UGC NET Management (Paper I & II)'),
    ('content/exams/upsc-prelims/', 'UPSC Civil Services Prelims (GS + CSAT)'),
    ('content/exams/upsc-mains/', 'UPSC Civil Services Mains (Essay paper)'),
    ('content/exams/upsc-management-optional/', 'UPSC Management Optional (Paper I & II)'),
]
for folder, name in exam_folders:
    bullet(f'{name}: {folder}')

section('6.2 Four Files Per Exam', 2)
files = [
    ('exam.json', 'Exam metadata: name, category, papers, tests, official_links, pattern_note, syllabus_note, show_exam_notes, order, about, pattern_table, reference_questions, reference_marks.'),
    ('syllabus.csv', 'Columns: paper, unit_code, unit, topic, note, note_status. Each row = one syllabus topic. If note column filled, creates a note page at /exam-notes/<exam-id>/<slug>/. note_status = "draft" or "reviewed" (shows "Draft" badge).'),
    ('questions.csv', 'Main question bank. Columns: id, paper, unit_code, topic, question, a, b, c, d, answer, explanation, difficulty, status. status = "draft" or "reviewed". All valid questions go to public site; draft questions marked to students.'),
    ('questions-extra-*.csv', 'Optional additional question banks (same format). Merged into main bank. Useful for separating reviewed vs new questions.'),
    ('notes/*.html', 'Short note files (one per topic with note in syllabus.csv). Plain HTML: h2, p, ul, table. Named exactly as in syllabus.csv note column.'),
]
for f, desc in files:
    pdf.set_font('Helvetica', 'B', 9)
    pdf.cell(35, 5.5, f)
    pdf.set_font('Helvetica', '', 9)
    pdf.multi_cell(0, 5.5, desc)
    pdf.ln(1)

section('6.3 exam.json - Complete Field Reference', 2)
json_fields = [
    ('id', 'Folder name (auto-set by build). Example: "ugc-net-management"'),
    ('name', 'Display name. Example: "UGC NET Management"'),
    ('category', 'Groups exams on /exam-notes/ and /tests/. Values: "UPSC Civil Services", "Class 11 Exams", "Class 12 Exams", "UGC NET", etc.'),
    ('papers', 'Object mapping paper keys to display names. Example: {"paper1": "Paper I: Teaching & Research Aptitude", "paper2": "Paper II: Management"}'),
    ('tests', 'Array of test objects. Each test defines a practice test configuration.'),
    ('  test.id', 'Unique test ID. Used in URL: /tests/<exam-id>/<test-id>/.'),
    ('  test.name', 'Display name. Example: "Full Mock Test", "Paper I Only"'),
    ('  test.minutes', 'Test clock duration in minutes. Example: 180 for 3 hours.'),
    ('  test.negative', 'Negative marking: "0", "1/3", "0.25". Converted to float 0-1.'),
    ('  test.qualifying', 'Optional qualifying percentage. Example: 40. Shows on start screen.'),
    ('  test.sections', 'Array of section objects. Each: paper, questions (target count), marks (per question).'),
    ('  test.reference_questions', 'Optional. Base exam question count (for scaling time when bank is smaller).'),
    ('  test.reference_marks', 'Optional. Base exam total marks (for scaling).'),
    ('  test.official', 'Boolean. true = real exam format, false = practice-only format.'),
    ('official_links', 'Array of {label, url} for official syllabus, notification, etc.'),
    ('show_exam_notes', 'Boolean (default true). If false, exam hidden from /exam-notes/ hub.'),
    ('order', 'Sort order on hub pages (lower = first).'),
    ('about', 'Optional description shown on exam page.'),
    ('pattern_note', 'Optional note below exam pattern table.'),
    ('syllabus_note', 'Optional note below syllabus list.'),
    ('pattern_table', 'Alternative to tests for pattern display. Array of {paper, pattern, marks, time}.'),
]
for f, desc in json_fields:
    pdf.set_font('Helvetica', 'B', 9)
    pdf.cell(40, 5.5, f)
    pdf.set_font('Helvetica', '', 9)
    pdf.multi_cell(0, 5.5, desc)
    pdf.ln(1)

section('6.4 Practice Test Engine - Complete Feature Set', 2)
body('The test engine (assets/test.js) is a sophisticated single-page application with these features:')

test_features = [
    'TIMING: Test clock (pausable) + Overall limit (1.67x test clock, rounded to nearest 30 min, minimum test clock). Overall clock runs continuously from start.',
    'QUESTION SELECTION: Random draw from question bank per section. If bank < target, uses all available and scales test clock proportionally. Shows available count on start screen.',
    'AI VARIATIONS (per attempt): ~15% current-affairs questions (recent India events, must include official source link in explanation). ~40% paraphrased stems (same options/answer). Request sends selected question text only - no student answers/results.',
    'AI FAILURE HANDLING: If generation fails, student can retry or continue with bank questions only.',
    'PROGRESS PERSISTENCE: All progress, generated questions, answers, results saved in browser localStorage only. Keyed by test ID. Survives browser close. Cleared on "Clear data" or manual localStorage clear.',
    'PRIVACY: Zero data sent to Wisrut servers. Answers, results, timing - all stay on student device.',
    'SCORING: Correct = +marks, Wrong = -marks * negative_marking, Unattempted = 0. Shows raw score, percentage, qualifying status.',
    'REVIEW MODE: After submit, shows every question with student answer, correct answer, explanation, difficulty, status (draft/reviewed). Unit-wise breakdown table.',
    'HISTORY: /tests/ page shows "Test History" section (hidden until attempts exist). Lists past attempts with date, score, time taken. Click to re-open review.',
    'ACCESSIBILITY: Keyboard navigable, ARIA labels, screen-reader friendly status announcements.',
    'OFFLINE CAPABILITY: Once loaded, test runs without network (except AI variations).',
]
for f in test_features:
    bullet(f)

# ============================================================
# SECTION 7: UPSC MAINS - SPECIAL FOCUS (USER REQUESTED)
# ============================================================
section('7. UPSC Mains - Essay Paper & Written Practice (DETAILED)')
body('The UPSC Mains Essay paper is unique - it is a WRITTEN paper, not objective. Wisrut provides a complete practice workflow:')

section('7.1 Exam Configuration (content/exams/upsc-mains/)', 2)
upsc_mains = [
    ('exam.json', 'Category: "UPSC Civil Services". show_exam_notes: true. Papers: {"essay": "Essay Paper"}. Tests: one test "Essay Practice" with sections targeting 8 questions (4 per section), 125 marks each, 180 minutes. official: false (not objective format).'),
    ('syllabus.csv', 'Paper: "essay". Units: Section A (Philosophical/Abstract topics), Section B (Contemporary/Current topics). Topics have note files in notes/.'),
    ('notes/*.html', 'Essay guidance notes: structure-of-an-essay.html, introduction-and-conclusion.html, time-plan-for-three-hours.html, what-the-reviewer-looks-at.html, examples-data-and-quotations.html, sample-inclusive-growth.html, sample-technology-human-development.html.'),
    ('questions.csv', 'Not used for Essay (no objective questions). Essay practice uses AI mock topic generation instead.'),
]
for f, desc in upsc_mains:
    pdf.set_font('Helvetica', 'B', 9)
    pdf.cell(30, 5.5, f)
    pdf.set_font('Helvetica', '', 9)
    pdf.multi_cell(0, 5.5, desc)
    pdf.ln(1)

section('7.2 AI Mock Essay Topic Generator', 2)
body('On /exam-notes/upsc-mains/ page, there is an "AI-generated mock essay topics" section:')
bullet('Button "Generate mock topics" sends a FIXED prompt to Worker /api/generate.')
bullet('Prompt asks for 4 mock topics for Section A and 4 for Section B.')
bullet('NO student data sent - only the fixed prompt.')
bullet('Generated topics displayed in two lists (Section A, Section B).')
bullet('Topics are NOT saved anywhere. Refresh = new request.')
bullet('Disclaimer shown: "These are not official UPSC questions. AI content can be wrong."')

section('7.3 Handwritten Answer Upload Tool (answer-upload.js)', 2)
body('This is a UNIQUE feature for Essay practice - students write by hand, create PDF, share with teacher:')
bullet('Trigger: In any note HTML, the exact marker <!--answer-upload--> is replaced with the upload tool.')
bullet('Student workflow:')
sub_bullet('1. Write essay by hand on paper (multiple pages).')
sub_bullet('2. Take clear photos of each page, in order.')
sub_bullet('3. Click "Add page photos" - selects multiple images.')
sub_bullet('4. Preview shows thumbnails. Can reorder, remove.')
sub_bullet('5. Click "Make PDF" - creates PDF in browser (jsPDF).')
sub_bullet('6. PDF gets reference code: ESS-YYMMDD-XXXX (e.g., ESS-261223-A7F2).')
sub_bullet('7. Click "Share on WhatsApp" - opens wa.me/918384849799 with pre-filled message containing reference code.')
sub_bullet('8. Teacher (Mr Amit Joshi) receives on WhatsApp, reviews, replies on WhatsApp.')
bullet('Privacy: Photos stay on student phone until shared. Wisrut NEVER receives or stores them. No upload to any server.')
bullet('PDF generation: Entirely client-side using jsPDF (bundled in answer-upload.js).')
bullet('Reference code format: ESS-YYMMDD-XXXX where XXXX = 4-char random hex.')
bullet('Teacher side: Manual review on WhatsApp. No Wisrut backend involvement.')
bullet('Fallback: If WhatsApp Web/share fails, "Download PDF" button saves file locally.')

section('7.4 Essay Guidance Notes (Content)', 2)
essay_notes = [
    ('structure-of-an-essay.html', 'Essay architecture: Introduction, Body (arguments/counter-arguments), Conclusion. Paragraph flow.'),
    ('introduction-and-conclusion.html', 'Hook techniques, thesis statement, concluding with forward-looking statement.'),
    ('time-plan-for-three-hours.html', 'Minute-by-minute plan: 30 min topic selection + outline, 120 min writing, 30 min review.'),
    ('what-the-reviewer-looks-at.html', 'UPSC evaluation criteria: Relevance, Coherence, Language, Originality, Balance.'),
    ('examples-data-and-quotations.html', 'Curated data points, quotes, case studies for common themes (democracy, technology, ethics).'),
    ('sample-inclusive-growth.html', 'Full worked sample essay on "Inclusive Growth" with annotations.'),
    ('sample-technology-human-development.html', 'Full worked sample essay on "Technology and Human Development" with annotations.'),
]
for f, desc in essay_notes:
    bullet(f'{f}: {desc}')

# ============================================================
# SECTION 8: OTHER EXAM TEST ASPECTS (DETAILED)
# ============================================================
section('8. Other Exam Test Aspects - Complete Detail')

section('8.1 UGC NET Management (Paper I & II)', 2)
ugc = [
    ('Papers', 'Paper I: Teaching & Research Aptitude (10 units). Paper II: Management (10 units).'),
    ('Tests', 'Full Mock Test (both papers, 150 questions, 180 min). Paper I Only (50 questions, 60 min). Paper II Only (100 questions, 120 min).'),
    ('Negative Marking', '1/3 (0.333) per wrong answer.'),
    ('Question Bank', '200+ questions across both papers. Mix of draft/reviewed.'),
    ('Notes', '20 topic notes (10 per paper) in content/exams/ugc-net-management/notes/. Cover teaching aptitude, research, comprehension, communication, math reasoning, logical reasoning, data interpretation, ICT, people/environment, higher education, management foundations, OB/HRM, strategic HRM, accounting, financial management, strategy/marketing, services marketing, statistics/OR, international business/MIS, entrepreneurship.'),
    ('AI Variations', 'Current-affairs questions drawn from recent UGC notifications, NEP updates, higher education policy.'),
]
for f, desc in ugc:
    bullet(f'{f}: {desc}')

section('8.2 UPSC Prelims (GS Paper I + CSAT Paper II)', 2)
upsc_prelims = [
    ('Papers', 'GS Paper I (100 questions, 200 marks, 120 min). CSAT Paper II (80 questions, 200 marks, 120 min, qualifying 33%).'),
    ('Tests', 'GS Full Mock (100 questions). CSAT Full Mock (80 questions). Subject-wise: History, Geography, Polity, Economy, Environment, Science, Current Affairs.'),
    ('Negative Marking', '1/3 (0.333) for both papers.'),
    ('Question Bank', 'questions.csv + questions-extra-p1-*.csv (environment, history/geo, polity/economy) + questions-extra-p2-*.csv (numeracy, reading, reasoning). Total 500+ questions.'),
    ('Notes', '25+ topic notes in content/exams/upsc-prelims/notes/: art-culture, econ-basics/budget/money/poverty, env-biodiversity/climate/ecology, fundamental-rights, geo-economic/india/physical, history-ancient/medieval/modern, polity-bodies/constitution/rights/state-local/union, sci-biology/physchem/tech.'),
    ('AI Variations', 'Current-affairs questions from PIB, ministry releases, major schemes, economic survey, budget highlights (last 6 months).'),
]
for f, desc in upsc_prelims:
    bullet(f'{f}: {desc}')

section('8.3 UPSC Management Optional (Paper I & II)', 2)
upsc_opt = [
    ('Papers', 'Paper I: Management Theory & OB. Paper II: Strategic Management, HRM, Accounting, Finance, Marketing, International Business.'),
    ('Tests', 'Paper I Concept Test, Paper II Concept Test, Full Mock (both papers).'),
    ('Negative Marking', '1/3.'),
    ('Notes', 'content/exams/upsc-management-optional/notes/: m2-strategy-tools.html (strategy frameworks), p2-management-functions.html, p2-motivation-theories.html, p2-ratio-analysis.html.'),
    ('Question Bank', 'Focused on conceptual clarity and application.'),
]
for f, desc in upsc_opt:
    bullet(f'{f}: {desc}')

section('8.4 CBSE Class 11 & 12 Concept-Check Tests', 2)
cbse_tests = [
    ('Format', '20 questions per subject, 20 minutes, no negative marking. "Concept-check" - quick recall, not full exam simulation.'),
    ('Subjects', 'Accountancy, Business Studies, Economics, Chemistry, Physics, Mathematics (both classes).'),
    ('Access', 'Linked from each subject page on /school-notes/class-11/<subject>/ and /school-notes/class-12/<subject>/.'),
    ('Test IDs', 'cbse-class-11-accountancy/concept-check, cbse-class-12-business-studies/concept-check, etc.'),
    ('Data Files', 'docs/tests/data/cbse-class-11-accountancy-concept-check.json, etc. Generated at build time.'),
    ('Question Source', 'Derived from syllabus units. Questions test basic concept understanding.'),
]
for f, desc in cbse_tests:
    bullet(f'{f}: {desc}')

# ============================================================
# SECTION 9: SCHOOL NOTES - CBSE CURRICULUM
# ============================================================
section('9. School Notes - CBSE Class 11 & 12 (2026-27 Session)')
body('Defined entirely in content/school-notes/curriculum-2026-27.json. Build script reads this and generates all pages.')

section('9.1 Curriculum JSON Structure', 2)
curr_fields = [
    ('academic_session', '"2026-27" - displayed on all school note pages.'),
    ('subjects', 'Array of 10 subject objects. Each has: slug, name, source_url (official CBSE PDF), units (object with "11" and "12" arrays of unit names), notes (optional per-grade note), lesson_pages (array of {unit, slug, file, title}), test_urls (concept-check test path per grade), test_attempts (questions per test, default 20).'),
]
for f, desc in curr_fields:
    bullet(f'{f}: {desc}')

section('9.2 Subjects Covered', 2)
subjects = [
    'Accountancy (Accounts) - 3 units (Cl 11), 4 units (Cl 12). Computerised Accounting alternative noted.',
    'Business Studies - 10 units (Cl 11), 12 units (Cl 12).',
    'Economics - 7 units (Cl 11), 6 units (Cl 12).',
    'Chemistry - 10 units (Cl 11), 10 units (Cl 12).',
    'Physics - 10 units (Cl 11), 10 units (Cl 12).',
    'Mathematics - 6 units (Cl 11), 13 units (Cl 12).',
    'Additional subjects defined in JSON but notes may be pending.',
]
for s in subjects:
    bullet(s)

section('9.3 Lesson Pages (Draft Notes)', 2)
body('Each unit can have a lesson page (HTML file in content/school-notes/class-<grade>/<subject>/notes/).')
body('Currently 40+ lesson pages exist (e.g., theoretical-framework.html, accounting-process.html, financial-statements.html for Class 11 Accountancy).')
body('All show "Draft note. Compare with official syllabus and prescribed textbook." banner.')
body('Concept-check test button on each subject page (20 questions).')

# ============================================================
# SECTION 10: MARGO AI TOOLS - CURRENT AFFAIRS & SEARCH
# ============================================================
section('10. Margo AI Tools - Current Affairs & Search')

section('10.1 Current Affairs (/current-affairs/)', 2)
ca_features = [
    'Source: legacy/margo.html converted by build.py convert_app() into shared layout.',
    'Daily exam-focused briefs for competitive exams (UPSC, UGC NET, State PSC, Banking, SSC).',
    'Single-page app: category filters (Polity, Economy, Environment, Science, International, etc.), bookmarks, search.',
    'Content fetched from Worker /api/generate with prompt for "today current affairs for exams".',
    'Shows date, category tags, one-paragraph summary, source link.',
    'Bookmarks saved in localStorage (browser only).',
    'AdSense enabled (ads_script=True in build).',
    'CSS from legacy file scoped to .app container (prevents style leakage).',
]
for f in ca_features:
    bullet(f)

section('10.2 AI Search (/search/)', 2)
search_features = [
    'Source: legacy/search.html converted by build.py convert_app() into shared layout.',
    'User asks question -> Worker /api/generate searches web -> returns article-style answer with numbered sources.',
    'Sources shown as clickable links with domain names.',
    'Follow-up questions supported (conversation context maintained in browser).',
    'AdSense enabled.',
    'CSS from legacy file scoped to .app container.',
    'No user tracking. Query sent to Worker, answer returned. No login required.',
]
for f in search_features:
    bullet(f)

section('10.3 Shared Backend (Cloudflare Worker)', 2)
worker_details = [
    ('URL', 'https://margo-api.amitjoshirdr.workers.dev (defined as WORKER_URL in build.py)'),
    ('Endpoints', '/api/generate (current affairs, search, essay mock topics, developer tools), /api/dev-login (developer auth)'),
    ('Secrets', 'DEV_PW_<code> for each developer, CF_API_TOKEN + CF_ACCOUNT_ID for owner analytics'),
    ('Cost', 'Cloudflare Workers free tier (100k requests/day). No server management.'),
    ('Reliability', 'Worker logs visible in Cloudflare dashboard. Build_exams.py tracks request volume/error rate in owner analytics.'),
]
for f, desc in worker_details:
    bullet(f'{f}: {desc}')

# ============================================================
# SECTION 11: DEVELOPER DASHBOARD - COMPLETE GUIDE
# ============================================================
section('11. Developer Dashboard (/developers/) - Complete Guide')

section('11.1 Access & Authentication', 2)
auth_details = [
    ('Entry Point', 'Footer link "Developers" -> opens password dialog (dev_gate.js loaded on-demand).'),
    ('Dialog', 'Asks for Developer Code + Password. Code dropdown not shown - must know your code.'),
    ('Storage', 'On success: code + password stored in sessionStorage (keys: wisrutdevcode, wisrutdevpassword). Tab-only.'),
    ('Auto-login', 'On revisit: dev_gate.saved() checks sessionStorage -> verifies with Worker -> auto-opens dashboard.'),
    ('Sign Out', 'Button clears sessionStorage, reloads page.'),
    ('Passwords', 'Cloudflare Worker Secrets: DEV_PW_DEV2403140001, DEV_PW_DEV2409270002, DEV_PW_DEV2502060003, DEV_PW_DEV2508220004, DEV_PW_DEV2512190005. Owner legacy secret DEV_PASSWORD still works until new one set.'),
]
for f, desc in auth_details:
    bullet(f'{f}: {desc}')

section('11.2 Five Developer Codes', 2)
dev_codes = [
    ('Developer 1', 'DEV2403140001'),
    ('Developer 2', 'DEV2409270002'),
    ('Developer 3', 'DEV2502060003'),
    ('Developer 4', 'DEV2508220004'),
    ('Developer 5 (OWNER)', 'DEV2512190005 - only code with owner: true flag'),
]
for name, code in dev_codes:
    bullet(f'{name}: {code}')

section('11.3 Five Tools', 2)
tools_detail = [
    ('1. Draft a Note', 'Generates study guide HTML from syllabus text. Fields: University, Course, Semester, Subject, Unit/Topic, Language, Exam Pattern, Syllabus Text (required), Previous-Year Questions (optional), Books/Resources (optional), Anything Else (optional). Sends to Worker /api/generate with structured prompt. Returns HTML. Preview, copy, download, print.'),
    ('2. Free Search', 'Same as public /search/ but in dashboard. Question -> Worker -> sourced answer.'),
    ('3. Build Anything', 'Three modes: Complete HTML Page, Code, Plain Text. Free-form request -> Worker -> result. Preview in iframe (sandboxed).'),
    ('4. Build in Parts', 'For large pages. Step 1: Idea/Context (large textarea, can paste syllabus/facts). Step 2: "Make a plan" -> Worker returns numbered plan. Step 3: "Build next part" iteratively. Each part appended to code textarea. Can "Redo last part", "Preview" (iframe), "Copy", "Download", "Start over". Work saved in localStorage per developer.'),
    ('5. Web Analytics (OWNER ONLY)', 'Shows Cloudflare Web Analytics: visits, page views, daily trends, top pages, countries, devices, referrers, page views/visit. Also Margo/Search request volume and error rate. Date range: Last 7 days / Last 30 days. Requires CF_API_TOKEN (Account Analytics Read) and CF_ACCOUNT_ID secrets.'),
]
for name, desc in tools_detail:
    bullet(f'{name}:')
    sub_bullet(desc)

section('11.4 Tile Customisation', 2)
body('Each developer can customise their dashboard tiles (saved in localStorage key: wisrutdevtiles-<code>):')
bullet('Hide/Show any tile (checkbox)')
bullet('Change tile colour: Green, Blue, Amber, Rose, Violet, Grey (dropdown)')
bullet('Reorder tiles: "Earlier" / "Later" buttons')
bullet('Reset to default: "Reset to the default" button clears localStorage')

# ============================================================
# SECTION 12: BUILD PROCESS - INTERNAL DETAILS
# ============================================================
section('12. Build Process - What Happens Internally')

section('12.1 build.py - Main Build Flow', 2)
build_steps = [
    '1. Delete docs/ folder completely (shutil.rmtree).',
    '2. Create fresh docs/ directory.',
    '3. Load notes.csv -> list of note dicts (load_notes). Validates links, warns on missing link/body_file.',
    '4. Build tree: University -> Course -> Semester -> Subject -> Notes (build_tree).',
    '5. Build home page (build_home).',
    '6. Build school notes (build_school_notes) from curriculum JSON.',
    '7. Convert legacy/margo.html -> /current-affairs/ (convert_app).',
    '8. Convert legacy/search.html -> /search/ (convert_app).',
    '9. Convert legacy/privacy.html -> /privacy/ (convert_policy + PRIVACY_EXTRA for Cloudflare analytics).',
    '10. Convert legacy/terms.html -> /terms/ (convert_policy).',
    '11. Build all university notes pages (build_notes):',
    '    - /notes/university/ (selector + all semesters list + JS tree)',
    '    - Semester pages: /notes/college/<uni>/<course>/<sem>/',
    '    - Subject pages: /notes/college/<uni>/<course>/<sem>/<subj>/',
    '    - Note pages: /notes/college/<uni>/<course>/<sem>/<subj>/<topic>/',
    '12. Build info pages (build_info): /about/, /contact/, /report/, /support/, /for-business/.',
    '13. Build developer dashboard (build_developers): /developers/, /dev-gate.js.',
    '14. Build exam pages (build_exam_pages -> build_exams.py build()): /exam-notes/, /tests/, test data JSON.',
    '15. Write support files (write_support_files): site.css, _redirects, CNAME, .nojekyll, robots.txt, sitemap.xml.',
    '16. Print summary: "Built X notes and Y pages into docs." + warnings list.',
]
for step in build_steps:
    bullet(step)

section('12.2 Key Build Functions', 2)
funcs = [
    ('slug(s)', 'Lowercase, non-alphanumeric -> hyphen, strip hyphens. Fallback: "item-" + MD5 hash for non-Latin names.'),
    ('shell()', 'Returns full HTML page with shared header/footer, nav, search form, analytics script. Parameters: title, desc, body, path, active, wide, app, head_extra, ads_script, index.'),
    ('doc()', 'Simple article page: <article class="doc"><h1>...</h1>...</article> wrapped in shell.'),
    ('crumbs()', 'Breadcrumb HTML: "Home > Notes > University > ..."'),
    ('clean_body()', 'Processes body_file HTML: strips comments, scopes CSS to .body, converts first <h1> to <h2 class="guide-title">, keeps scripts, warns on external JS/gradients/animations.'),
    ('publish_assets()', 'Copies relative images/assets from content/ to docs/files/<folder>/ and rewrites src/href. Warns on >400KB files.'),
    ('note_page()', 'Generates individual note page: breadcrumbs, title, author/meta, 3-line summary, Drive preview iframe, "Open full note" button, body_file content (if any), syllabus link, prev/next nav.'),
    ('build_notes()', 'Orchestrates all university pages. Creates JS tree for selector (HUB_JS).'),
    ('convert_app()', 'Converts legacy margo/search: extracts <style> (drops first body{} rule), extracts <body> after first <h1>, removes ad slots/old footer, wraps in shell with app=True, wide=True.'),
    ('convert_policy()', 'Converts legacy privacy/terms: extracts <div class="page">, replaces [your.email@example.com] and "Last updated:" placeholder, wraps in shell.'),
]
for f, desc in funcs:
    pdf.set_font('Helvetica', 'B', 9)
    pdf.cell(30, 5.5, f)
    pdf.set_font('Helvetica', '', 9)
    pdf.multi_cell(0, 5.5, desc)
    pdf.ln(1)

section('12.3 build_exams.py - Exam Build Flow', 2)
exam_build = [
    '1. load_exams() scans content/exams/*/ for exam.json.',
    '2. For each exam: reads syllabus.csv -> builds unit map. Reads questions.csv + questions-extra-*.csv -> builds question bank (validates: id unique, paper in exam.json, unit_code in syllabus, question text, options A&B filled, answer matches filled option). Counts draft/reviewed.',
    '3. Processes tests from exam.json: validates sections, calculates available questions per section, scales time if bank smaller, computes max_marks, official_marks.',
    '4. build() writes:',
    '   - /exam-notes/ hub (cards per exam category)',
    '   - /exam-notes/<exam-id>/ (pattern table, syllabus list with note links, official links)',
    '   - Topic note pages: /exam-notes/<exam-id>/<slug>/ (with answer-upload if <!--answer-upload--> in HTML)',
    '   - /tests/ hub (grouped by category: UPSC Civil Services, CBSE Class 11, CBSE Class 12, others)',
    '   - Individual test pages: /tests/<exam-id>/<test-id>/ (with test-config JSON embedded)',
    '   - Test data JSON: /tests/data/<exam-id>-<test-id>.json (all questions for that test papers)',
    '5. Returns list of all generated URLs for sitemap.',
]
for step in exam_build:
    bullet(step)

# ============================================================
# SECTION 13: DEPLOYMENT & HOSTING
# ============================================================
section('13. Deployment & Hosting - GitHub Pages + Cloudflare')

section('13.1 GitHub Pages Setup', 2)
gh_steps = [
    'Repository: amitjoshirdr/wisrut.com',
    'Branch: main, Folder: /docs (configured in Settings > Pages > Build and deployment)',
    'Custom domain: wisrut.com (CNAME file in docs/ keeps it set)',
    'HTTPS: Enforce HTTPS ticked (available after DNS propagates)',
    'DNS (Cloudflare): 4 A records -> 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 (GitHub Pages IPs). www CNAME -> amitjoshirdr.github.io.',
    'Deploy: Push docs/ folder to main. GitHub Actions builds Jekyll (but .nojekyll disables it). Site live in 1-2 minutes.',
    'Rollback: GitHub commit history -> Revert commit -> auto-redeploy.',
]
for step in gh_steps:
    bullet(step)

section('13.2 Redirects for Old URLs', 2)
body('GitHub Pages does not read _redirects. Build creates META REFRESH pages for each:')
redirects = [
    '/margo.html -> /current-affairs/',
    '/search.html -> /search/',
    '/privacy.html -> /privacy/',
    '/terms.html -> /terms/',
]
for r in redirects:
    bullet(r)
body('_redirects file also written (for future Cloudflare Pages/Netlify migration).')

# ============================================================
# SECTION 14: TROUBLESHOOTING & COMMON ISSUES
# ============================================================
section('14. Troubleshooting - Common Issues & Fixes')

issues = [
    ('WARNING: note "X" has neither link nor body_file', 'Add a https:// link in link column OR a body_file path in notes.csv.'),
    ('WARNING: body_file "X" was not found in content/', 'Check spelling, case, path. Use full path from content/ root (e.g., "Kumaon_University_B.Com_Sem_1_Marketing_For_Beginners/MFB_for_KU_BCom_Sem_1.html").'),
    ('WARNING: legacy/margo.html: email replaced 0 time(s)', 'legacy/margo.html must contain [your.email@example.com] placeholder for build to replace with actual contact email.'),
    ('PROBLEM: dead link: /something', 'Run py tools/check_links.py. Fix link in source (notes.csv, body_file HTML, or build.py REDIRECTS).'),
    ('PROBLEM: missing <header class="top">', 'Page missing shared header. Check build.py shell() call.'),
    ('PROBLEM: missing google-adsense-account meta tag', 'Every page needs <meta name="google-adsense-account" content="ca-pub-8690358052933130">.'),
    ('Build fails with Python error', 'Check Python 3.8+. Run py build.py manually to see full traceback.'),
    ('Live Server shows old content', 'Hard refresh (Ctrl+F5). Live Server caches. Restart Live Server.'),
    ('GitHub Pages not updating', 'Check Actions tab for build status. Ensure docs/ folder committed. Wait 2-3 minutes.'),
    ('Developer login fails', 'Verify DEV_PW_<code> secret exists in Cloudflare Worker. Check code spelling (uppercase).'),
    ('Test page shows "Loading the test..." forever', 'Check browser console for JS errors. Verify /tests/data/<exam>-<test>.json exists and is valid JSON.'),
    ('AI mock topics not generating', 'Check Worker logs. Verify WORKER_URL in build.py matches deployed Worker.'),
    ('Answer upload PDF not creating', 'Check browser console. jsPDF may fail on very large images. Try smaller photos.'),
]
for issue, fix in issues:
    pdf.set_font('Helvetica', 'B', 9)
    pdf.cell(0, 5.5, issue, new_x='LMARGIN', new_y='NEXT')
    pdf.set_font('Helvetica', '', 9)
    pdf.multi_cell(0, 5.5, f'Fix: {fix}')
    pdf.ln(2)

# ============================================================
# SECTION 15: QUICK REFERENCE - ALL KEY URLS
# ============================================================
section('15. Quick Reference - All Key URLs')
urls = [
    ('Home', '/'),
    ('Notes Hub', '/notes/'),
    ('University Selector', '/notes/university/'),
    ('Exam Notes Hub', '/exam-notes/'),
    ('School Notes Hub', '/school-notes/'),
    ('Practice Tests Hub', '/tests/'),
    ('Current Affairs (Margo)', '/current-affairs/'),
    ('AI Search (Margo)', '/search/'),
    ('Support/Donate', '/support/'),
    ('About Wisrut', '/about/'),
    ('Contact', '/contact/'),
    ('Report a Problem', '/report/'),
    ('Privacy Policy', '/privacy/'),
    ('Terms of Use', '/terms/'),
    ('For Business (RupForm)', '/for-business/'),
    ('Developers (Private)', '/developers/'),
    ('', ''),
    ('University Note Pattern', '/notes/college/<university>/<course>/<semester>/<subject>/<topic>/'),
    ('Exam Note Pattern', '/exam-notes/<exam-id>/<topic-slug>/'),
    ('Test Pattern', '/tests/<exam-id>/<test-id>/'),
    ('School Lesson Pattern', '/school-notes/class-<grade>/<subject>/<lesson-slug>/'),
]
for name, url in urls:
    if name == '':
        pdf.ln(3)
        continue
    pdf.set_font('Helvetica', 'B', 9)
    pdf.cell(50, 5.5, name)
    pdf.set_font('Helvetica', '', 9)
    pdf.cell(0, 5.5, url, new_x='LMARGIN', new_y='NEXT')

# ============================================================
# SECTION 16: FILE OWNERSHIP & EDIT PERMISSIONS
# ============================================================
section('16. File Ownership - Who Edits What')
ownership = [
    ('notes.csv', 'YES - Content Editor', 'Daily driver. Add/edit note rows.'),
    ('content/ (all subfolders)', 'YES - Content Editor', 'HTML study guides, exam notes, question CSVs, school lesson pages.'),
    ('assets/site.css', 'RARELY - Developer', 'Global styling changes only.'),
    ('build.py', 'RARELY - Developer', 'New page types, redirect changes, structural changes.'),
    ('build_exams.py', 'RARELY - Developer', 'New exam features, test engine changes.'),
    ('tools/check_links.py', 'NO', 'Validator only.'),
    ('legacy/', 'NEVER', 'Source of truth for 4 pages. Do not touch.'),
    ('docs/', 'NEVER (GENERATED)', 'Wiped every build. GitHub Pages serves this.'),
    ('.vscode/', 'RARELY - Developer', 'VS Code config (tasks, extensions, settings).'),
]
for f, perm, desc in ownership:
    pdf.set_font('Helvetica', 'B', 9)
    pdf.cell(35, 5.5, f)
    pdf.set_font('Helvetica', '', 9)
    pdf.cell(55, 5.5, perm)
    pdf.multi_cell(0, 5.5, desc)
    pdf.ln(1)

# ============================================================
# SECTION 17: PRIVACY & DATA PHILOSOPHY
# ============================================================
section('17. Privacy & Data Philosophy')
privacy_points = [
    'NO COOKIES: Cloudflare Web Analytics uses no cookies. No tracking across sites.',
    'NO SERVER LOGS: GitHub Pages serves static files. No application server logging requests.',
    'STUDENT TEST DATA: 100% in browser localStorage. Never sent to Wisrut. Survives browser restart. User controls clearance.',
    'ANSWER UPLOAD: Photos stay on device until student explicitly shares via WhatsApp. Wisrut never receives them.',
    'AI QUERIES: Search/Current Affairs send only the question/prompt to Worker. No user identity, no history.',
    'DEVELOPER AUTH: Password verified by Worker. Session stored in sessionStorage (tab-only, cleared on close).',
    'THIRD PARTIES: Google AdSense (ads), Cloudflare (analytics/CDN), WhatsApp (answer sharing). Each has own policy.',
    'CONTACT EMAIL: wisdomroots@outlook.com - only used for teacher enquiries, problem reports, business enquiries.',
]
for p in privacy_points:
    bullet(p)

# ============================================================
# SECTION 18: FINAL NOTES & PHILOSOPHY
# ============================================================
section('18. Final Notes & Project Philosophy')
final_points = [
    'DESIGNED FOR NON-PROGRAMMERS: Daily work = editing a spreadsheet (notes.csv) and HTML files. No command line needed after setup (Ctrl+Shift+B does everything).',
    'TWO PYTHON SCRIPTS ONLY: build.py (1073 lines) + build_exams.py (800+ lines). Standard library only. Zero npm/pip dependencies. Runs on any Python 3.8+.',
    '100% STATIC SITE: No database, no PHP, no Node, no server-side rendering. GitHub Pages serves plain HTML/CSS/JS. Fast, free, secure, version-controlled.',
    'AI ON THE SIDE: All AI features (Margo, test variations, developer tools) run on a separate Cloudflare Worker. Static site just calls API. Worker can be updated independently.',
    'TEACHER-CENTRIC: Notes written by teachers in their own words. Files hosted on teacher Google Drive. Wisrut aggregates and presents - does not re-host content.',
    'STUDENT-FIRST: No login required for students. No tracking. Tests run offline-capable. Ads are light (AdSense auto). Support is optional (Razorpay).',
    'PRIVACY BY DESIGN: Cookie-less analytics. Local-only test data. No third-party scripts except AdSense/Cloudflare beacon. Transparent about what little data exists.',
    'EXTENSIBLE: New exams = new folder in content/exams/. New universities = new rows in notes.csv. New school subjects = edit curriculum JSON. No code changes needed.',
    'VERSION CONTROLLED: Every content change is a Git commit. Full history. Easy rollback. Collaborative via PRs if needed.',
    'SINGLE SOURCE OF TRUTH: notes.csv for university notes. curriculum-2026-27.json for school. exam.json/syllabus.csv/questions.csv for exams. No duplication.',
]
for p in final_points:
    bullet(p)

body('---')
body('This document generated from repository source on 23 December 2026.')
body('Repository: github.com/amitjoshirdr/wisrut.com')
body('Live site: https://wisrut.com/')
body('Contact: wisdomroots@outlook.com')

pdf.output('Wisrut_Project_Overview.pdf')
print('PDF created successfully!')
print(f'Pages: {pdf.pages_count}')