# Question types

Single-answer questions stay in the CSV files (`questions.csv` and `questions-extra-*.csv`). New objective types are stored in JSON files in the exam folder named `questions-typed.json` or `questions-typed-*.json`.

## Common fields

Every typed question object has: `id` (required, unique across all files of the exam), `type` (required), `paper`, `unit_code`, `topic`, `question` (text; required except for `assertion_reason`), `explanation`, `difficulty`, `status` (`draft` or `reviewed`), and optional `marks` (overrides the section marks).

## Types

### mcq_multi
What the student does: tick every option that is correct.
JSON:
```json
{"id":"Q1","type":"mcq_multi","paper":"P1","unit_code":"U1","topic":"T","question":"Which are prime?","options":{"a":"2","b":"4","c":"7","d":"9"},"answers":["a","c"],"scoring":"partial","explanation":"...","difficulty":"easy","status":"reviewed"}
```
Marking: partial credit by (correct ticks minus wrong ticks) divided by number of correct options; "all" scoring gives full marks only for the exact correct set.
Tips: keep options clearly right or wrong; avoid "all of the above"; use at least three options.

### true_false
What the student does: choose True or False for the statement.
JSON:
```json
{"id":"Q2","type":"true_false","paper":"P1","unit_code":"U1","topic":"T","question":"The Earth is the third planet from the Sun.","answer":true,"explanation":"...","difficulty":"easy","status":"reviewed"}
```
Marking: full marks for the right choice, negative marking for a wrong choice.
Tips: make the statement unambiguous; avoid double negatives; one fact per statement.

### assertion_reason
What the student does: choose one of four fixed options about an assertion and a reason.
JSON:
```json
{"id":"Q3","type":"assertion_reason","paper":"P1","unit_code":"U1","topic":"T","question":"Consider the following:","assertion":"Plants produce oxygen.","reason":"Plants perform photosynthesis.","answer":"a","explanation":"...","difficulty":"medium","status":"reviewed"}
```
Marking: full marks for the right choice, negative marking for a wrong choice.
Tips: write a clear assertion and a separate reason; keep the reason factually true or false on its own; avoid overlapping wording.

### fill_blank
What the student does: type the missing word or phrase.
JSON:
```json
{"id":"Q4","type":"fill_blank","paper":"P1","unit_code":"U1","topic":"T","question":"The capital of India is ___.","accepted":["New Delhi","new delhi"],"explanation":"...","difficulty":"easy","status":"reviewed"}
```
Marking: full marks if the typed text matches any accepted answer after normalising (NFC, trim, collapse spaces, remove zero-width characters, lower-case Latin, remove trailing full stop); otherwise zero.
Tips: list every acceptable spelling; keep answers short; use one blank per question.

### numerical
What the student does: type a number.
JSON:
```json
{"id":"Q5","type":"numerical","paper":"P1","unit_code":"U1","topic":"T","question":"What is 15 plus 25?","answer":40,"tolerance":0,"tolerance_type":"abs","unit":"","explanation":"...","difficulty":"easy","status":"reviewed"}
```
Marking: full marks if the typed value is within the tolerance (absolute or percent); otherwise zero.
Tips: state the unit in the question; set a sensible tolerance; use a leading minus for negative answers.

### match
What the student does: pair items from List 1 with items from List 2.
JSON:
```json
{"id":"Q6","type":"match","paper":"P1","unit_code":"U1","topic":"T","question":"Match capitals with countries:","left":["France","Japan"],"right":["Tokyo","Paris","Berlin"],"pairs":{"1":2,"2":1},"explanation":"...","difficulty":"medium","status":"reviewed"}
```
Marking: marks times correct pairs divided by total pairs.
Tips: keep lists short; add distractors in the right list; number left items from 1.

### ordering
What the student does: put items in the correct order using Up and Down buttons.
JSON:
```json
{"id":"Q7","type":"ordering","paper":"P1","unit_code":"U1","topic":"T","question":"Arrange in ascending order:","items":["One","Two","Three","Four"],"explanation":"...","difficulty":"easy","status":"reviewed"}
```
Marking: full marks only for the exact correct order.
Tips: use three to seven items; write items in the correct order in the JSON; keep wording concise.