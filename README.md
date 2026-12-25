# Wisrut site

This folder builds wisrut.com. You edit one spreadsheet (`notes.csv`), run one command, and the whole site is rebuilt into `docs/`. The site is hosted on GitHub Pages, which serves the `docs/` folder.

## What each folder is

| Name | What it is | Do you edit it? |
|---|---|---|
| `notes.csv` | One row per note. This is where you add notes. | Yes |
| `content/` | Optional small HTML files that show note text directly on a page. | Yes, when needed |
| `assets/site.css` | The one stylesheet for the whole site. | Rarely |
| `build.py` | The script that builds the site. | Rarely |
| `tools/check_links.py` | Finds dead links and leftover problems. | No |
| `legacy/` | The six original files. Kept as the source for Margo, Search, Privacy and Terms. | **Never** |
| `docs/` | The finished website. Generated. GitHub Pages serves this folder. | **Never** |

The folder must be called `docs`. GitHub Pages can only serve the repo root or a folder with that name.

## One-time setup

1. Install Python 3.8 or newer from python.org. On Windows, tick "Add Python to PATH" and the `py` launcher.
2. Install Visual Studio Code and open this folder in it.
3. When VS Code offers the recommended extensions, accept them. You get Live Server, a CSV editor and CSV colouring.

## The everyday loop

1. Open `notes.csv` and add or change rows.
2. Press **Ctrl+Shift+B**. This builds the site and then checks the links.
3. Right-click `docs/index.html` and choose **Open with Live Server** to preview. Check a note on a narrow window.
4. If the checker reports a problem, fix it and press Ctrl+Shift+B again.
5. Commit and push. Commit the `docs/` folder too, because GitHub Pages serves it.

You can also run the steps by hand: `py build.py` then `py tools/check_links.py` on Windows, or `python3 build.py` then `python3 tools/check_links.py` elsewhere.

## notes.csv columns

| Column | What to enter |
|---|---|
| `university`, `course`, `semester`, `subject`, `topic` | Exact names. **Identical spelling groups notes together**, so write "Semester 3" the same way every time. |
| `title` | The note title. Rows without a title are skipped. |
| `author` | The teacher's name. Shows "Wisrut" if empty. |
| `updated` | Date as `YYYY-MM-DD`. |
| `summary` | Three lines in the teacher's own words. |
| `link` | Google Drive, Docs, PDF or YouTube link. Starts with `https://`. For Drive PDFs, set sharing to **Anyone with the link can view** so the preview shows on the page. |
| `syllabus_url` | Optional. Official syllabus link. |
| `body_file` | Optional. File name of a small HTML file in `content/` to show text directly on the page. |

Every row needs a `link` or a `body_file`, otherwise the build prints a warning.

If a cell contains a comma, put the whole cell in double quotes. A spreadsheet program does this for you when you save as CSV (UTF-8).

A note can show a full HTML study guide from `content/`. If the file is a complete web page, the build keeps only its body and drops its own style, scripts and first heading.

## Question types

See `QUESTION_TYPES.md` for the new objective question types stored in `questions-typed.json`. Run `python3 build.py --drafts` to build the demo exam under `content/exams/_demo-question-types/`. Open `tools/marking_selftest.html` with Live Server to check the marking functions.

GitHub Pages has no private preview for a branch, so test locally with Live Server first.

1. Make a copy of the repo before you start.
2. Make sure the repo has no old `site/` folder. Delete it if it is there. The new build writes to `docs/`.
3. Commit and push the `docs/` folder to `main`.
4. On github.com open the repo, then **Settings > Pages**. Under **Build and deployment** set **Source** to **Deploy from a branch**, **Branch** to `main` and the folder to `/docs`. Click **Save**.
5. Under **Custom domain** the value should be `wisrut.com`. The `CNAME` file in `docs/` keeps it there. Tick **Enforce HTTPS** when GitHub allows it.
6. Wait a minute or two, then open `https://wisrut.com/`. Test Home, a note, Current affairs, Search, Support, and an old address such as `/margo.html`.

**Rollback:** on github.com open the commit history, find the commit before the restructure, and use **Revert** on it. GitHub Pages redeploys within a minute or two.

DNS stays as it is in Cloudflare: four `A` records to GitHub's addresses and a `www` CNAME to `amitjoshirdr.github.io`.

