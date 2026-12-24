/* Wisrut practice tests. Plain JavaScript, with calls for the question file and AI variations.
   Two clocks: the test clock counts only while the test runs and stops on pause;
   the overall limit is 1.67 times the test clock and never stops.
   Progress and results stay in this browser (localStorage). Nothing is sent anywhere. */
(function () {
  "use strict";

  var PREFIX = "wisrutTest:";
  var QPREFIX = "wisrutTestQs:";
  var HIST_KEY = "wisrutTestHistory";

  // ---------------------------------------------------------------- helpers
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function store() { try { return window.localStorage; } catch (err) { return null; } }
  function load(key) {
    var s = store();
    if (!s) return null;
    try { return JSON.parse(s.getItem(key)); } catch (err) { return null; }
  }
  function save(key, val) {
    var s = store();
    if (!s) return false;
    try { s.setItem(key, JSON.stringify(val)); return true; } catch (err) { return false; }
  }
  function drop(key) { var s = store(); if (s) { try { s.removeItem(key); } catch (err) { /* ignore */ } } }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function fmt(ms) {
    if (ms < 0) ms = 0;
    var t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    return h + ":" + pad(m) + ":" + pad(s);
  }
  function num(x) {
    var r = Math.round(x * 100) / 100;
    return String(r);
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function minutesText(m) {
    var h = Math.floor(m / 60), r = m % 60;
    if (h && r) return h + " hr " + r + " min";
    if (h) return h + (h === 1 ? " hour" : " hours");
    return r + " min";
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  var LETTERS = "ABCD";

  // ---------------------------------------------------------------- marking
  function isFiniteNum(x) { return typeof x === "number" && isFinite(x); }
  function round2(x) { return Math.round(x * 100) / 100; }
  function toNum(x) {
    if (typeof x === "boolean") return null;
    if (typeof x === "number") return isFinite(x) ? x : null;
    if (typeof x === "string") {
      var t = x.trim();
      if (!t) return null;
      var n = Number(t.replace(/,/g, ""));
      return isFinite(n) ? n : null;
    }
    return null;
  }
  function normFill(s) {
    var t = String(s == null ? "" : s);
    try { t = t.normalize("NFC"); } catch (err) { /* ignore */ }
    t = t.replace(/[\u200B\u200C\u200D\uFEFF]/g, "");
    t = t.replace(/\s+/g, " ").trim();
    t = t.toLowerCase();
    if (t.charAt(t.length - 1) === ".") t = t.slice(0, -1);
    return t;
  }
  function parseNumerical(s) {
    var t = String(s == null ? "" : s).trim();
    if (!t) return null;
    t = t.replace(/\s/g, "");
    if (t.indexOf(",") >= 0) {
      // validate thousands grouping (Indian or international), then drop commas
      var neg = t.charAt(0) === "-";
      var body = neg ? t.slice(1) : t;
      if (!/^\d{1,2}(,\d{2})*,\d{3}$/.test(body) && !/^\d{1,3}(,\d{3})+$/.test(body)) return null;
      t = (neg ? "-" : "") + body.replace(/,/g, "");
    }
    if (!/^-?(\d+(\.\d+)?|\.\d+)$/.test(t)) return null;
    var n = Number(t);
    return isFinite(n) ? n : null;
  }
  function normMatchAnswer(a) {
    var out = {};
    if (!a || typeof a !== "object") return out;
    for (var k in a) {
      var lk = parseInt(k, 10);
      var rv = a[k];
      var ri = typeof rv === "number" ? rv : parseInt(rv, 10);
      if (!isNaN(lk) && !isNaN(ri)) { out[lk] = ri; }
    }
    return out;
  }
  function normOrderAnswer(a, n) {
    if (!Array.isArray(a)) return [];
    var out = [];
    for (var i = 0; i < a.length; i++) {
      var v = a[i];
      var x = typeof v === "number" ? v : parseInt(v, 10);
      if (!isNaN(x)) out.push(x);
    }
    if (out.length !== n) return out;
    // detect 1-based
    var max = Math.max.apply(null, out);
    if (max === n && out.indexOf(0) < 0) {
      for (var i = 0; i < out.length; i++) out[i] -= 1;
    }
    return out;
  }
  function typeOf(q) { return (q && q.type) ? q.type : "mcq"; }
  function attempted(q, a) {
    var t = typeOf(q);
    if (a === undefined || a === null) return false;
    if (t === "mcq") {
      if (typeof a === "string") return a.trim() !== "";
      if (typeof a === "number") return true;
      return false;
    }
    if (t === "mcq_multi") {
      if (!Array.isArray(a)) return false;
      return a.length > 0;
    }
    if (t === "true_false") {
      return a === "t" || a === "f" || a === true || a === false;
    }
    if (t === "assertion_reason") {
      return typeof a === "string" && a.trim() !== "";
    }
    if (t === "fill_blank") {
      return String(a).trim() !== "";
    }
    if (t === "numerical") {
      return String(a).trim() !== "";
    }
    if (t === "match") {
      if (!a || typeof a !== "object") return false;
      var any = false;
      for (var k in a) { any = true; break; }
      return any;
    }
    if (t === "ordering") {
      return Array.isArray(a) && a.length > 0;
    }
    return false;
  }
  function markQuestion(q, a) {
    var t = typeOf(q);
    var max = (typeof q.m === "number") ? q.m : 1;
    if (!isFinite(max) || max <= 0) max = 1;
    if (!attempted(q, a)) {
      return { attempted: false, score: 0, max: max, status: "skipped" };
    }
    var score = 0, status = "wrong";
    if (t === "mcq") {
      var idx = null;
      if (typeof a === "number") idx = a;
      else if (typeof a === "string") {
        var c = a.trim().toLowerCase();
        if (/^[a-f]$/.test(c)) idx = "abcdef".indexOf(c);
        else { var n = parseInt(c, 10); if (!isNaN(n)) idx = n; }
      }
      var correct = q.a;
      if (typeof correct === "string") {
        var cc = correct.trim().toLowerCase();
        if (/^[a-f]$/.test(cc)) correct = "abcdef".indexOf(cc);
      }
      if (idx === correct) { score = max; status = "right"; }
      else { score = 0; status = "wrong"; }
    } else if (t === "mcq_multi") {
      var keys = Array.isArray(q.o) ? q.o.map(function (_, i) { return String.fromCharCode(97 + i); }) : Object.keys(q.options || {});
      if (!Array.isArray(q.o) && q.options) keys = Object.keys(q.options);
      var opts = Array.isArray(q.o) ? q.o : (function () { var arr = []; var ks = Object.keys(q.options || {}); ks.forEach(function (k) { arr.push(q.options[k]); }); return arr; })();
      var correctKeys = Array.isArray(q.answers) ? q.answers.slice() : [];
      // normalise correct to indexes
      var correctIdx = [];
      correctKeys.forEach(function (k) {
        if (typeof k === "number") correctIdx.push(k);
        else if (typeof k === "string") {
          var ci = keys.indexOf(k.toLowerCase());
          if (ci >= 0) correctIdx.push(ci);
        }
      });
      var n = correctIdx.length;
      // student
      var studentIdx = [];
      if (Array.isArray(a)) {
        a.forEach(function (k) {
          if (typeof k === "number") studentIdx.push(k);
          else if (typeof k === "string") {
            var si = keys.indexOf(k.toLowerCase());
            if (si >= 0) studentIdx.push(si);
          }
        });
      }
      var cCount = 0, wCount = 0;
      studentIdx.forEach(function (i) {
        if (correctIdx.indexOf(i) >= 0) cCount++;
        else wCount++;
      });
      var scoring = q.scoring || "partial";
      if (scoring === "all") {
        // exact set
        var same = studentIdx.length === correctIdx.length &&
          studentIdx.every(function (i) { return correctIdx.indexOf(i) >= 0; });
        if (same) { score = max; status = "right"; }
        else { score = 0; status = "wrong"; }
      } else {
        var raw = n > 0 ? (cCount - wCount) / n : 0;
        if (raw < 0) raw = 0;
        score = max * raw;
        if (score >= max - 1e-9) status = "right";
        else if (score > 0) status = "partly";
        else status = "wrong";
      }
    } else if (t === "true_false") {
      var correctBool = (q.answer === true || q.answer === "true" || q.answer === "t");
      var studentBool = (a === true || a === "true" || a === "t");
      if (studentBool === correctBool) { score = max; status = "right"; }
      else { score = 0; status = "wrong"; }
    } else if (t === "assertion_reason") {
      var correctLetter = String(q.answer || "").toLowerCase();
      var studentLetter = String(a || "").toLowerCase();
      if (studentLetter === correctLetter) { score = max; status = "right"; }
      else { score = 0; status = "wrong"; }
    } else if (t === "fill_blank") {
      var accepted = Array.isArray(q.accepted) ? q.accepted : [];
      var typed = normFill(a);
      var ok = accepted.some(function (acc) { return normFill(acc) === typed; });
      if (ok) { score = max; status = "right"; }
      else { score = 0; status = "wrong"; }
    } else if (t === "numerical") {
      var typedN = parseNumerical(a);
      var ansN = q.answer;
      if (typedN === null) { score = 0; status = "wrong"; }
      else {
        var tol = (typeof q.tolerance === "number") ? q.tolerance : 0;
        var tt = q.tolerance_type || "abs";
        var diff = Math.abs(typedN - ansN);
        var limit = (tt === "percent") ? Math.abs(ansN) * tol / 100 : tol;
        if (diff <= limit + 1e-9) { score = max; status = "right"; }
        else { score = 0; status = "wrong"; }
      }
    } else if (t === "match") {
      var left = Array.isArray(q.left) ? q.left : [];
      var pairs = q.pairs || {};
      var total = left.length;
      var student = normMatchAnswer(a);
      var correct = 0;
      for (var i = 1; i <= total; i++) {
        var expected = (typeof pairs[i] !== "undefined") ? parseInt(pairs[i], 10) : parseInt(pairs[String(i)], 10);
        var got = student[i];
        if (!isNaN(expected) && got === expected) correct++;
      }
      if (total > 0) {
        score = max * (correct / total);
        if (correct === total) status = "right";
        else if (correct > 0) status = "partly";
        else status = "wrong";
      } else { score = 0; status = "wrong"; }
    } else if (t === "ordering") {
      var items = Array.isArray(q.items) ? q.items : [];
      var n = items.length;
      var studentOrder = normOrderAnswer(a, n);
      var isRight = studentOrder.length === n;
      if (isRight) {
        for (var i = 0; i < n; i++) {
          if (studentOrder[i] !== i) { isRight = false; break; }
        }
      }
      if (isRight) { score = max; status = "right"; }
      else { score = 0; status = "wrong"; }
    }
    score = round2(score);
    if (!isFinite(score)) score = 0;
    if (score < 0) score = 0;
    return { attempted: true, score: score, max: max, status: status };
  }
  window.WisrutMarking = {
    mark: markQuestion,
    markQuestion: markQuestion,
    grade: markQuestion,
    score: markQuestion,
    isAttempted: attempted,
    attempted: attempted,
    normFill: normFill,
    parseNumerical: parseNumerical
  };

  // ---------------------------------------------------------------- history list on /tests/
  function renderHistory(box) {
    var hist = load(HIST_KEY) || [];
    if (!hist.length) return;
    clear(box);
    box.hidden = false;
    box.appendChild(el("h2", null, "Your recent results"));
    box.appendChild(el("p", "small", "Saved in this browser only."));
    var ul = el("ul", "list tests");
    hist.slice(0, 10).forEach(function (r) {
      var li = el("li");
      var a = el("a");
      a.href = "/tests/" + r.id + "/";
      a.appendChild(el("span", null, r.exam + ": " + r.name));
      var d = new Date(r.at);
      a.appendChild(el("span", "small", num(r.score) + " / " + num(r.max) + " \u00b7 " + d.toLocaleDateString()));
      li.appendChild(a);
      ul.appendChild(li);
    });
    box.appendChild(ul);
    var clr = el("button", "btn ghost", "Clear this list");
    clr.type = "button";
    clr.addEventListener("click", function () { drop(HIST_KEY); box.hidden = true; });
    box.appendChild(clr);
  }

  function markInProgressTiles() {
    var s = store();
    if (!s) return;
    var tiles = document.getElementsByClassName("test-tile");
    for (var i = 0; i < s.length; i++) {
      var key = s.key(i);
      if (!key || key.indexOf(PREFIX) !== 0) continue;
      var state = load(key);
      if (!state || (state.status !== "running" && state.status !== "paused")) continue;
      for (var j = 0; j < tiles.length; j++) {
        if (tiles[j].getAttribute("data-test-id") !== state.id) continue;
        var heading = tiles[j].getElementsByTagName("h3")[0];
        var link = tiles[j].getElementsByClassName("test-start")[0];
        if (heading && link) {
          tiles[j].insertBefore(el("span", "tag test-progress", "In progress"), heading.nextSibling);
          link.textContent = "Resume";
        }
      }
    }
  }

  var hbox = document.getElementById("test-history");
  if (hbox) renderHistory(hbox);
  markInProgressTiles();

  var app = document.getElementById("test-app");
  var cfgEl = document.getElementById("test-config");
  if (!app || !cfgEl) return;

  var cfg;
  try { cfg = JSON.parse(cfgEl.textContent); } catch (err) { app.textContent = "This test could not be loaded."; return; }

  var KEY = PREFIX + cfg.id;
  var QKEY = QPREFIX + cfg.id;
  var st = null;          // saved state
  var timer = null;
  var ticks = 0;
  var els = {};           // live elements of the test screen

  function persist() {
    var copy = {};
    for (var k in st) if (k !== "qs") copy[k] = st[k];
    return save(KEY, copy);
  }
  function activeMs(now) { return st.activeMs + (st.runSince ? Math.max(0, now - st.runSince) : 0); }
  function overallLimitMinutes(testMinutes) {
    var rounded = Math.round(testMinutes * 1.67 / 30) * 30;
    return rounded > testMinutes ? rounded : (Math.floor(testMinutes / 30) + 1) * 30;
  }
  function capMs() {
    var testMinutes = st && st.mins ? st.mins : cfg.minutes;
    return overallLimitMinutes(testMinutes) * 60000;
  }

  // ---------------------------------------------------------------- start screen
  function showStart() {
    clear(app);
    app.appendChild(el("h2", null, "Before you start"));
    var ul = el("ul", "t-points");
    ul.appendChild(el("li", null, "Loading the questions\u2026"));
    app.appendChild(ul);
    fetch(cfg.data).then(function (r) {
      if (!r.ok) throw new Error("bad");
      return r.json();
    }).then(function (data) {
      renderStart(data);
    }).catch(function () {
      clear(app);
      app.appendChild(el("p", null, "The questions could not be loaded. Check your connection and reload the page."));
    });
  }

  function plan(data) {
    var qs = [], secs = cfg.sections, i, j;
    for (i = 0; i < secs.length; i++) {
      var pool = data.questions.filter(function (q) { return q.p === secs[i].paper; });
      shuffle(pool);
      var take = Math.min(secs[i].questions, pool.length);
      for (j = 0; j < take; j++) {
        var q = pool[j];
        var marks = (typeof q.m === "number") ? q.m : secs[i].marks;
        var item = { i: q.i, p: q.p, pn: q.pn, u: q.u, t: q.t, q: q.q, e: q.e, m: marks, s: q.s, type: q.type || "mcq" };
        if (item.type === "mcq") {
          item.o = q.o; item.a = q.a;
        } else if (item.type === "mcq_multi") {
          item.options = q.options; item.answers = q.answers; item.scoring = q.scoring || "partial";
          // canonical arrays
          var keys = Object.keys(q.options || {});
          item.o = keys.map(function (k) { return q.options[k]; });
          item.answerKeys = keys;
          item.answerIdx = (q.answers || []).map(function (k) { return keys.indexOf(k); }).filter(function (x) { return x >= 0; });
        } else if (item.type === "true_false") {
          item.answer = q.answer;
          item.o = ["True", "False"];
        } else if (item.type === "assertion_reason") {
          item.assertion = q.assertion; item.reason = q.reason; item.answer = q.answer;
          item.o = [
            "Both Assertion and Reason are true and the Reason is the correct explanation of the Assertion.",
            "Both Assertion and Reason are true but the Reason is not the correct explanation of the Assertion.",
            "Assertion is true but the Reason is false.",
            "Assertion is false but the Reason is true."
          ];
        } else if (item.type === "fill_blank") {
          item.accepted = q.accepted;
        } else if (item.type === "numerical") {
          item.answer = q.answer; item.tolerance = q.tolerance; item.tolerance_type = q.tolerance_type; item.unit = q.unit;
        } else if (item.type === "match") {
          item.left = q.left; item.right = q.right; item.pairs = q.pairs;
        } else if (item.type === "ordering") {
          item.items = q.items;
          var idxs = [];
          for (var k = 0; k < item.items.length; k++) idxs.push(k);
          shuffle(idxs);
          // ensure not identity
          var identity = true;
          for (var k = 0; k < idxs.length; k++) { if (idxs[k] !== k) { identity = false; break; } }
          var tries = 0;
          while (identity && tries < 10) { shuffle(idxs); identity = true; for (var k = 0; k < idxs.length; k++) { if (idxs[k] !== k) { identity = false; break; } } tries++; }
          item.shuf = idxs;
        }
        qs.push(item);
      }
    }
    return qs;
  }

  function variationPlan(qs) {
    var slots = [];
    for (var i = 0; i < qs.length; i++) { if ((qs[i].type || "mcq") === "mcq") slots.push(i); }
    shuffle(slots);
    var currentCount = Math.round(qs.length * 0.15);
    var paraphraseCount = Math.min(Math.round(qs.length * 0.4), slots.length - currentCount);
    if (currentCount > slots.length) currentCount = slots.length;
    if (paraphraseCount < 0) paraphraseCount = 0;
    if (currentCount + paraphraseCount > slots.length) paraphraseCount = slots.length - currentCount;
    return {
      current: slots.slice(0, currentCount),
      paraphrase: slots.slice(currentCount, currentCount + paraphraseCount)
    };
  }

  function parseVariations(raw, currentCount, paraphraseQs) {
    var first = raw.indexOf("{"), last = raw.lastIndexOf("}");
    if (first < 0 || last <= first) throw new Error("The AI returned an unexpected format.");
    var data;
    try { data = JSON.parse(raw.slice(first, last + 1)); }
    catch (err) { throw new Error("The AI returned invalid JSON."); }
    if (!data || !Array.isArray(data.currentQuestions) || data.currentQuestions.length !== currentCount ||
        !Array.isArray(data.paraphrases) || data.paraphrases.length !== paraphraseQs.length) {
      throw new Error("The AI did not return the requested number of questions.");
    }

    var allowedSources = ["gov.in", "nic.in", "rbi.org.in", "isro.gov.in", "eci.gov.in", "pib.gov.in"];
    var minDate = Date.now() - 90 * 24 * 60 * 60 * 1000;
    var current = data.currentQuestions.map(function (item) {
      if (!item || typeof item.question !== "string" || !item.question.trim() || item.question.length > 500 ||
          !Array.isArray(item.options) || item.options.length !== 4 ||
          item.options.some(function (option) { return typeof option !== "string" || !option.trim() || option.length > 300; }) ||
          !/^[ABCD]$/.test(item.answer || "") ||
          typeof item.explanation !== "string" || !item.explanation.trim() || item.explanation.length > 1200 ||
          typeof item.sourceTitle !== "string" || !item.sourceTitle.trim() || item.sourceTitle.length > 200 ||
          !/^\d{4}-\d{2}-\d{2}$/.test(item.sourceDate || "")) {
        throw new Error("The AI returned an incomplete current-affairs question.");
      }
      var sourceDate = Date.parse(item.sourceDate + "T00:00:00Z");
      if (isNaN(sourceDate) || sourceDate < minDate || sourceDate > Date.now() + 24 * 60 * 60 * 1000) {
        throw new Error("The AI did not provide a recent source date.");
      }
      var sourceUrl;
      try { sourceUrl = new URL(item.sourceUrl); }
      catch (err) { throw new Error("The AI returned an invalid source link."); }
      var trustedHost = allowedSources.some(function (domain) {
        return sourceUrl.hostname === domain || sourceUrl.hostname.slice(-(domain.length + 1)) === "." + domain;
      });
      if (sourceUrl.protocol !== "https:" || !trustedHost) {
        throw new Error("The AI source link must be from an official Indian government source.");
      }
      return {
        q: item.question.trim(), o: item.options.map(function (option) { return option.trim(); }),
        a: "ABCD".indexOf(item.answer), e: item.explanation.trim(),
        src: sourceUrl.href, srcTitle: item.sourceTitle.trim(), srcDate: item.sourceDate
      };
    });

    var expected = {};
    paraphraseQs.forEach(function (q) { expected[q.i] = q; });
    var seen = {};
    var paraphrases = data.paraphrases.map(function (item) {
      var original = item && expected[item.id];
      if (!original || seen[item.id] || typeof item.question !== "string" ||
          !item.question.trim() || item.question.length > 500 ||
          item.question.trim().toLowerCase() === original.q.trim().toLowerCase()) {
        throw new Error("The AI returned an invalid or unchanged paraphrase.");
      }
      seen[item.id] = true;
      return { id: item.id, q: item.question.trim() };
    });
    if (paraphrases.length !== paraphraseQs.length) throw new Error("The AI missed a requested paraphrase.");
    return { current: current, paraphrases: paraphrases };
  }

  function addVariations(qs) {
    var slots = variationPlan(qs);
    var currentCount = slots.current.length;
    var paraphraseQs = slots.paraphrase.map(function (idx) { return qs[idx]; });
    if (!currentCount && !paraphraseQs.length) return Promise.resolve(qs);
    if (!cfg.aiEndpoint) return Promise.reject(new Error("The AI question service is not configured."));

    var prompt = {
      asOf: new Date().toISOString().slice(0, 10),
      currentQuestionCount: currentCount,
      paraphraseCount: paraphraseQs.length,
      paraphraseQuestions: paraphraseQs.map(function (q) {
        return { id: q.i, topic: q.t, unit: q.u, question: q.q };
      })
    };
    var requestText = "Create exactly " + currentCount + " multiple-choice questions about important events in India " +
      "from the last 90 days that a civil servant or student should know. Use only verifiable official Indian sources " +
      "(government, PIB, RBI, ISRO or Election Commission pages). Each question must have exactly four concise options, " +
      "one unambiguous correct answer, and a short factual explanation. Do not invent dates, outcomes or statistics. " +
      "Include the official source title, HTTPS URL and publication date (YYYY-MM-DD) for each question. " +
      "Also paraphrase each supplied question stem only: preserve its exact meaning, facts and difficulty; do not answer it, " +
      "add facts, or change options. Return only JSON with this shape: " +
      "{\"currentQuestions\":[{\"question\":\"...\",\"options\":[\"...\",\"...\",\"...\",\"...\"],\"answer\":\"A\"," +
      "\"explanation\":\"...\",\"sourceTitle\":\"...\",\"sourceUrl\":\"https://...\",\"sourceDate\":\"YYYY-MM-DD\"}]," +
      "\"paraphrases\":[{\"id\":\"...\",\"question\":\"...\"}]}. " +
      "Use the supplied data and do not include any extra fields: " + JSON.stringify(prompt);
    var controller = new AbortController();
    var timeout = window.setTimeout(function () { controller.abort(); }, 90000);
    return fetch(cfg.aiEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "auto",
        prompt: requestText,
        max_tokens: Math.min(6000, 500 + currentCount * 300 + paraphraseQs.length * 100),
        stream: false
      }),
      signal: controller.signal
    }).then(function (response) {
      if (!response.ok) throw new Error("The AI service returned status " + response.status + ".");
      return response.json();
    }).then(function (data) {
      if (!data || typeof data.response !== "string") throw new Error("The AI service returned an unexpected response.");
      var variations = parseVariations(data.response, currentCount, paraphraseQs);
      var result = qs.map(function (q) {
        var copy = {};
        for (var k in q) copy[k] = q[k];
        if (Array.isArray(q.o)) copy.o = q.o.slice();
        if (Array.isArray(q.shuf)) copy.shuf = q.shuf.slice();
        if (Array.isArray(q.items)) copy.items = q.items.slice();
        return copy;
      });
      variations.paraphrases.forEach(function (variation) {
        var idx = result.findIndex(function (q) { return q.i === variation.id; });
        result[idx].q = variation.q;
        result[idx].v = "AI-reworded";
      });
      variations.current.forEach(function (question, index) {
        var slot = slots.current[index], original = result[slot];
        result[slot] = {
          i: "ai-current-" + Date.now().toString(36) + "-" + index,
          p: original.p, pn: original.pn, u: "Current affairs", t: "India",
          q: question.q, o: question.o, a: question.a, e: question.e, m: original.m, s: "ai",
          v: "AI current affairs", src: question.src, srcTitle: question.srcTitle, srcDate: question.srcDate
        };
      });
      return result;
    }).finally(function () { window.clearTimeout(timeout); });
  }

  function scaledMinutes(n) {
    return Math.max(1, Math.ceil(cfg.minutes * n / cfg.officialQuestions));
  }

  function renderStart(data) {
    var qs = plan(data);
    var n = qs.length, mins = scaledMinutes(n), max = 0;
    qs.forEach(function (q) { max += q.m; });
    clear(app);
    app.appendChild(el("h2", null, "Before you start"));
    var ul = el("ul", "t-points");
    var line1 = n + " questions, " + num(max) + " marks.";
    if (n !== cfg.officialQuestions) {
      line1 += " The test clock is scaled " + (n < cfg.officialQuestions ? "down" : "up") +
        " from the reference duration for " + cfg.officialQuestions + " questions.";
    }
    ul.appendChild(el("li", null, line1));
    var t2 = el("li");
    t2.appendChild(el("strong", null, "Test clock: " + minutesText(mins) + ". "));
    t2.appendChild(document.createTextNode("It counts only while you are answering and stops when you pause."));
    ul.appendChild(t2);
    var t3 = el("li");
    t3.appendChild(el("strong", null, "Overall limit: " + minutesText(overallLimitMinutes(mins)) + ". "));
    t3.appendChild(document.createTextNode("It starts when you press Start and does not stop when you pause. When it ends, the test is submitted with the answers you have saved."));
    ul.appendChild(t3);
    var marks = [];
    cfg.sections.forEach(function (s) { marks.push(num(s.marks)); });
    var uniq = marks.filter(function (v, i2) { return marks.indexOf(v) === i2; });
    var mk = "Each correct answer earns " + uniq.join(" or ") + " marks";
    var neg = cfg.neg > 0 ? " Each wrong answer loses " + cfg.negText + " of that question\u2019s marks. Unattempted questions lose nothing." : " There is no negative marking.";
    ul.appendChild(el("li", null, mk + "." + neg));
    var variations = variationPlan(qs);
    ul.appendChild(el("li", null, "For this attempt, " + variations.current.length +
      " AI-generated current-affairs question(s) and " + variations.paraphrase.length +
      " AI-reworded question(s) will be prepared. AI questions include official-source links in the answer review; verify current-affairs details."));
    ul.appendChild(el("li", null, "The AI request sends selected question text to Wisrut\u2019s AI service. Your answers and results are not sent."));
    var t4 = el("li");
    t4.appendChild(el("strong", null, "Your progress stays in this browser only. "));
    t4.appendChild(document.createTextNode("Every answer is saved as you tap it. You can pause or close the page and continue later on this same phone or computer, in the same browser. If you clear site data, use a private window or switch device, a test in progress is lost. Wisrut does not keep your answers or results."));
    ul.appendChild(t4);
    ul.appendChild(el("li", null, "Questions may still be under teacher review. This is a practice test, not an official paper."));
    app.appendChild(ul);
    if (cfg.preview) app.appendChild(el("p", "notice warn", "Preview build. This test is for checking the site and must not be published."));
    if (!store()) app.appendChild(el("p", "notice warn", "Your browser is blocking saved data. You can still take the test, but you cannot pause and come back after closing the page."));
    var go = el("button", "btn", "Start the test");
    go.type = "button";
    var status = el("p", "notice warn", "");
    status.hidden = true;
    var fallback = null;
    go.addEventListener("click", function () {
      go.disabled = true;
      go.textContent = "Preparing AI questions\u2026";
      status.hidden = false;
      status.textContent = "Preparing the current-affairs questions and paraphrases. This may take a little while.";
      addVariations(qs).then(function (varied) {
        begin(varied, mins, true);
      }).catch(function (err) {
        go.disabled = false;
        go.textContent = "Retry AI variation";
        status.textContent = "Could not prepare AI variations: " +
          (err && err.name === "AbortError" ? "The request timed out." : (err && err.message) || "Please try again.");
        if (!fallback) {
          fallback = el("button", "btn ghost", "Start with bank questions only");
          fallback.type = "button";
          fallback.addEventListener("click", function () { begin(qs, mins, false); });
          app.insertBefore(fallback, status);
        }
      });
    });
    app.appendChild(go);
    app.appendChild(status);
  }

  function begin(qs, mins, aiVariationApplied) {
    var now = Date.now();
    st = {
      v: 1, id: cfg.id, exam: cfg.exam, name: cfg.name, status: "running",
      startedAt: now, activeMs: 0, runSince: now, lastSeen: now,
      limitMs: mins * 60000, cur: 0, ans: {}, mark: {}, neg: cfg.neg, negText: cfg.negText,
      qualifying: cfg.qualifying, qs: qs, mins: mins, aiVariationApplied: aiVariationApplied
    };
    save(QKEY, qs);
    persist();
    showTest();
  }

  // ---------------------------------------------------------------- resume screen
  function showResume() {
    clear(app);
    var now = Date.now();
    app.appendChild(el("h2", null, "Your test is waiting"));
    var ul = el("ul", "t-points");
    ul.appendChild(el("li", null, "Test clock left: " + fmt(st.limitMs - activeMs(now)) + " (stopped while you are away)."));
    ul.appendChild(el("li", null, "Overall limit left: " + fmt(capMs() - (now - st.startedAt)) + " (keeps running)."));
    var done = 0;
    for (var k in st.ans) done++;
    ul.appendChild(el("li", null, done + " of " + st.qs.length + " questions answered."));
    app.appendChild(ul);
    var go = el("button", "btn", "Resume the test");
    go.type = "button";
    go.addEventListener("click", function () {
      st.status = "running"; st.runSince = Date.now(); st.lastSeen = st.runSince;
      persist();
      showTest();
    });
    app.appendChild(go);
    var del = el("button", "btn ghost", "Discard this test");
    del.type = "button";
    del.addEventListener("click", function () {
      if (del.getAttribute("data-sure") !== "1") {
        del.setAttribute("data-sure", "1");
        del.textContent = "Tap again to discard it for good";
        return;
      }
      drop(KEY); drop(QKEY); st = null; showStart();
    });
    app.appendChild(del);
  }

  // ---------------------------------------------------------------- test screen
  function showTest() {
    clear(app);
    els = {};
    var bar = el("div", "t-bar");
    var c1 = el("div", "t-clock");
    c1.appendChild(el("span", "t-label", "Test time left"));
    els.c1 = el("strong", null, "0:00:00");
    c1.appendChild(els.c1);
    var c2 = el("div", "t-clock");
    c2.appendChild(el("span", "t-label", "Overall limit left"));
    els.c2 = el("strong", null, "0:00:00");
    c2.appendChild(els.c2);
    els.pause = el("button", "btn t-pause", "Pause");
    els.pause.type = "button";
    els.pause.addEventListener("click", pauseTest);
    bar.appendChild(c1); bar.appendChild(c2); bar.appendChild(els.pause);
    app.appendChild(bar);
    els.warn = el("p", "notice warn", "");
    els.warn.hidden = true;
    app.appendChild(els.warn);

    els.body = el("div", "t-body");
    app.appendChild(els.body);
    els.paused = el("div", "t-paused");
    els.paused.hidden = true;
    els.paused.appendChild(el("h2", null, "Test paused"));
    els.paused.appendChild(el("p", null, "Your test clock has stopped and the questions are hidden. The overall limit is still running."));
    var rb = el("button", "btn", "Resume the test");
    rb.type = "button";
    rb.addEventListener("click", resumeTest);
    els.paused.appendChild(rb);
    app.appendChild(els.paused);

    els.submitBox = el("div", "t-submit");
    app.appendChild(els.submitBox);
    renderSubmitButton();

    renderQuestion();
    applyPauseView();
    tick();
    if (timer) clearInterval(timer);
    timer = setInterval(tick, 1000);
  }

  function renderSubmitButton() {
    clear(els.submitBox);
    var b = el("button", "btn ghost", "Submit the test");
    b.type = "button";
    b.addEventListener("click", confirmSubmit);
    els.submitBox.appendChild(b);
  }

  function counts() {
    var answered = 0, marked = 0, i;
    for (i = 0; i < st.qs.length; i++) {
      if (window.WisrutMarking.isAttempted(st.qs[i], st.ans[st.qs[i].i])) answered++;
      if (st.mark[st.qs[i].i]) marked++;
    }
    return { answered: answered, marked: marked, total: st.qs.length };
  }

  function confirmSubmit() {
    var c = counts();
    clear(els.submitBox);
    var box = el("div", "notice");
    box.appendChild(el("p", null, "Submit now? You have answered " + c.answered + " of " + c.total + " questions" +
      (c.marked ? " and " + c.marked + " marked for review" : "") + ". You cannot change answers after you submit."));
    var yes = el("button", "btn", "Yes, submit");
    yes.type = "button";
    yes.addEventListener("click", function () { finish("user"); });
    var no = el("button", "btn ghost", "Keep working");
    no.type = "button";
    no.addEventListener("click", renderSubmitButton);
    box.appendChild(yes); box.appendChild(no);
    els.submitBox.appendChild(box);
  }

  var matchSel = 0;

  function readableAnswer(qq, aa) {
    var tt = qq.type || "mcq";
    if (aa === undefined || aa === null) return "Not attempted";
    if (tt === "mcq") {
      var idx = (typeof aa === "number") ? aa : (typeof aa === "string" ? "abcdef".indexOf(aa.toLowerCase()) : -1);
      return (idx >= 0 && Array.isArray(qq.o)) ? (String.fromCharCode(65 + idx) + ". " + qq.o[idx]) : String(aa);
    }
    if (tt === "mcq_multi") {
      var arr = Array.isArray(aa) ? aa : [];
      return arr.length ? arr.map(function (x) { return String(x).toUpperCase(); }).join(", ") : "None";
    }
    if (tt === "true_false") {
      return (aa === "t" || aa === true) ? "True" : "False";
    }
    if (tt === "assertion_reason") {
      return String(aa).toUpperCase();
    }
    if (tt === "fill_blank" || tt === "numerical") {
      return String(aa);
    }
    if (tt === "match") {
      var pairs = (aa && typeof aa === "object") ? aa : {};
      var parts = [];
      for (var li = 1; li <= (qq.left || []).length; li++) {
        var v = pairs[li] || pairs[String(li)];
        if (v) parts.push(li + " to " + String.fromCharCode(64 + (typeof v === "number" ? v : parseInt(v, 10))));
      }
      return parts.length ? parts.join(", ") : "No pairs";
    }
    if (tt === "ordering") {
      var order = Array.isArray(aa) ? aa : [];
      return order.map(function (idx) { return (qq.items || [])[idx]; }).filter(function (x) { return x; }).join(" \u2192 ");
    }
    return String(aa);
  }
  function readableCorrect(qq) {
    var tt = qq.type || "mcq";
    if (tt === "mcq") {
      var idx = (typeof qq.a === "number") ? qq.a : (typeof qq.a === "string" ? "abcdef".indexOf(qq.a.toLowerCase()) : -1);
      return (idx >= 0 && Array.isArray(qq.o)) ? (String.fromCharCode(65 + idx) + ". " + qq.o[idx]) : String(qq.a);
    }
    if (tt === "mcq_multi") {
      return Array.isArray(qq.answers) ? qq.answers.map(function (x) { return String(x).toUpperCase(); }).join(", ") : "";
    }
    if (tt === "true_false") {
      return qq.answer === true ? "True" : "False";
    }
    if (tt === "assertion_reason") {
      return String(qq.answer).toUpperCase();
    }
    if (tt === "fill_blank") {
      return (qq.accepted || []).join(" / ");
    }
    if (tt === "numerical") {
      return String(qq.answer) + (qq.unit ? " " + qq.unit : "");
    }
    if (tt === "match") {
      var pairs = qq.pairs || {};
      var parts = [];
      for (var li = 1; li <= (qq.left || []).length; li++) {
        var v = pairs[li] || pairs[String(li)];
        parts.push(li + " to " + String.fromCharCode(64 + (typeof v === "number" ? v : parseInt(v, 10))));
      }
      return parts.join(", ");
    }
    if (tt === "ordering") {
      return (qq.items || []).join(" \u2192 ");
    }
    return "";
  }
  function typeLabel(q) {
    var t = q.type || "mcq";
    if (t === "mcq") return "Choose one correct option";
    if (t === "mcq_multi") return (q.scoring === "all") ? "Choose all that are correct (exact set)" : "Choose all that are correct";
    if (t === "true_false") return "True or false";
    if (t === "assertion_reason") return "Assertion and reason";
    if (t === "fill_blank") return "Fill in the blank";
    if (t === "numerical") return "Numerical answer";
    if (t === "match") return "Match the following";
    if (t === "ordering") return "Ordering";
    return t;
  }

  function renderQuestion() {
    var body = els.body;
    clear(body);
    var q = st.qs[st.cur];
    var main = el("div", "t-q");
    var multi = cfg.sections.length > 1;
    var meta = "Question " + (st.cur + 1) + " of " + st.qs.length + " \u00b7 " + (multi ? q.pn + " \u00b7 " : "") + q.u;
    main.appendChild(el("p", "meta", meta));
    if (q.v) main.appendChild(el("p", "small", q.v));
    main.appendChild(el("p", "small", typeLabel(q)));
    var t = q.type || "mcq";

    if (t === "mcq") {
      main.appendChild(el("p", "t-text", q.q));
      var group = el("div", "t-opts");
      group.setAttribute("role", "radiogroup");
      group.setAttribute("aria-label", "Answer choices");
      q.o.forEach(function (txt, idx) {
        var lab = el("label", "t-opt");
        var inp = el("input");
        inp.type = "radio"; inp.name = "ans"; inp.value = String(idx);
        if (st.ans[q.i] === idx || (typeof st.ans[q.i] === "string" && "abcdef".indexOf(st.ans[q.i].toLowerCase()) === idx)) { inp.checked = true; lab.className += " on"; }
        inp.addEventListener("change", function () {
          var letter = String.fromCharCode(97 + idx);
          st.ans[q.i] = letter;
          persist();
          renderQuestion();
        });
        lab.appendChild(inp);
        lab.appendChild(el("span", null, LETTERS.charAt(idx) + ". " + txt));
        group.appendChild(lab);
      });
      main.appendChild(group);
    } else if (t === "mcq_multi") {
      main.appendChild(el("p", "t-text", q.q));
      var hint = (q.scoring === "all")
        ? "Choose all that are correct. You get marks only if you choose exactly the right set."
        : "Choose all that are correct. Wrong ticks reduce your marks.";
      main.appendChild(el("p", "small", hint));
      var selected = Array.isArray(st.ans[q.i]) ? st.ans[q.i].slice() : [];
      var group2 = el("div", "t-opts");
      q.o.forEach(function (txt, idx) {
        var letter = String.fromCharCode(97 + idx);
        var lab = el("label", "t-opt");
        var inp = el("input");
        inp.type = "checkbox"; inp.value = letter;
        if (selected.indexOf(letter) >= 0) { inp.checked = true; lab.className += " on"; }
        inp.addEventListener("change", function () {
          var cur = Array.isArray(st.ans[q.i]) ? st.ans[q.i].slice() : [];
          if (inp.checked) { if (cur.indexOf(letter) < 0) cur.push(letter); }
          else { cur = cur.filter(function (x) { return x !== letter; }); }
          if (cur.length === 0) delete st.ans[q.i]; else st.ans[q.i] = cur;
          persist();
          renderQuestion();
        });
        lab.appendChild(inp);
        lab.appendChild(el("span", null, letter.toUpperCase() + ". " + txt));
        group2.appendChild(lab);
      });
      main.appendChild(group2);
    } else if (t === "true_false") {
      main.appendChild(el("p", "t-text", q.q));
      var group3 = el("div", "t-opts");
      ["True", "False"].forEach(function (label, idx) {
        var val = (idx === 0) ? "t" : "f";
        var lab = el("label", "t-opt");
        var inp = el("input");
        inp.type = "radio"; inp.name = "tf"; inp.value = val;
        if (st.ans[q.i] === val) { inp.checked = true; lab.className += " on"; }
        inp.addEventListener("change", function () {
          st.ans[q.i] = val;
          persist();
          renderQuestion();
        });
        lab.appendChild(inp);
        lab.appendChild(el("span", null, label));
        group3.appendChild(lab);
      });
      main.appendChild(group3);
    } else if (t === "assertion_reason") {
      if (q.q) main.appendChild(el("p", "t-text", q.q));
      var aBlock = el("div", "t-block");
      aBlock.appendChild(el("strong", null, "Assertion (A): "));
      aBlock.appendChild(document.createTextNode(q.assertion));
      main.appendChild(aBlock);
      var rBlock = el("div", "t-block");
      rBlock.appendChild(el("strong", null, "Reason (R): "));
      rBlock.appendChild(document.createTextNode(q.reason));
      main.appendChild(rBlock);
      var group4 = el("div", "t-opts");
      group4.setAttribute("role", "radiogroup");
      q.o.forEach(function (txt, idx) {
        var letter = String.fromCharCode(97 + idx);
        var lab = el("label", "t-opt");
        var inp = el("input");
        inp.type = "radio"; inp.name = "ar"; inp.value = letter;
        if (st.ans[q.i] === letter) { inp.checked = true; lab.className += " on"; }
        inp.addEventListener("change", function () {
          st.ans[q.i] = letter;
          persist();
          renderQuestion();
        });
        lab.appendChild(inp);
        lab.appendChild(el("span", null, "(" + letter + ") " + txt));
        group4.appendChild(lab);
      });
      main.appendChild(group4);
    } else if (t === "fill_blank") {
      var qtext = q.q || "";
      if (qtext.indexOf("___") >= 0) {
        var parts = qtext.split("___");
        var pEl = el("p", "t-text", "");
        pEl.appendChild(document.createTextNode(parts[0]));
        var blank = el("span", "t-blank", "___");
        pEl.appendChild(blank);
        if (parts.length > 1) pEl.appendChild(document.createTextNode(parts.slice(1).join("___")));
        main.appendChild(pEl);
      } else {
        main.appendChild(el("p", "t-text", qtext));
      }
      var lbl = el("label", "t-fieldlabel", "Type your answer");
      var inpF = el("input");
      inpF.type = "text"; inpF.maxLength = 120; inpF.autocomplete = "off"; inpF.autocapitalize = "off"; inpF.autocorrect = "off"; inpF.spellcheck = false;
      inpF.className = "t-input";
      inpF.value = (typeof st.ans[q.i] === "string") ? st.ans[q.i] : "";
      inpF.addEventListener("input", function () {
        var v = inpF.value;
        if (v.trim() === "") delete st.ans[q.i]; else st.ans[q.i] = v;
        persist();
      });
      lbl.appendChild(inpF);
      main.appendChild(lbl);
    } else if (t === "numerical") {
      main.appendChild(el("p", "t-text", q.q));
      var lblN = el("label", "t-fieldlabel", "Type a number");
      var inpN = el("input");
      inpN.type = "text";
      inpN.maxLength = 120;
      inpN.autocomplete = "off"; inpN.autocapitalize = "off"; inpN.autocorrect = "off"; inpN.spellcheck = false;
      inpN.className = "t-input";
      if (q.answer < 0) inpN.inputMode = "text"; else inpN.inputMode = "decimal";
      inpN.value = (typeof st.ans[q.i] === "string") ? st.ans[q.i] : "";
      inpN.addEventListener("input", function () {
        var v = inpN.value;
        if (v.trim() === "") delete st.ans[q.i]; else st.ans[q.i] = v;
        persist();
      });
      lblN.appendChild(inpN);
      if (q.unit) {
        var unitSpan = el("span", "t-unit", " " + q.unit);
        lblN.appendChild(unitSpan);
      }
      main.appendChild(lblN);
    } else if (t === "match") {
      main.appendChild(el("p", "t-text", q.q));
      // restore pairs
      var pairs = {};
      if (st.ans[q.i] && typeof st.ans[q.i] === "object") {
        pairs = {};
        for (var kk in st.ans[q.i]) pairs[kk] = st.ans[q.i][kk];
      }
      // selected left
      if (matchSel === 0) matchSel = 0;
      // pair line
      var pairLine = el("p", "small", "");
      var pairTexts = [];
      for (var li = 1; li <= q.left.length; li++) {
        if (pairs[li] || pairs[String(li)]) {
          var ri = pairs[li] || pairs[String(li)];
          var rightLetter = String.fromCharCode(64 + (typeof ri === "number" ? ri : parseInt(ri, 10)));
          pairTexts.push(li + " to " + rightLetter);
        }
      }
      pairLine.textContent = pairTexts.length ? pairTexts.join(", ") : "No pairs yet.";
      main.appendChild(pairLine);
      main.appendChild(el("p", "small", "Tap an item in List 1, then tap an item in List 2 to pair them. Tapping a paired item removes that pair."));
      var wrap = el("div", "t-matchwrap");
      var list1 = el("div", "t-matchlist");
      list1.appendChild(el("p", "small", "List 1"));
      q.left.forEach(function (txt, idx) {
        var num = idx + 1;
        var btn = el("button", "t-matchrow", num + ". " + txt);
        btn.type = "button";
        var cls = "t-matchrow";
        if (matchSel === num) cls += " sel";
        var pairedRight = pairs[num] || pairs[String(num)];
        if (pairedRight) cls += " paired";
        btn.className = cls;
        btn.addEventListener("click", function () {
          // if paired, remove pair
          if (pairedRight) {
            delete pairs[num]; delete pairs[String(num)];
            // remove from saved
            var saved = {};
            for (var k in pairs) saved[k] = pairs[k];
            if (Object.keys(saved).length === 0) delete st.ans[q.i]; else st.ans[q.i] = saved;
            matchSel = 0;
            persist();
            renderQuestion();
            return;
          }
          if (matchSel === num) { matchSel = 0; renderQuestion(); return; }
          matchSel = num;
          renderQuestion();
        });
        list1.appendChild(btn);
      });
      var list2 = el("div", "t-matchlist");
      list2.appendChild(el("p", "small", "List 2"));
      q.right.forEach(function (txt, idx) {
        var letter = String.fromCharCode(65 + idx);
        var rightNum = idx + 1;
        var btn = el("button", "t-matchrow", letter + ". " + txt);
        btn.type = "button";
        var cls = "t-matchrow";
        // find if this right is paired
        var pairedLeft = null;
        for (var li = 1; li <= q.left.length; li++) {
          var v = pairs[li] || pairs[String(li)];
          if (v && (typeof v === "number" ? v : parseInt(v, 10)) === rightNum) { pairedLeft = li; break; }
        }
        if (pairedLeft) cls += " paired";
        btn.className = cls;
        btn.addEventListener("click", function () {
          if (pairedLeft) {
            // remove that pair
            delete pairs[pairedLeft]; delete pairs[String(pairedLeft)];
            var saved = {};
            for (var k in pairs) saved[k] = pairs[k];
            if (Object.keys(saved).length === 0) delete st.ans[q.i]; else st.ans[q.i] = saved;
            matchSel = 0;
            persist();
            renderQuestion();
            return;
          }
          if (matchSel > 0) {
            pairs[matchSel] = rightNum;
            var saved2 = {};
            for (var k in pairs) saved2[k] = pairs[k];
            st.ans[q.i] = saved2;
            matchSel = 0;
            persist();
            renderQuestion();
          }
        });
        list2.appendChild(btn);
      });
      wrap.appendChild(list1);
      wrap.appendChild(list2);
      main.appendChild(wrap);
    } else if (t === "ordering") {
      main.appendChild(el("p", "t-text", q.q));
      // current order
      var currentOrder = Array.isArray(st.ans[q.i]) ? st.ans[q.i].slice() : null;
      if (!currentOrder || currentOrder.length !== q.items.length) {
        currentOrder = (q.shuf || []).slice();
      }
      // normalize 1-based to 0-based if needed
      // (assume saved as 0-based; if values are 1..n, convert)
      var maxv = Math.max.apply(null, currentOrder);
      if (maxv === currentOrder.length && currentOrder.indexOf(0) < 0) {
        for (var i = 0; i < currentOrder.length; i++) currentOrder[i] -= 1;
      }
      var list = el("div", "t-orderlist");
      currentOrder.forEach(function (itemIdx, pos) {
        var row = el("div", "t-orderrow");
        var num = el("span", "t-ordernum", String(pos + 1));
        row.appendChild(num);
        row.appendChild(el("span", "t-ordertext", q.items[itemIdx]));
        var up = el("button", "btn ghost t-orderbtn", "Up");
        up.type = "button"; up.disabled = pos === 0;
        up.addEventListener("click", function () {
          if (pos === 0) return;
          var tmp = currentOrder[pos - 1]; currentOrder[pos - 1] = currentOrder[pos]; currentOrder[pos] = tmp;
          st.ans[q.i] = currentOrder.slice();
          persist();
          renderQuestion();
        });
        var down = el("button", "btn ghost t-orderbtn", "Down");
        down.type = "button"; down.disabled = pos === currentOrder.length - 1;
        down.addEventListener("click", function () {
          if (pos === currentOrder.length - 1) return;
          var tmp = currentOrder[pos + 1]; currentOrder[pos + 1] = currentOrder[pos]; currentOrder[pos] = tmp;
          st.ans[q.i] = currentOrder.slice();
          persist();
          renderQuestion();
        });
        row.appendChild(up); row.appendChild(down);
        list.appendChild(row);
      });
      main.appendChild(list);
      var keep = el("button", "btn", "Keep this order");
      keep.type = "button";
      keep.addEventListener("click", function () {
        st.ans[q.i] = currentOrder.slice();
        persist();
        renderQuestion();
      });
      main.appendChild(keep);
      main.appendChild(el("p", "small", "Use Up and Down to reorder. The question counts as answered after your first move or after you tap Keep this order."));
    }

    body.appendChild(main);

    var row = el("div", "t-nav");
    var prev = el("button", "btn ghost", "Previous");
    prev.type = "button"; prev.disabled = st.cur === 0;
    prev.addEventListener("click", function () { go(st.cur - 1); });
    var next = el("button", "btn ghost", "Next");
    next.type = "button"; next.disabled = st.cur === st.qs.length - 1;
    next.addEventListener("click", function () { go(st.cur + 1); });
    var mk = el("button", "btn ghost", st.mark[q.i] ? "Remove review mark" : "Mark for review");
    mk.type = "button";
    mk.setAttribute("aria-pressed", st.mark[q.i] ? "true" : "false");
    mk.addEventListener("click", function () {
      if (st.mark[q.i]) delete st.mark[q.i]; else st.mark[q.i] = 1;
      persist(); renderQuestion();
    });
    var clr = el("button", "btn ghost", "Clear answer");
    clr.type = "button";
    var attemptedNow = window.WisrutMarking.isAttempted(q, st.ans[q.i]);
    clr.disabled = !attemptedNow;
    clr.addEventListener("click", function () { delete st.ans[q.i]; persist(); renderQuestion(); });
    row.appendChild(prev); row.appendChild(next); row.appendChild(mk); row.appendChild(clr);
    main.appendChild(row);

    var c = counts();
    var det = el("details", "t-pal");
    if (window.innerWidth >= 900) det.open = true;
    det.appendChild(el("summary", null, "Question list (" + c.answered + " of " + c.total + " answered)"));
    var lastPaper = null, grid = null;
    st.qs.forEach(function (qq, idx) {
      if (multi && qq.p !== lastPaper) {
        lastPaper = qq.p;
        det.appendChild(el("p", "small t-papername", qq.pn));
        grid = el("div", "t-grid");
        det.appendChild(grid);
      } else if (!grid) {
        grid = el("div", "t-grid");
        det.appendChild(grid);
      }
      var b = el("button", "t-num", String(idx + 1));
      b.type = "button";
      var cls = "t-num";
      var label = "Question " + (idx + 1);
      var attemptedFlag = window.WisrutMarking.isAttempted(qq, st.ans[qq.i]);
      if (attemptedFlag) { cls += " ans"; label += ", answered"; } else { label += ", not answered"; }
      if (st.mark[qq.i]) { cls += " mk"; label += ", marked for review"; }
      if (idx === st.cur) { cls += " cur"; b.setAttribute("aria-current", "true"); }
      b.className = cls;
      b.setAttribute("aria-label", label);
      b.addEventListener("click", function () { go(idx); });
      grid.appendChild(b);
    });
    det.appendChild(el("p", "small", "Filled: answered. Dotted corner: marked for review. Outlined: current."));
    body.appendChild(det);
  }

  function go(i) {
    if (i < 0 || i >= st.qs.length) return;
    matchSel = 0;
    st.cur = i;
    persist();
    renderQuestion();
    window.scrollTo(0, 0);
  }

  function applyPauseView() {
    var paused = st.status === "paused";
    els.body.hidden = paused;
    els.paused.hidden = !paused;
    els.pause.hidden = paused;
    els.submitBox.hidden = false;
  }

  function pauseTest() {
    var now = Date.now();
    st.activeMs = activeMs(now);
    st.runSince = 0;
    st.status = "paused";
    persist();
    applyPauseView();
    tick();
  }
  function resumeTest() {
    var now = Date.now();
    st.status = "running";
    st.runSince = now;
    st.lastSeen = now;
    persist();
    applyPauseView();
    tick();
  }

  function tick() {
    if (!st || st.status === "done") return;
    var now = Date.now();
    var left1 = st.limitMs - activeMs(now);
    var left2 = capMs() - (now - st.startedAt);
    if (left2 <= 0) { finish("window"); return; }
    if (left1 <= 0) { finish("time"); return; }
    els.c1.textContent = fmt(left1);
    els.c2.textContent = fmt(left2);
    var msg = "";
    if (st.status === "running" && left2 < left1) msg = "The overall limit will end your test before the test clock does.";
    else if (left2 < 15 * 60000) msg = "Less than 15 minutes left on the overall limit.";
    else if (left1 < 5 * 60000) msg = "Less than 5 minutes left on the test clock.";
    els.warn.textContent = msg;
    els.warn.hidden = !msg;
    ticks++;
    if (st.status === "running" && ticks % 5 === 0) { st.lastSeen = now; persist(); }
  }

  function markSeen() {
    if (st && st.status === "running") { st.lastSeen = Date.now(); persist(); }
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) markSeen(); });
  window.addEventListener("pagehide", markSeen);

  // ---------------------------------------------------------------- finish and result
  function score() {
    var r = { score: 0, max: 0, right: 0, partly: 0, wrong: 0, skipped: 0, units: {}, unitOrder: [], papers: {}, paperOrder: [] };
    st.qs.forEach(function (q) {
      var pk = q.p;
      if (!r.papers[pk]) { r.papers[pk] = { name: q.pn, score: 0, max: 0 }; r.paperOrder.push(pk); }
      var uk = q.p + "|" + q.u;
      if (!r.units[uk]) { r.units[uk] = { name: q.u, paper: q.pn, score: 0, max: 0 }; r.unitOrder.push(uk); }
      var u = r.units[uk];
      var m = window.WisrutMarking.mark(q, st.ans[q.i]);
      r.max += m.max;
      r.score += m.score;
      r.papers[pk].max += m.max;
      r.papers[pk].score += m.score;
      u.max += m.max;
      u.score += m.score;
      if (m.status === "right") r.right++;
      else if (m.status === "partly") r.partly++;
      else if (m.status === "wrong") r.wrong++;
      else r.skipped++;
    });
    return r;
  }

  function finish(reason) {
    if (!st || st.status === "done") return;
    var now = Date.now();
    st.activeMs = Math.min(st.limitMs, activeMs(now));
    st.runSince = 0;
    st.status = "done";
    st.endedAt = now;
    st.endReason = reason;
    if (timer) { clearInterval(timer); timer = null; }
    var r = score();
    st.summary = { score: r.score, max: r.max };
    persist();
    if (!cfg.preview) {
      var hist = load(HIST_KEY) || [];
      hist.unshift({ id: cfg.id, exam: cfg.exam, name: cfg.name, at: now, score: r.score, max: r.max });
      save(HIST_KEY, hist.slice(0, 30));
    }
    showResult();
  }

  function table(headers, rows, cls) {
    var wrap = el("div", "tablewrap");
    var t = el("table", cls || "plain");
    var thead = el("thead"), hr = el("tr");
    headers.forEach(function (h) { hr.appendChild(el("th", null, h)); });
    thead.appendChild(hr);
    t.appendChild(thead);
    var tb = el("tbody");
    rows.forEach(function (row) {
      var tr = el("tr");
      row.forEach(function (c) { tr.appendChild(el("td", null, c)); });
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    wrap.appendChild(t);
    return wrap;
  }

  function showResult() {
    var r = score();
    clear(app);
    var multi = cfg.sections.length > 1;
    app.appendChild(el("h2", null, "Your result"));
    if (!st.aiVariationApplied) {
      app.appendChild(el("p", "notice warn", "AI variation was unavailable for this attempt; the test used questions from the published bank."));
    }
    var why = { time: "Your test clock ran out, so the test was submitted with your saved answers.",
                window: "The overall time limit ended, so the test was submitted with your saved answers." }[st.endReason];
    if (why) app.appendChild(el("p", "notice", why));
    var big = el("p", "t-score");
    big.appendChild(el("strong", null, num(r.score)));
    big.appendChild(document.createTextNode(" out of " + num(r.max) + " marks"));
    app.appendChild(big);
    var attempted = r.right + r.partly + r.wrong;
    var acc = attempted ? Math.round(100 * r.right / attempted) : 0;
    app.appendChild(el("p", "small", attempted ? ("Accuracy: " + acc + "% of the questions you attempted were right.") : "You did not attempt any question."));
    if (st.qualifying) {
      var pct = r.max ? 100 * r.score / r.max : 0;
      var ok = pct >= st.qualifying;
      app.appendChild(el("p", ok ? "notice" : "notice warn",
        "Qualifying mark in the real exam: " + st.qualifying + "% of the total. You scored " + (Math.round(pct * 10) / 10) + "%, so you " + (ok ? "reached" : "did not reach") + " it."));
    }
    app.appendChild(el("p", "small", "Right: " + r.right + " \u00b7 Partly right: " + r.partly + " \u00b7 Wrong: " + r.wrong + " \u00b7 Skipped: " + r.skipped));
    app.appendChild(table(["Total", "Right", "Partly right", "Wrong", "Skipped", "Test time used"],
      [[String(st.qs.length), String(r.right), String(r.partly), String(r.wrong), String(r.skipped), fmt(st.activeMs)]]));

    if (multi) {
      app.appendChild(el("h3", null, "Paper-wise marks"));
      var prow = [];
      r.paperOrder.forEach(function (pk) { var p = r.papers[pk]; prow.push([p.name, num(p.score) + " / " + num(p.max)]); });
      app.appendChild(table(["Paper", "Marks"], prow));
    }

    app.appendChild(el("h3", null, "Unit-wise result"));
    app.appendChild(el("p", "small", "Units marked \u201cRevise\u201d are those where you got fewer than half of the questions right."));
    var urows = [];
    r.unitOrder.forEach(function (k) {
      var u = r.units[k];
      var pct = u.max ? u.score / u.max : 0;
      var weak = pct < 0.5;
      urows.push([(multi ? u.paper + ": " : "") + u.name, num(u.score) + " / " + num(u.max), weak ? "Revise" : "Good"]);
    });
    app.appendChild(table(["Unit", "Marks", "Status"], urows));

    var shareText = "I scored " + num(r.score) + "/" + num(r.max) + " in the " + cfg.exam + " practice test (" + cfg.name + ") on Wisrut. Try it free: " + cfg.url;
    var share = el("a", "btn", "Share on WhatsApp");
    share.href = "https://wa.me/?text=" + encodeURIComponent(shareText);
    share.target = "_blank";
    share.rel = "noopener";
    app.appendChild(share);
    app.appendChild(el("p", "small", "This opens your own WhatsApp with the message ready. Wisrut does not receive your score."));

    app.appendChild(el("h3", null, "Review your answers"));
    var filters = el("div", "t-filters");
    var list = el("div", "t-review");
    var current = "bad";
    function draw() {
      clear(list);
      var shown = 0;
      st.qs.forEach(function (q, idx) {
        var mRes = window.WisrutMarking.mark(q, a);
        var state = mRes.status === "right" ? "ok" : (mRes.status === "partly" ? "partly" : (mRes.status === "skipped" ? "none" : "wrong"));
        if (current === "bad" && (state === "ok" || state === "partly")) return;
        if (current === "ok" && state !== "ok") return;
        if (current === "partly" && state !== "partly") return;
        shown++;
        var item = el("div", "t-rev " + state);
        item.appendChild(el("p", "meta", "Question " + (idx + 1) + " \u00b7 " + (multi ? q.pn + " \u00b7 " : "") +
          q.u + " \u00b7 " + q.i + (q.v ? " \u00b7 " + q.v : "") + " \u00b7 " + typeLabel(q)));
        item.appendChild(el("p", "small", "Marks: " + num(mRes.score) + " of " + num(mRes.max)));
        item.appendChild(el("p", "t-text", q.q));
        item.appendChild(el("p", "small", "Your answer: " + readableAnswer(q, a)));
        item.appendChild(el("p", "small", "Correct answer: " + readableCorrect(q)));
        var res = "Marks: " + num(mRes.score) + " of " + num(mRes.max) + ".";
        item.appendChild(el("p", "small", res));
        if (q.e) item.appendChild(el("p", "t-exp", "Explanation: " + q.e));
        if (q.src) {
          var source = el("a", "small", "Official source: " + q.srcTitle + " (" + q.srcDate + ")");
          source.href = q.src;
          source.target = "_blank";
          source.rel = "noopener";
          item.appendChild(source);
        }
        list.appendChild(item);
      });
      if (!shown) list.appendChild(el("p", null, current === "ok" ? "No right answers to show." : "Nothing to review here. Well done."));
    }
    [["bad", "Wrong and not attempted"], ["partly", "Partly right"], ["all", "All questions"], ["ok", "Right answers"]].forEach(function (f) {
      var b = el("button", "btn ghost", f[1]);
      b.type = "button";
      b.setAttribute("aria-pressed", f[0] === current ? "true" : "false");
      b.addEventListener("click", function () {
        current = f[0];
        Array.prototype.forEach.call(filters.children, function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        draw();
      });
      filters.appendChild(b);
    });
    app.appendChild(filters);
    app.appendChild(list);
    draw();

    var again = el("button", "btn", "Start a new test");
    again.type = "button";
    again.addEventListener("click", function () { drop(KEY); drop(QKEY); st = null; showStart(); window.scrollTo(0, 0); });
    app.appendChild(again);
    app.appendChild(el("p", "small", "Starting a new test removes this result from this page. Your score stays in the recent results list on the Tests page."));
    var feedback = el("a", "btn ghost", "Send feedback on WhatsApp");
    feedback.href = "https://wa.me/918384849799?text=Feedback%20on%20Wisrut%3A%20";
    feedback.target = "_blank";
    feedback.rel = "noopener";
    app.appendChild(feedback);
    window.scrollTo(0, 0);
  }

  // ---------------------------------------------------------------- boot
  function boot() {
    var saved = load(KEY);
    var qs = load(QKEY);
    if (saved && qs && qs.length) {
      st = saved;
      st.qs = qs;
      var now = Date.now();
      if (st.status === "done") { showResult(); return; }
      if (st.status === "running") {
        // The page was closed or reloaded while running: count time only up to the last moment we saw it.
        var seen = st.lastSeen || st.runSince;
        st.activeMs += Math.max(0, seen - st.runSince);
        st.runSince = 0;
        st.status = "paused";
        persist();
      }
      if (now - st.startedAt >= capMs()) { finish("window"); return; }
      if (st.activeMs >= st.limitMs) { finish("time"); return; }
      showResume();
      return;
    }
    if (saved || qs) { drop(KEY); drop(QKEY); }
    showStart();
  }
  boot();
}());
