/*
 * UPSC Mains Essay paper: two sections, one topic chosen from each,
 * 125 marks per essay and 250 marks in total. The published topic list is
 * fixed by the administrator; this file never generates alternative papers.
 *
 * The page data is supplied by the build as window.ESSAY_DATA:
 *   { examId, code, title, maxMarks, durationMinutes, essays, marksPerEssay,
 *     sections: [{ id, title, instruction, topics: [id, ...] }],
 *     topics: { id: { id, question, theme, marks, unit_code } } }
 */
(function () {
  "use strict";

  var EXAM_ID = "UPSCM-ESSAY";
  var ATTEMPT_KEY = "wisrut-essay-attempt";

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function makeAttemptId() {
    var existing = "";
    try { existing = sessionStorage.getItem(ATTEMPT_KEY) || ""; } catch (e) {}
    if (existing) return existing;
    var d = new Date();
    var stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") +
      String(d.getDate()).padStart(2, "0") + String(d.getHours()).padStart(2, "0") +
      String(d.getMinutes()).padStart(2, "0") + String(d.getSeconds()).padStart(2, "0");
    var random = Math.random().toString(36).slice(2, 8).toUpperCase();
    var id = EXAM_ID + "-" + stamp + "-" + random;
    try { sessionStorage.setItem(ATTEMPT_KEY, id); } catch (e) {}
    return id;
  }

  function marks(config) {
    var n = Number(config && config.marksPerEssay);
    return isFinite(n) && n > 0 ? n : 125;
  }

  function totalMarks(config) {
    var n = Number(config && config.maxMarks);
    return isFinite(n) && n > 0 ? n : 250;
  }

  function durationText(minutes) {
    var m = Number(minutes);
    if (!isFinite(m) || m <= 0) return "3 Hours";
    var h = Math.floor(m / 60);
    var r = m % 60;
    if (h && r) return h + " hr " + r + " min";
    if (h) return h + (h === 1 ? " Hour" : " Hours");
    return r + " min";
  }

  function topicById(topics, id) {
    return topics && topics[id] ? topics[id] : null;
  }

  function answerWidget(number, section, config, topicId, topicText, attemptId) {
    var per = marks(config);
    return '<div class="essay-answer" data-essay-answer="' + number + '"' +
      ' data-essay-number="' + number + '"' +
      ' data-section="' + esc(section) + '"' +
      ' data-topic-id="' + esc(topicId) + '"' +
      ' data-exam-id="' + esc(EXAM_ID) + '"' +
      ' data-attempt-id="' + esc(attemptId) + '">' +
      '<h3>Essay ' + number + ' · Section ' + esc(section) + ' · ' + per + ' marks</h3>' +
      '<section class="answer-upload" data-topic="" data-topic-id="" data-section="' + esc(section) + '"' +
      ' data-essay-number="' + number + '" data-exam-id="' + esc(EXAM_ID) + '"' +
      ' data-attempt-id="" data-subject="UPSC Essay">' +
      '<h2>Submit your handwritten answers</h2>' +
      '<ol class="answer-upload-steps">' +
      "<li>Write Essay " + number + " by hand on paper.</li>" +
      "<li>Scan it to a single PDF using a PDF scanner app.</li>" +
      "<li>Upload the PDF here.</li>" +
      "<li>Share the PDF on WhatsApp to +91 83848 49799 or email it to wisdomroots@outlook.com.</li>" +
      "</ol>" +
      '<p class="notice">Your PDF stays on your device until you share it. Wisrut does not receive or store it. ' +
      'The reference code and the downloadable answer details carry the exam, attempt, topic, section and essay number ' +
      'so your teacher can match the PDF to the right essay. Reply time is not guaranteed. ' +
      'This is free practice feedback, not an official evaluation.</p>' +
      '<p class="answer-upload-topic">Selected topic: None</p>' +
      '<div class="answer-upload-controls">' +
      '<input class="answer-upload-input" id="answer-upload-files-' + number + '" type="file" accept="application/pdf" multiple>' +
      '<label class="btn answer-upload-add" for="answer-upload-files-' + number + '">Add PDF</label>' +
      '<ol class="answer-upload-pages" aria-label="Added PDF"></ol>' +
      '<button class="btn answer-upload-make" type="button" disabled>Submit</button>' +
      '<p class="answer-upload-limit" aria-live="polite"></p>' +
      '<div class="answer-upload-result" hidden>' +
      '<p class="answer-upload-summary"></p>' +
      '<p class="answer-upload-large notice warn" hidden></p>' +
      '<button class="btn answer-upload-share" type="button">Share on WhatsApp</button>' +
      '<button class="btn answer-upload-email" type="button">Share through Email</button>' +
      '<button class="btn answer-upload-download" type="button">Download PDF</button>' +
      '<button class="btn ghost answer-upload-details" type="button">Download answer details</button>' +
      '<div class="answer-upload-fallback" hidden>' +
      '<p>Download the PDF and the answer details, then attach them in WhatsApp to +91 83848 49799 or email them to wisdomroots@outlook.com.</p>' +
      '<a class="answer-upload-chat" target="_blank" rel="noopener">Open WhatsApp chat</a>' +
      '</div></div></div>' +
      '<p class="answer-upload-status" role="status" aria-live="polite"></p>' +
      '</div></div>';
  }

  function bodyHTML(config, topics, options) {
    options = options || {};
    var per = marks(config);
    var total = totalMarks(config);
    var sections = (config.sections || []).map(function (section) {
      var ids = section.topics || [];
      var items = ids.map(function (id) { return topicById(topics, id); }).filter(Boolean);
      var heading = section.title || ("Section " + section.id);
      var instruction = section.instruction || ("Choose ONE topic from " + heading + ".");
      return '<section class="essay-section" data-essay-section="' + esc(section.id) + '">' +
        '<div class="essay-section-head"><h3>' + esc(heading) + '</h3>' +
        '<span>Choose ONE topic · ' + per + ' marks</span></div>' +
        '<p class="essay-section-instruction">' + esc(instruction) + '</p>' +
        '<div class="essay-topic-list">' +
        items.map(function (topic) {
          var topicMarks = Number(topic.marks);
          if (!isFinite(topicMarks) || topicMarks <= 0) topicMarks = per;
          return '<label class="essay-topic">' +
            '<input type="radio" name="essay-section-' + esc(section.id) + '"' +
            ' value="' + esc(topic.id) + '" data-essay-choice="' + esc(section.id) + '">' +
            '<span class="essay-topic-body">' +
            '<span class="essay-topic-text">' + esc(topic.question) + '</span>' +
            '<span class="essay-topic-meta">' + esc(topic.theme || topic.topic || "Essay") +
            ' · ' + esc(topic.id) + ' · ' + topicMarks + ' marks</span>' +
            '</span>' +
            '<span class="essay-radio" aria-hidden="true">Choose</span>' +
            '</label>';
        }).join("") +
        '</div></section>';
    }).join("");

    var answers = "";
    if (!options.noAnswers) {
      answers = '<div class="essay-answers" id="essay-answers" data-essay-answers hidden>' +
        '<h2>Your answer sheets</h2>' +
        '<p class="meta">Write each essay by hand, scan it to a single PDF, and upload it below. ' +
        'The PDF stays on your device until you share it.</p>' +
        answerWidget(1, "A", config, "", "", "") +
        answerWidget(2, "B", config, "", "", "") +
        '</div>';
    }

    return '<div class="essay-paper" id="essay-paper" data-essay-page>' +
      '<div class="essay-paper-head">' +
      '<div>' +
      '<p class="eyebrow">UPSC CIVIL SERVICES MAINS</p>' +
      '<h2>Essay Paper</h2>' +
      '<p class="essay-paper-meta">Maximum Marks: ' + total + ' · Duration: ' + esc(durationText(config.durationMinutes)) +
      ' · Total Essays: ' + (config.essays || 2) + '</p>' +
      '</div>' +
      '<div class="essay-paper-score"><span>' + total + '</span><small>Maximum Marks</small></div>' +
      '</div>' +
      '<div class="essay-instructions">' +
      '<h3>Instructions</h3>' +
      '<ol>' +
      '<li>Write two essays.</li>' +
      '<li>Choose one topic from SECTION A.</li>' +
      '<li>Choose one topic from SECTION B.</li>' +
      '<li>Each essay carries ' + per + ' marks. The two essays carry ' + total + ' marks in total.</li>' +
      '</ol>' +
      '<p class="notice">The published topic selection is fixed. You can change your two selections before submitting, ' +
      'but this paper does not generate a new set of topics.</p>' +
      '</div>' +
      '<div class="essay-sections" id="essay-sections">' + sections + '</div>' +
      '<div class="essay-summary" id="essay-summary" aria-live="polite">' +
      '<div class="essay-summary-item"><span>Essay 1 · SECTION A · ' + per + ' marks</span>' +
      '<strong data-essay-summary="1">Not selected</strong></div>' +
      '<div class="essay-summary-item"><span>Essay 2 · SECTION B · ' + per + ' marks</span>' +
      '<strong data-essay-summary="2">Not selected</strong></div>' +
      '<div class="essay-summary-total"><span>Selections</span>' +
      '<strong data-essay-selected>0 of 2</strong></div>' +
      '<div class="essay-summary-total"><span>Marks</span>' +
      '<strong data-essay-marks>0 / ' + total + '</strong></div>' +
      '<p class="essay-warning" data-essay-warning hidden>Choose one topic from SECTION A and one from SECTION B. ' +
      'Each selected essay carries ' + per + ' marks; both selections carry ' + total + ' marks.</p>' +
      '<p class="essay-ok" data-essay-ok hidden>Both essays are selected. Your topic selection is complete.</p>' +
      '</div>' +
      answers +
      '<div class="essay-footer">' +
      '<p>The published topics remain fixed until the administrator changes them. This page does not create or generate a new paper.</p>' +
      '<p><a href="/exam-notes/upsc-mains/">Back to UPSC Mains exam notes</a></p>' +
      '</div>' +
      '<div class="mobile-entry" id="mobile-entry">' +
      '<h3>Enter your mobile number</h3>' +
      '<p class="small">Enter your 10-digit mobile number. It is used in your reference code and answer metadata.</p>' +
      '<input class="answer-upload-input-mobile" id="mobile-number" type="tel" maxlength="10" placeholder="Enter 10-digit mobile number">' +
      '<button class="btn answer-upload-set-mobile" type="button">Save mobile number</button>' +
      '<p class="mobile-status" role="status" aria-live="polite"></p>' +
      '</div>' +
      '</div>';
  }

  function documentFor(data) {
    return '<!doctype html><html><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>Essay paper preview</title>' +
      '<link rel="stylesheet" href="/site.css">' +
      '<style>body{background:#ffffff}</style>' +
      '</head><body><main class="wide"><article class="doc">' +
      '<h1>UPSC Civil Services Mains - Essay Paper (preview)</h1>' +
      '<p class="meta">Preview only. This does not publish any change.</p>' +
      '<div id="essay-root"></div>' +
      '</article></main>' +
      '<script>window.ESSAY_DATA = ' + JSON.stringify(data).replace(/</g, "\\u003c") + ';</script>' +
      '<script src="/essay-paper.js" defer></script>' +
      '<script src="/answer-upload.js" defer></script>' +
      '</body></html>';
  }

  function initSelection(root, data) {
    var paper = $("[data-essay-page]", root);
    if (!paper) return;
    var config = data.config || {};
    var topics = data.topics || {};
    var per = marks(config);
    var total = totalMarks(config);
    var chosen = { A: null, B: null };
    var attemptId = makeAttemptId();
    var answers = $("[data-essay-answers]", paper);
    var summary = $("[data-essay-summary]", paper);
    var warning = $("[data-essay-warning]", paper);
    var ok = $("[data-essay-ok]", paper);
    var selectedCount = $("[data-essay-selected]", paper);
    var selectedMarks = $("[data-essay-marks]", paper);
    var summaryEls = {
      "1": $('[data-essay-summary="1"]', paper),
      "2": $('[data-essay-summary="2"]', paper)
    };

    function topicOf(section, id) {
      var sectionConfig = (config.sections || []).filter(function (s) { return s.id === section; })[0];
      if (!sectionConfig) return null;
      return topicById(topics, id);
    }

    function setAnswer(number, section, topic) {
      var box = $('[data-essay-answer="' + number + '"]', paper);
      if (!box) return;
      var widget = $(".answer-upload", box);
      var topicLine = $(".answer-upload-topic", box);
      if (widget) {
        widget.dataset.topicId = topic ? topic.id : "";
        widget.dataset.section = section;
        widget.dataset.essayNumber = String(number);
        widget.dataset.examId = EXAM_ID;
        widget.dataset.attemptId = attemptId;
        widget.dataset.topic = topic ? topic.question : "";
        widget.dataset.subject = "UPSC Essay";
      }
      box.dataset.topicId = topic ? topic.id : "";
      box.dataset.section = section;
      box.dataset.essayNumber = String(number);
      box.dataset.attemptId = attemptId;
      if (topicLine) {
        topicLine.textContent = topic
          ? "Selected topic: " + topic.question + " (ID: " + topic.id + ", Section " + section +
            ", Essay " + number + ", " + topic.marks + " marks)"
          : "Selected topic: None";
      }
      if (widget) widget.dispatchEvent(new Event("answer-topic-change"));
    }

    function update() {
      var a = chosen.A ? topicOf("A", chosen.A) : null;
      var b = chosen.B ? topicOf("B", chosen.B) : null;
      var ready = Boolean(a && b);
      if (summaryEls["1"]) summaryEls["1"].textContent = a ? a.question : "Not selected";
      if (summaryEls["2"]) summaryEls["2"].textContent = b ? b.question : "Not selected";
      if (selectedCount) selectedCount.textContent = (a ? 1 : 0) + (b ? 1 : 0) + " of 2";
      if (selectedMarks) selectedMarks.textContent = ((a ? per : 0) + (b ? per : 0)) + " / " + total;
      if (warning) warning.hidden = ready;
      if (ok) ok.hidden = !ready;
      if (answers) answers.hidden = !ready;
      if (ready) {
        setAnswer(1, "A", a);
        setAnswer(2, "B", b);
      } else {
        setAnswer(1, "A", null);
        setAnswer(2, "B", null);
      }
    }

    $all('input[data-essay-choice]', paper).forEach(function (input) {
      input.addEventListener("change", function () {
        chosen[input.getAttribute("data-essay-choice")] = input.value;
        update();
      });
    });

    update();
  }

  function mount(root, data) {
    if (!root || !data) return;
    root.innerHTML = bodyHTML(data.config, data.topics);
    initSelection(root, data);
  }

  var root = document.getElementById("essay-root");
  if (root && window.ESSAY_DATA) mount(root, window.ESSAY_DATA);

  window.WisrutEssay = {
    EXAM_ID: EXAM_ID,
    makeAttemptId: makeAttemptId,
    bodyHTML: bodyHTML,
    documentFor: documentFor,
    mount: mount
  };
}());