## Old addresses

GitHub Pages does not read `_redirects`. For each old address (`/margo.html`, `/search.html`, `/privacy.html`, `/terms.html`) the build writes a small page that sends visitors to the new address. The `REDIRECTS` list in `build.py` controls this.

## Pages and addresses

| Page | Address |
|---|---|
| Home | `/` |
| Notes hub | `/notes/` |
| Exam notes | `/exam-notes/` |
| University notes and semester selector | `/notes/university/` |
| School notes | `/school-notes/` |
| Test yourself | `/tests/` |
| Current affairs | `/current-affairs/` |
| Search | `/search/` |

Individual university notes keep their existing addresses under `/notes/college/`.

## Rules

- Never edit anything in `docs/`. It is wiped on every build.
- Never edit anything in `legacy/`.
- Never rename or remove a published address without adding a redirect for the old one (add it to `REDIRECTS` in `build.py`).
- Do not change Margo or Search logic in this pass. Frame and styling only.
- Notes must be in the teacher's own words or openly licensed. Link to files on the teacher's own storage. Do not re-host other people's PDFs or question papers.

## Developers area

Open it from the footer link Developers. Sign in with a developer code and a password.

| Developer | Code |
|---|---|
| Developer 1 | DEV2403140001 |
| Developer 2 | DEV2409270002 |
| Developer 3 | DEV2502060003 |
| Developer 4 | DEV2508220004 |
| Developer 5 (owner) | DEV2512190005 |

- A developer's password is a Secret in the Worker named `DEV_PW_<code>`, for example `DEV_PW_DEV2403140001`.
- The owner's older secret `DEV_PASSWORD` still works until `DEV_PW_DEV2512190005` is set.
- The list of codes is in `worker_dev.js` (`DEVELOPER_CODES`, `OWNER_CODE`).
- Each developer chooses their tiles, colours and order. This is saved in their own browser.
- The Visitors tile is for the owner only. It needs two more Worker secrets: `CF_API_TOKEN` (permission Account, Account Analytics, Read) and `CF_ACCOUNT_ID`.
- Never paste passwords or tokens into a chat or a file in the repository.

## Exam notes and practice tests

Everything lives in `content/exams/<exam-id>/` and is built by `build_exams.py` (called from `build.py`).

| File | What it holds |
| --- | --- |
| `exam.json` | Exam name, papers, official links, and the tests: minutes, negative marking (`"0"`, `"1/3"`), `qualifying` percent, and sections (paper, question target, marks per question). Optional `reference_questions` and `reference_marks` preserve the base exam pattern when a practice test has a different question target. `official: false` marks a test that is not in the real exam format. |
| `syllabus.csv` | `paper, unit_code, unit, topic, note, note_status`. A topic with a `note` file gets a page; `note_status` is `draft` or `reviewed`. |
| `questions.csv` | The question bank: `id, paper, unit_code, topic, question, a, b, c, d, answer, explanation, difficulty, status` plus the tracking columns below. |
| `notes/*.html` | One short note per topic, named in `syllabus.csv`. Plain HTML (h2, p, ul, table). |

`content/exams/upsc-mains/` holds the UPSC Civil Services Mains Essay paper notes. AI-generated mock topics are disabled; the Essay page shows only the syllabus, notes and handwritten answer upload tool. In a note fragment, the exact marker `<!--answer-upload-->` adds the handwritten answer tool. It makes a PDF in the browser with a reference code in the form `ESS-YYMMDD-XXXX`; the student shares it with the teacher on WhatsApp. Photos and PDFs are not sent to or stored by Wisrut. Keep new exam notes marked `draft` until their content has been checked.

Use the category `UPSC Civil Services` for every exam related to the UPSC Civil Services Examination, including Prelims and all Mains papers and optional subjects. Use `Class 11 Exams` for all CBSE Class 11 exams and `Class 12 Exams` for all CBSE Class 12 exams.

