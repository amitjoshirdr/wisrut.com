/*
 * UPSC Mains examination page: reusable for every Mains paper.
 *
 * The page data is supplied by the build as window.EXAM_DATA:
 *   {
 *     config: { code, name, maxMarks, durationMinutes, paperType, description,
 *               instructions: [...], sections: [...] },
 *     questions: [{ id, question, marks, topic, unit_code }],
 *     published: boolean,
 *     examId: "UPSCM-GS1",
 *     subject: "UPSC General Studies Paper I",
 *     paper: "GS1"
 *   }
 *
 * Never generates a new paper. Renders only the administrator-published
 * question selection for the configured paper code.
 */
(function () {
  "use strict";

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function makeAttemptId(paperCode) {
    var key = "wisrut-mains-attempt-" + paperCode;
    var existing = "";
    try { existing = sessionStorage.getItem(key) || ""; } catch (e) {}
    if (existing) return existing;
    var d = new Date();
    var stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") +
      String(d.getDate()).padStart(2, "0") + String(d.getHours()).padStart(2, "0") +
      String(d.getMinutes()).padStart(2, "0") + String(d.getSeconds()).padStart(2, "0");
    var random = Math.random().toString(36).slice(2, 8).toUpperCase();
    var id = "UPSCM-" + paperCode + "-" + stamp + "-" + random;
    try { sessionStorage.setItem(key, id); } catch (e) {}
    return id;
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

  function answerUploadHTML(paperCode, subject, attemptId, examId) {
    return '<section class="answer-upload" data-topic="" data-topic-id=""' +
      ' data-exam-id="' + esc(examId) + '"' +
      ' data-attempt-id="' + esc(attemptId) + '"' +
      ' data-paper="' + esc(paperCode) + '"' +
      ' data-subject="' + esc(subject) + '">' +
      '<h2>Submit your handwritten answers</h2>' +
      '<ol class="answer-upload-steps">' +
      "<li>Write your answers by hand on paper.</li>" +
      "<li>Scan all answer sheets to a single PDF using a PDF scanner app.</li>" +
      "<li>Add the PDF using the button below.</li>" +
      "<li>Share the PDF on WhatsApp to +91 83848 49799 or email it to wisdomroots@outlook.com.</li>" +
      "</ol>" +
      '<p class="notice">Your PDF stays on your device until you share it. Wisrut does not receive or store it. ' +
      'The reference code and the downloadable answer details carry the exam, attempt, paper and subject ' +
      'so your teacher can match the PDF to the right paper. Reply time is not guaranteed. ' +
      'This is free practice feedback, not an official evaluation.</p>' +
      '<p class="answer-upload-topic">Selected topic: None</p>' +
      '<div class="answer-upload-controls">' +
      '<input class="answer-upload-input" id="answer-upload-files-' + esc(paperCode) + '" type="file" accept="application/pdf" multiple>' +
      '<label class="btn answer-upload-add" for="answer-upload-files-' + esc(paperCode) + '">Add PDF</label>' +
      '<ol class="answer-upload-pages" aria-label="Added PDF"></ol>' +
      '<button class="btn answer-upload-make" type="button" disabled>Submit</button>' +
      '<p class="answer-upload-limit" aria-live="polite"></p>' +
      '<div class="answer-upload-result" hidden>' +
      '<p class="answer-upload-summary"></p>' +
      '<p class="answer-upload-large notice warn" hidden></p>' +
      '<button class="btn answer-upload-share" type="button">Share on WhatsApp</button>' +
      '<button class="btn answer-upload-email" type="button">Share through Email</button>' +
      '<button class="btn answer-upload-download" type="button">Download PDF</button>' +
      '<div class="answer-upload-fallback" hidden>' +
      '<p>Download the PDF, then attach it in WhatsApp to +91 83848 49799 or email it to wisdomroots@outlook.com.</p>' +
      '<a class="answer-upload-chat" target="_blank" rel="noopener">Open WhatsApp chat</a>' +
      '</div></div></div>' +
      '<p class="answer-upload-status" role="status" aria-live="polite"></p></section>';
  }

  function mobileEntryHTML() {
    return '<div class="mobile-entry" id="mobile-entry">' +
      '<h3>Enter your mobile number</h3>' +
      '<p class="small">Enter your 10-digit mobile number. It is used in your reference code and answer metadata.</p>' +
      '<input class="answer-upload-input-mobile" id="mobile-number" type="tel" maxlength="10" placeholder="Enter 10-digit mobile number">' +
      '<button class="btn answer-upload-set-mobile" type="button">Save mobile number</button>' +
      '<p class="mobile-status" role="status" aria-live="polite"></p>' +
      '</div>';
  }

  function passageHtml(text) {
    var normalized = String(text || "").replace(/\r\n/g, "\n");
    var blocks = normalized.split(/\n{2,}/);
    if (blocks.length === 1) blocks = normalized.split(/\n/);
    return blocks.map(function (block) {
      var trimmed = block.trim();
      if (!trimmed) return "";
      return "<p>" + esc(trimmed) + "</p>";
    }).join("");
  }

  function renderQuestion(q, displayNum) {
    var marks = Number(q.marks);
    if (!isFinite(marks) || marks <= 0) marks = 0;
    var type = q.type || "essay";
    var html = '<div class="exam-question" data-question-id="' + esc(q.id) + '">';
    html += '<span class="exam-q-num">Q' + displayNum + '.</span> ';
    html += '<strong class="exam-q-text">' + esc(q.question) + '</strong> ';
    html += '<span class="exam-q-marks">(' + marks + ' marks)</span>';
    if (q.topic && !(type !== "essay" && /about\s*\d+\s*words/i.test(q.topic))) {
      html += '<span class="exam-q-topic">· ' + esc(q.topic) + '</span>';
    }
    if (q.passage) {
      html += '<div class="exam-passage" lang="' + esc(q.language || "en") + '">' + passageHtml(q.passage) + '</div>';
    }
    if (q.subQuestions && q.subQuestions.length) {
      html += '<ol class="exam-subquestions">';
      q.subQuestions.forEach(function (sub, idx) {
        var subMarks = Number(sub.marks);
        if (!isFinite(subMarks) || subMarks <= 0) subMarks = 0;
        html += '<li class="exam-subquestion"><span class="exam-sub-q-num">(' + (idx + 1) + ')</span> ';
        html += '<span class="exam-sub-prompt">' + esc(sub.prompt) + '</span> ';
        html += '<span class="exam-sub-marks">(' + subMarks + ' marks)</span>';
        if (sub.wordLimit) {
          html += ' <span class="exam-sub-wordlimit">Word limit: ' + esc(sub.wordLimit) + '</span>';
        }
        if (sub.rubric) {
          html += '<div class="exam-sub-rubric"><strong>Rubric:</strong> ' + esc(sub.rubric) + '</div>';
        }
      });
      html += '</ol>';
    }
    html += '</div>';
    return html;
  }

  function renderSection(section, list, startNum) {
    var html = '<section class="exam-section" data-exam-section="' + esc(section.id) + '">';
    html += '<div class="exam-section-head"><h3>' + esc(section.title) + '</h3>';
    html += '<span>' + esc(section.instruction) + '</span></div>';
    html += '<div class="exam-section-questions">';
    list.forEach(function (q, idx) {
      html += renderQuestion(q, startNum + idx);
    });
    html += '</div></section>';
    return html;
  }

  function questionsHTML(data) {
    var config = data.config || {};
    var questions = data.questions || [];
    var sections = config.sections || [];
    var html = "";
    var numbered = 0;

    if (sections.length === 0) {
      questions.forEach(function (q, idx) {
        html += renderQuestion(q, idx + 1);
      });
      return html;
    }

    var grouped = questions.some(function (q) { return q && q.section; });
    if (grouped) {
      sections.forEach(function (section) {
        var list = questions.filter(function (q) { return q.section === section.id; });
        if (!list.length) return;
        html += renderSection(section, list, numbered + 1);
        numbered += list.length;
      });
      var unsectioned = questions.filter(function (q) { return !q.section; });
      if (unsectioned.length) {
        html += renderSection({ id: "extra", title: "Questions", instruction: "" }, unsectioned, numbered + 1);
        numbered += unsectioned.length;
      }
      return html;
    }

    sections.forEach(function (section) {
      var sectionQuestions;
      if (section.questionCount) {
        sectionQuestions = questions.slice(numbered, numbered + section.questionCount);
        numbered += section.questionCount;
      } else {
        sectionQuestions = questions.slice(numbered);
        numbered = questions.length;
      }
      if (sectionQuestions.length === 0) return;
      html += renderSection(section, sectionQuestions, numbered - sectionQuestions.length + 1);
    });
    return html;
  }

  function bodyHTML(data) {
    var config = data.config || {};
    var questions = data.questions || [];
    var published = data.published === true;
    var attemptId = makeAttemptId(config.code || "");
    var examId = data.examId || "UPSCM";
    var subject = data.subject || "UPSC Mains";
    var paper = data.paper || "";
    var total = Number(config.maxMarks) || 0;
    var duration = durationText(config.durationMinutes);

    var head = '<div class="exam-paper-head">' +
      '<div>' +
      '<p class="eyebrow">UPSC CIVIL SERVICES MAINS</p>' +
      '<h2>' + esc(config.name || "Examination Paper") + '</h2>' +
      '<p class="exam-paper-meta">Maximum Marks: ' + total + ' · Duration: ' + duration + '</p>' +
      '</div>' +
      '<div class="exam-paper-score"><span>' + total + '</span><small>Maximum Marks</small></div>' +
      '</div>';

    var info = '<div class="exam-info">' +
      '<div class="exam-info-item"><strong>Paper Type:</strong> ' + esc(config.paperType || "General Studies") + '</div>' +
      '<div class="exam-info-item"><strong>Questions:</strong> ' + questions.length + '</div>' +
      '</div>';

    var instructions = '';
    if (config.instructions && config.instructions.length) {
      instructions = '<div class="exam-instructions">' +
        '<h3>Instructions</h3><ol>' +
        config.instructions.map(function (inst) {
          return '<li>' + esc(inst) + '</li>';
        }).join("") +
        '</ol>' +
        '<p class="notice">The published question selection is fixed. You cannot generate a new paper or change the questions.</p>' +
        '</div>';
    }

    var questionsSection = '';
    if (published && questions.length > 0) {
      questionsSection = '<div id="exam-root" class="exam-questions">' +
        '<h3>Published Questions</h3>' +
        questionsHTML(data) +
        '</div>';
    } else if (published) {
      questionsSection = '<div id="exam-root" class="exam-questions">' +
        '<p class="notice">No published questions are available for this paper.</p>' +
        '</div>';
    } else {
      questionsSection = '<div id="exam-root" class="exam-questions">' +
        '<p class="notice">The examination paper has not yet been published.</p>' +
        '</div>';
    }

    var answerTile = '<div class="exam-answer-tile">' +
      '<h3>Submit your Answers</h3>' +
      answerUploadHTML(paper, subject, attemptId, examId) +
      '</div>';

    var mobile = mobileEntryHTML();

    var back = '<p><a href="/exam-notes/upsc-mains/">Back to UPSC Mains exam notes</a></p>';

    return '<div class="exam-paper" id="exam-paper" data-exam-page>' +
      head +
      info +
      instructions +
      questionsSection +
      answerTile +
      mobile +
      back +
      '</div>';
  }

  function mount(root, data) {
    if (!root || !data) return;
    root.innerHTML = bodyHTML(data);
  }

  var root = document.getElementById("exam-root-container");
  if (root && window.EXAM_DATA) mount(root, window.EXAM_DATA);

  window.WisrutExam = {
    bodyHTML: bodyHTML,
    mount: mount
  };
}());
