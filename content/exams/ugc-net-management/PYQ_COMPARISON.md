# UGC NET Management - PYQ Comparison Analysis

## Focus: Dec 2026 (recent exam) is the main reference

## Question bank files in this folder
- `questions.csv` - main question bank (single-answer MCQ)
- `questions-extra-pyq.csv` - PYQ question bank (single-answer MCQ from PYQ papers)
- `questions-typed-images.json` - image-based questions (graph/raster/vector figures) that the Test sources from

## Level & type comparison (Dec 2026 vs other PYQ papers)

### Dec 2026 (main focus)
- Source: `Mix/PYQ/Dec 2026/Question_Paper.pdf`, `Answers.xlsx`, `Answers.pdf`
- Question IDs range: 48180482593... (from Answers.xlsx)
- Papers: Paper 1 (Teaching & Research Aptitude) + Paper 2 (Management)
- Includes image/graph/raster/vector based questions

### Other PYQ papers (reference)
- June 2026 S2: `Mix/PYQ/UGC-NET-Management-Question-Paper-29-June-2026-S2-exam.pdf`
- Dec 2025: `Mix/PYQ/UGC-NET-Management-December-2025-Question-Paper.pdf`
- June 2025: `Mix/PYQ/UGC-NET-Management-June-202528-June-Question-Paper.pdf`, `UGC-Net-Official-Paper-Management-held-on-28-June-2025.pdf`
- June 2024: `Mix/PYQ/Management-Question-Paper-June-2024.pdf`
- June 2023: `Mix/PYQ/UGC-NET-MANAGEMENT-16-JUNE-2023-Paper-1.pdf`
- March 2023: `Mix/PYQ/UGC-NET-Code-17-Management-12th-March-2023-Question-Paper.pdf`
- 2023 Paper II: `Mix/PYQ/J 01718 Paper II Management.pdf`
- Paper I sets: `Mix/PYQ/J 00018 Paper I Set P.pdf`, `J 00018 Paper I Set Q.pdf`

### Observations to capture
- Difficulty shift: compare Dec 2026 vs earlier papers (Easy/Medium/Hard distribution)
- Question type mix: single-answer MCQ vs image-based (graph/raster/vector) - Dec 2026 has more figure-based items
- Paper 1 (teaching/research aptitude) vs Paper 2 (Management) split
- Topic coverage changes across years
- New topics introduced in Dec 2026 not present in earlier PYQs

### Image-based questions handling
- Graph/Raster/Vector image based questions cannot be stored in CSV (no image support in CSV text fields)
- Stored separately in `questions-typed-images.json`
- Format: typed question object with an `image` field pointing to the figure (raster/vector/graph)
- The Test sources from this file to generate such questions
- Image assets should be placed in `content/exams/ugc-net-management/` (or a subfolder) and referenced by relative path

## Notes
- Mix folder is reference only; question bank lives here in the UGC Net exam folder
- Dec 2026 is the main focus for current exam pattern