* `status` in `questions.csv` is `draft` or `reviewed`. All valid questions are used on the public site; students are told when a question is still awaiting review.
* `python3 build.py --drafts` (or `WISRUT_DRAFTS=1`) makes a `noindex` preview build. **Do not commit or publish it.** Run the normal build again before publishing.
* Question ids (for example `UGCM-P2-014`) must be unique. `unit_code` must exist in `syllabus.csv` for that paper. The build prints a WARNING and skips any row it cannot use.
* Tests draw questions at random from the available question bank only. No AI variations, current-affairs questions or paraphrases are requested; answers and results stay in this browser and are never sent to Wisrut.
* Test clock: scales with the question count relative to its reference pattern, counts only while the test runs, and stops on pause. The overall limit is 1.67 times the test-clock duration, rounded to the nearest half hour and kept longer than the test clock; it runs continuously from the start. Progress and results for an in-progress attempt are kept only in the student's browser (`localStorage`); answers and results are not sent to Wisrut.
* Live AI question generation is disabled on 25 December 2026 by the owner (`LIVE_AI_QUESTIONS = false` in `assets/test.js` and `build_exams.py`). It can be re-enabled by setting both constants to `true`; no other code change is needed.

## Question tracking columns and difficulty scale

Every `questions.csv` and `questions-extra-*.csv` ends with seven tracking columns, in this order, after the existing columns:

| Column | Meaning |
| --- | --- |
| `subject` | The subject for the exam (for example "Management" for UGC NET Management, the paper name for UPSC GS, the subject name for CBSE). |
| `date_added` | The date the file was first added, in `YYYY-MM-DD` (from git; empty if history is unavailable). |
| `added_by` | Who added it: `Human`, `AI` or `unknown` (existing rows are `unknown`). |
| `model` | The AI model used, when `added_by` is `AI`; empty otherwise. |
| `reviewed_by` | Who reviewed it; empty until reviewed. |
| `reviewed_on` | The review date in `YYYY-MM-DD`; empty until reviewed. |
| `source` | Where the question came from; empty unless needed. |

The build reads `difficulty` and accepts exactly these seven values case-insensitively, storing them in this casing: Too easy (almost every prepared student gets it right), Easy (most prepared students get it right), Medium (about half get it right), Hard (a few prepared students get it right), Very hard (only strong candidates get it right), Exceptional (only the very best candidates get it right), Legendary (so rare that most candidates never see it). Any other value is kept as written and the build prints a WARNING naming the file and question id. The build shows the stored difficulty in the test review screen.

The seven tracking columns never reach students: the build ignores them when it writes `/tests/data/*.json`, pages and the sitemap. The only difference in the test data is the difficulty value capitalised. Rows marked `reviewed` need both `reviewed_by` and `reviewed_on`; a reviewed row with either empty, or any row with an empty `date_added`, prints a WARNING but does not fail the build. The columns stay UTF-8 with BOM where Excel needs it, and CRLF line endings where the file has them.

The same extra fields are not added to `questions-typed*.json` yet; that will happen in a later step, so do not add them there by hand.

## Automatic checks

Every push and pull request to `main` runs `.github/workflows/checks.yml` (GitHub Actions). It compiles the build scripts, rebuilds `docs/`, checks links, runs policy checks and a Playwright smoke test, and writes build warnings to the job summary. GitHub emails the owner if a run fails.

Run the same checks locally:

    python3 -m py_compile build.py build_exams.py
    python3 build.py
    python3 tools/check_links.py
    python3 tools/policy_checks.py

A failure prints `FAIL: <plain-English reason>` and exits with code 1. Fix the reported problem and re-run; do not hide a failure. Read the GitHub Actions result in the Actions tab of the repository; GitHub sends an email to the owner on failure.

`tools/policy_checks.py` verifies: UGC NET uses no negative marking; UPSC Prelims GS/CSAT use 1/3 negative marking and CSAT qualifies at 33%; nothing under `legacy/` changed (unless the commit message contains `[legacy-ok]`); Margo/Search script blocks are byte-identical in `docs/`; `docs/` is up to date with the build; only allowed external hosts load in `docs/`; and `assets/site.css` has no `@font-face`, `@import` or `@keyframes`. `tools/marking_selftest.html` is noted as not run in CI yet.

`tools/smoke_test.py` opens the home page, `/notes/`, `/exam-notes/`, `/tests/`, the first test page and `/exam-notes/upsc-mains/` at a 360 px phone viewport and confirms HTTP 200, no JavaScript errors, no horizontal scroll, and no request to the Worker on test and Essay pages.
