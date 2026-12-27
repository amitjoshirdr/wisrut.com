/* Developers page script. The Worker address is filled in by build.py. */
(function () {
  var PW = "";
  var lastText = "";
  var gate = window.wisrutGate;
  var $ = function (id) { return document.getElementById(id); };

  function post(path, obj, timeoutMs) {
    var ctl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, timeoutMs || 30000);
    return fetch("__WORKER__/api/" + path, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(obj), signal: ctl ? ctl.signal : undefined
    }).then(function (res) {
      clearTimeout(timer);
      return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, ok: res.ok, data: data }; });
    }, function (err) { clearTimeout(timer); throw err; });
  }

  var CODE = "", OWNER = false;
  var SAVE = "wisrutdevbuild";
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  /* ---------- the list of developers, then the password ---------- */
  var DEVELOPERS = [
    { n: 1, code: "DEV2403140001" },
    { n: 2, code: "DEV2409270002" },
    { n: 3, code: "DEV2502060003" },
    { n: 4, code: "DEV2508220004" },
    { n: 5, code: "DEV2512190005" }
  ];
  function showApp(who) {
    PW = who.password; CODE = who.code; OWNER = !!who.owner;
    SAVE = "wisrutdevbuild-" + CODE;
    $("dev-pick").hidden = true;
    $("dev-app").hidden = false;
    $("dev-who").textContent = "Signed in as " + CODE + (OWNER ? " (owner)." : ".");
    bpLoadFor();
    showHome();
  }
  function openFor(code, message) {
    PW = ""; $("dev-app").hidden = true; $("dev-pick").hidden = false;
    gate.open({ code: code, onSuccess: showApp, onCancel: function () {}, message: message || "" });
  }
  function ask(message) { openFor(CODE, message); }
  function showPicker() {
    $("dev-app").hidden = true; $("dev-pick").hidden = false;
    var box = $("dev-pick-list");
    clear(box);
    DEVELOPERS.forEach(function (d) {
      var b = el("button", "dev-tile tc-grey");
      b.type = "button";
      b.appendChild(el("span", "dev-tile-title", "Developer " + d.n));
      b.appendChild(el("span", "dev-tile-text dev-code", d.code));
      b.addEventListener("click", function () { CODE = d.code; openFor(d.code, ""); });
      box.appendChild(b);
    });
  }

  if (!gate) {
    $("dev-msg").textContent = "The password dialog did not load. Reload the page.";
  } else {
    var sv = gate.saved();
    if (sv) {
      gate.verify(sv.code, sv.password).then(function (x) {
        if (x.ok) showApp({ code: sv.code, password: sv.password, owner: !!(x.data && x.data.owner) });
        else { gate.store(null); showPicker(); }
      }).catch(function () { showPicker(); $("dev-pick-msg").textContent = "Could not reach the server. Pick your developer to try again."; });
    } else {
      showPicker();
    }
  }
  $("dev-signout").addEventListener("click", function () { gate.store(null); PW = ""; CODE = ""; window.location.href = "/developers/"; });

  /* ---------- tiles ---------- */
  var TOOLS = [
    { id: "note", title: "Draft a note", text: "A study guide from your syllabus.", color: "green" },
    { id: "search", title: "Free search", text: "A web answer with sources.", color: "blue" },
    { id: "free", title: "Build anything", text: "A page, code or a handout.", color: "amber" },
    { id: "parts", title: "Build in parts", text: "A big page, one part at a time.", color: "violet" },
    { id: "essay", title: "Edit Essay Paper", text: "Fix the 250-mark UPSC Essay paper.", color: "rose", owner: true },
    { id: "stats", title: "Web Analytics", text: "Traffic, engagement and reliability.", color: "rose", owner: true }
  ];
  var COLORS = { green: "Green", blue: "Blue", amber: "Amber", rose: "Rose", violet: "Violet", grey: "Grey" };

  function myTools() { return TOOLS.filter(function (t) { return !t.owner || OWNER; }); }
  function prefKey() { return "wisrutdevtiles-" + CODE; }
  function loadPrefs() {
    try {
      var o = JSON.parse(localStorage.getItem(prefKey()) || "null");
      if (o && typeof o === "object") return { hidden: Array.isArray(o.hidden) ? o.hidden : [], colors: o.colors && typeof o.colors === "object" ? o.colors : {}, order: Array.isArray(o.order) ? o.order : [] };
    } catch (e) {}
    return { hidden: [], colors: {}, order: [] };
  }
  function savePrefs(p) { try { localStorage.setItem(prefKey(), JSON.stringify(p)); } catch (e) {} }
  function orderedTools(p) {
    var mine = myTools(), out = [];
    p.order.forEach(function (id) {
      var t = mine.filter(function (x) { return x.id === id; })[0];
      if (t && out.indexOf(t) < 0) out.push(t);
    });
    mine.forEach(function (t) { if (out.indexOf(t) < 0) out.push(t); });
    return out;
  }
  function colorOf(p, t) { var c = p.colors[t.id]; return COLORS[c] ? c : t.color; }

  function renderTiles() {
    var p = loadPrefs(), box = $("dev-tiles"), shown = 0;
    clear(box);
    orderedTools(p).forEach(function (t) {
      if (p.hidden.indexOf(t.id) >= 0) return;
      var b = el("button", "dev-tile tc-" + colorOf(p, t));
      b.type = "button";
      b.appendChild(el("span", "dev-tile-title", t.title));
      b.appendChild(el("span", "dev-tile-text", t.text));
      b.addEventListener("click", function () { showTool(t.id); });
      box.appendChild(b); shown++;
    });
    if (!shown) box.appendChild(el("p", "meta", "All your tiles are hidden. Press Customise tiles to show them."));
  }

  function renderCustom() {
    var p = loadPrefs(), list = $("dev-custom-list"), tools = orderedTools(p);
    clear(list);
    tools.forEach(function (t, i) {
      var row = el("div", "dev-crow");
      var lab = el("label", "dev-cshow");
      var cb = el("input"); cb.type = "checkbox"; cb.checked = p.hidden.indexOf(t.id) < 0;
      cb.addEventListener("change", function () {
        var q = loadPrefs(), at = q.hidden.indexOf(t.id);
        if (cb.checked && at >= 0) q.hidden.splice(at, 1);
        if (!cb.checked && at < 0) q.hidden.push(t.id);
        savePrefs(q); renderTiles();
      });
      lab.appendChild(cb); lab.appendChild(el("span", "", " " + t.title));
      row.appendChild(lab);
      var sel = el("select"); sel.setAttribute("aria-label", "Colour for " + t.title);
      Object.keys(COLORS).forEach(function (k) {
        var o = el("option", "", COLORS[k]); o.value = k; if (k === colorOf(p, t)) o.selected = true; sel.appendChild(o);
      });
      sel.addEventListener("change", function () { var q = loadPrefs(); q.colors[t.id] = sel.value; savePrefs(q); renderTiles(); renderCustom(); });
      row.appendChild(sel);
      row.appendChild(el("span", "dev-swatch tc-" + colorOf(p, t)));
      function move(d) {
        var q = loadPrefs(), ids = orderedTools(q).map(function (x) { return x.id; }), j = i + d;
        if (j < 0 || j >= ids.length) return;
        var tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp;
        q.order = ids; savePrefs(q); renderTiles(); renderCustom();
      }
      var up = el("button", "btn", "Earlier"); up.type = "button"; up.disabled = i === 0; up.addEventListener("click", function () { move(-1); });
      var dn = el("button", "btn", "Later"); dn.type = "button"; dn.disabled = i === tools.length - 1; dn.addEventListener("click", function () { move(1); });
      row.appendChild(up); row.appendChild(dn);
      list.appendChild(row);
    });
  }

  $("dev-customise").addEventListener("click", function () {
    var open = $("dev-custom").hidden;
    $("dev-custom").hidden = !open;
    if (open) renderCustom();
  });
  $("dev-custom-done").addEventListener("click", function () { $("dev-custom").hidden = true; });
  $("dev-custom-reset").addEventListener("click", function () { try { localStorage.removeItem(prefKey()); } catch (e) {} renderTiles(); renderCustom(); });

  function say(t, bad) { var m = $("dev-msg"); m.textContent = t; m.className = bad ? "dev-bad" : "meta"; }

  var names = ["note", "search", "free", "parts", "essay", "stats"];
  function showHome() {
    $("dev-tool").hidden = true; $("dev-home").hidden = false;
    $("dev-app").classList.remove("parts-mode");
    say("", false); renderTiles();
    if (!$("dev-custom").hidden) renderCustom();
  }
  function showTool(name) {
    $("dev-home").hidden = true; $("dev-tool").hidden = false;
    $("dev-app").classList.toggle("parts-mode", name === "parts" || name === "stats");
    for (var i = 0; i < names.length; i++) $("dev-panel-" + names[i]).hidden = names[i] !== name;
    say("", false);
    if (name === "stats") loadStats();
    if (name === "essay") essayLoad();
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  $("dev-back").addEventListener("click", showHome);

  function val(id) { return ($(id).value || "").trim(); }

  function buildNotePrompt() {
    var parts = [];
    function add(label, id) { var v = val(id); if (v) parts.push(label + ": " + v); }
    add("University", "n-univ"); add("Course", "n-course"); add("Semester", "n-sem");
    add("Subject", "n-subject"); add("Unit or topic", "n-unit"); add("Language", "n-lang");
    add("Exam pattern", "n-pattern");
    var syl = val("n-syllabus");
    if (!syl) return "";
    parts.push("SYLLABUS TEXT:\n" + syl);
    var pyq = val("n-pyq"); if (pyq) parts.push("PREVIOUS-YEAR QUESTIONS:\n" + pyq);
    var res = val("n-resources"); if (res) parts.push("BOOKS AND OTHER MATERIAL:\n" + res);
    var extra = val("n-extra"); if (extra) parts.push("EXTRA INSTRUCTIONS:\n" + extra);
    return parts.join("\n");
  }

  function looksLikeHtml(t) { return /^\s*(<!doctype|<html|<body|<div|<section|<article|<h1)/i.test(t); }

  function setBusy(b) {
    var btns = document.querySelectorAll(".dev-run");
    for (var i = 0; i < btns.length; i++) btns[i].disabled = b;
  }

  function showResult(text, sources, grounded) {
    lastText = text;
    $("dev-out").hidden = false;
    $("dev-text").value = text;
    $("dev-preview").hidden = true;
    var box = $("dev-sources");
    while (box.firstChild) box.removeChild(box.firstChild);
    if (sources && sources.length) {
      var h = document.createElement("p"); h.className = "meta";
      h.textContent = grounded ? "Sources used:" : "Sources:";
      box.appendChild(h);
      var ul = document.createElement("ul");
      sources.forEach(function (s) {
        if (!s || !/^https?:/i.test(s.uri || "")) return;
        var li = document.createElement("li"), a = document.createElement("a");
        a.href = s.uri; a.rel = "noopener noreferrer"; a.target = "_blank";
        a.textContent = s.title || s.uri; li.appendChild(a); ul.appendChild(li);
      });
      box.appendChild(ul);
    }
    $("dev-status").textContent = text.length + " characters." + (looksLikeHtml(text) ? " This looks like a web page: use Preview to see it." : "");
    $("dev-app").className = "has-result";
    if (window.innerWidth < 1000) $("dev-out").scrollIntoView();
  }

  function run(mode, prompt, maxTokens) {
    if (!prompt) { say(mode === "note" ? "Paste the syllabus text first. The guide must follow your syllabus." : "Write your request first.", true); return; }
    say("Working. A long guide can take a minute or two.", false);
    setBusy(true);
    post("dev", { code: CODE, password: PW, mode: mode, prompt: prompt, max_tokens: maxTokens }, 170000).then(function (x) {
      setBusy(false);
      if (x.status === 401) { say("", false); gate.store(null); ask("The code or password was not accepted. Sign in again."); return; }
      if (!x.ok) { say((x.data && x.data.error) ? x.data.error + (x.data.details ? " (" + String(x.data.details).slice(0, 160) + ")" : "") : "Something went wrong (" + x.status + ").", true); return; }
      say("Done.", false);
      showResult(String(x.data.response || ""), x.data.sources || [], !!x.data.grounded);
    }).catch(function () {
      setBusy(false);
      say("Could not reach the server, or it took too long. Try again, or ask for a smaller piece (one unit at a time).", true);
    });
  }

  /* ---------- Build in parts ---------- */
  var bp = { done: 0, lastStart: -1, lastText: "" };
  function bpSave() {
    try { localStorage.setItem(SAVE, JSON.stringify({ idea: $("p-idea").value, code: $("p-code").value, done: bp.done, lastStart: bp.lastStart, lastText: bp.lastText })); } catch (e) {}
  }
  function bpLoad() {
    try {
      var o = JSON.parse(localStorage.getItem(SAVE) || "null");
      if (!o && OWNER) {   // work saved before developer codes existed: move it to this developer's key
        o = JSON.parse(localStorage.getItem("wisrutdevbuild") || "null");
        if (o) { localStorage.setItem(SAVE, JSON.stringify(o)); localStorage.removeItem("wisrutdevbuild"); }
      }
      if (!o) return;
      $("p-idea").value = o.idea || ""; $("p-code").value = o.code || "";
      bp.done = o.done || 0; bp.lastStart = typeof o.lastStart === "number" ? o.lastStart : -1; bp.lastText = o.lastText || "";
    } catch (e) {}
  }
  function planLines() {
    var out = [], re = /^\s*PART\s+(\d+)\s*[:.\-]\s*(.+)$/gim, m, seen = {};
    while ((m = re.exec($("p-idea").value)) !== null) {
      var n = parseInt(m[1], 10);
      if (!seen[n]) { seen[n] = true; out.push({ n: n, title: m[2].trim() }); }
    }
    out.sort(function (a, b) { return a.n - b.n; });
    return out;
  }
  function bpProgress() {
    var plan = planLines();
    var t = plan.length ? "Plan: " + plan.length + " part" + (plan.length === 1 ? "" : "s") + ". Built so far: " + bp.done + "." : "No plan yet. Press Make a plan, or just press Build next part for a single request.";
    if (plan.length && bp.done >= plan.length) t += " All parts are built. Check the preview.";
    $("p-progress").textContent = t;
    $("p-next").textContent = plan.length && bp.done < plan.length ? "Build part " + (bp.done + 1) + " of " + plan.length : (plan.length ? "Add another part" : "Build next part");
  }
  function bpSay(t, bad) { var m = $("p-status"); m.textContent = t; m.className = bad ? "dev-bad" : "meta"; }

  function checkBalance(code) {
    var tags = ["div", "section", "details", "table", "ul", "ol", "svg", "summary", "script", "style"], bad = [];
    tags.forEach(function (t) {
      var open = (code.match(new RegExp("<" + t + "(\\s|>)", "gi")) || []).length;
      var close = (code.match(new RegExp("</" + t + ">", "gi")) || []).length;
      if (open !== close) bad.push("<" + t + "> opened " + open + ", closed " + close);
    });
    return bad;
  }

  function codeSummary(code) {
    if (!code.trim()) return "(nothing yet)";
    var out = [];
    var st = code.match(/<style[^>]*>[\s\S]*?<\/style>/i);
    if (st) out.push("STYLES SO FAR:\n" + st[0].slice(0, 7000));
    var ids = [], re = /\sid="([^"]+)"/g, m;
    while ((m = re.exec(code)) !== null) ids.push(m[1]);
    if (ids.length) out.push("IDS ALREADY USED: " + ids.join(", "));
    var heads = [], re2 = /<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/gi;
    while ((m = re2.exec(code)) !== null) heads.push("h" + m[1] + ": " + m[2].replace(/<[^>]+>/g, "").trim().slice(0, 80));
    if (heads.length) out.push("HEADINGS SO FAR:\n" + heads.join("\n"));
    out.push("LAST PART OF THE CODE (for continuity):\n" + code.slice(-2500));
    return out.join("\n\n");
  }

  function bpBusy(b) { setBusy(b); }

  function callWorker(mode, prompt, maxTokens, onOk) {
    bpBusy(true);
    post("dev", { code: CODE, password: PW, mode: mode, prompt: prompt, max_tokens: maxTokens }, 170000).then(function (x) {
      bpBusy(false);
      if (x.status === 401) { gate.store(null); ask("The code or password was not accepted. Sign in again."); return; }
      if (!x.ok) { bpSay((x.data && x.data.error) ? x.data.error + (x.data.details ? " (" + String(x.data.details).slice(0, 160) + ")" : "") : "Something went wrong (" + x.status + ").", true); return; }
      onOk(String(x.data.response || ""));
    }).catch(function () {
      bpBusy(false);
      bpSay("Could not reach the server, or it took too long. Your work is saved. Try the same step again.", true);
    });
  }

  function stripPlan(t) {
    var i = t.search(/^\s*PLAN \(you can edit[^\n]*$/m);
    if (i >= 0) t = t.slice(0, i);
    var k = t.search(/^\s*(TOTAL:|PART\s+\d+\s*[:.\-])/im);
    if (k >= 0) t = t.slice(0, k);
    return t.replace(/\s+$/, "");
  }

  $("p-plan").addEventListener("click", function () {
    var idea = val("p-idea");
    if (!idea) { bpSay("Write the idea first.", true); return; }
    bpSay("Making a plan...", false);
    var base = stripPlan(idea);
    callWorker("plan", "IDEA AND CONTEXT:\n" + base, 1200, function (text) {
      $("p-idea").value = base + "\n\nPLAN (you can edit these lines)\n" + text.trim() + "\n";
      bp.done = 0; bp.lastStart = -1; bp.lastText = "";
      bpSave(); bpProgress();
      bpSay("Plan ready. Check it, change it if you like, then press Build part 1.", false);
    });
  });

  $("p-next").addEventListener("click", function () {
    var idea = val("p-idea"), plan = planLines(), code = $("p-code").value;
    if (!idea) { bpSay("Write the idea first.", true); return; }
    var n = plan.length ? Math.min(bp.done, plan.length - 1) : bp.done;
    var title = plan.length && plan[n] ? plan[n].title : "Continue the file";
    var total = plan.length || 1;
    var position = !code.trim() ? (total === 1 ? "only" : "first") : (plan.length && bp.done >= plan.length - 1 && bp.done < plan.length ? "last" : "middle");
    if (!plan.length && code.trim()) position = "middle";
    if (plan.length && bp.done >= plan.length) position = "middle";
    var prompt = "IDEA AND CONTEXT (with the PLAN):\n" + idea +
      "\n\n---\nWRITE NOW: part " + (bp.done + 1) + " of " + total + ": " + title +
      "\nPOSITION: " + position +
      "\n\nCODE SO FAR (summary):\n" + codeSummary(code);
    bpSay("Building part " + (bp.done + 1) + "... a part can take up to a minute.", false);
    callWorker("part", prompt, 6000, function (text) {
      var cur = $("p-code").value;
      bp.lastStart = cur.length; bp.lastText = (cur && !/\n$/.test(cur) ? "\n" : "") + text.replace(/^\s+|\s+$/g, "") + "\n";
      $("p-code").value = cur + bp.lastText;
      bp.done += 1;
      bpSave(); bpProgress();
      var bad = checkBalance($("p-code").value);
      bpSay(bad.length && position === "last" ? "Part added, but check these tags: " + bad.join("; ") + ". Use Redo last part if it looks wrong." :
            bad.length ? "Part added. Open tags so far: " + bad.join("; ") + " (normal until the last part)." : "Part added. Use Preview to see the file so far.", false);
    });
  });

  $("p-redo").addEventListener("click", function () {
    var code = $("p-code").value;
    if (bp.lastStart < 0 || code.slice(bp.lastStart) !== bp.lastText) { bpSay("I can only remove the last part if you have not edited the code since. Remove it by hand.", true); return; }
    $("p-code").value = code.slice(0, bp.lastStart);
    bp.done = Math.max(0, bp.done - 1); bp.lastStart = -1; bp.lastText = "";
    bpSave(); bpProgress(); bpSay("Last part removed. Press the build button to try it again.", false);
  });

  function bpDoc() {
    var c = $("p-code").value;
    if (!/<\/html>/i.test(c)) c += "\n</body></html>";
    return c;
  }
  $("p-preview").addEventListener("click", function () {
    var f = $("p-frame"); f.hidden = false; f.srcdoc = bpDoc(); f.scrollIntoView({ block: "nearest" });
  });
  $("p-copy").addEventListener("click", function () {
    var t = $("p-code"); t.focus(); t.select(); var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    bpSay(ok ? "Copied." : "Select the text and copy it by hand.", !ok);
  });
  $("p-download").addEventListener("click", function () {
    var blob = new Blob([bpDoc()], { type: "text/html;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "wisrut-page.html";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  });
  $("p-clear").addEventListener("click", function () {
    if (!window.confirm("Clear the idea, the plan and the code? This cannot be undone.")) return;
    $("p-idea").value = ""; $("p-code").value = ""; bp.done = 0; bp.lastStart = -1; bp.lastText = "";
    try { localStorage.removeItem(SAVE); } catch (e) {}
    $("p-frame").hidden = true; bpProgress(); bpSay("Cleared.", false);
  });
  var saveTimer = null;
  function later() { clearTimeout(saveTimer); saveTimer = setTimeout(function () { bpSave(); bpProgress(); }, 600); }
  $("p-idea").addEventListener("input", later);
  $("p-code").addEventListener("input", later);
  function bpLoadFor() {
    $("p-idea").value = ""; $("p-code").value = ""; bp.done = 0; bp.lastStart = -1; bp.lastText = "";
    bpLoad(); bpProgress();
  }

  /* ---------- Web Analytics (owner only) ---------- */
  var stDays = 7;
  function num(n) { try { return Number(n || 0).toLocaleString("en-IN"); } catch (e) { return String(n || 0); } }
  function setRange(days) {
    stDays = days;
    $("st-7").setAttribute("aria-pressed", days === 7 ? "true" : "false");
    $("st-30").setAttribute("aria-pressed", days === 30 ? "true" : "false");
    loadStats();
  }
  $("st-7").addEventListener("click", function () { setRange(7); });
  $("st-30").addEventListener("click", function () { setRange(30); });
  $("st-refresh").addEventListener("click", function () { loadStats(); });

  function statList(title, rows) {
    var box = el("div", "st-list");
    box.appendChild(el("h3", "", title));
    if (!rows || !rows.length) { box.appendChild(el("p", "meta", "No data yet.")); return box; }
    var ol = el("ol");
    rows.forEach(function (r) {
      var li = el("li");
      li.appendChild(el("span", "st-name", r.name));
      li.appendChild(el("span", "st-count", num(r.count)));
      ol.appendChild(li);
    });
    box.appendChild(ol);
    return box;
  }

  function renderStats(d) {
    var body = $("st-body"); clear(body);
    var cards = el("div", "st-cards");
    function card(label, value, note) {
      var c = el("div", "st-card");
      c.appendChild(el("div", "st-big", value));
      c.appendChild(el("div", "st-label", label));
      if (note) c.appendChild(el("div", "meta", note));
      cards.appendChild(c);
    }
    card("Visits", d.totals ? num(d.totals.visits) : "-", "People arriving on the site");
    card("Page views", d.totals ? num(d.totals.pageViews) : "-", "Pages opened");
    var visits = Number(d.totals && d.totals.visits);
    var pageViews = Number(d.totals && d.totals.pageViews);
    var viewsPerVisit = d.totals && visits > 0 && isFinite(pageViews) ? (pageViews / visits).toFixed(2) : "-";
    card("Page views per visit", viewsPerVisit, "Page views divided by visits");
    var requests = Number(d.worker && d.worker.requests);
    var errors = Number(d.worker && d.worker.errors);
    card("Margo/Search requests", d.worker ? num(d.worker.requests) : "-", d.worker ? num(d.worker.errors) + " errors" : "No request data");
    var errorRate = d.worker && requests > 0 && isFinite(errors) ? (errors / requests * 100).toFixed(1) + "%" : "-";
    card("Margo/Search error rate", errorRate, "Errors divided by requests");
    body.appendChild(cards);

    var errKeys = Object.keys(d.errors || {});
    if (d.totals && !d.totals.pageViews && !errKeys.length) {
      body.appendChild(el("p", "meta", "No page views have been counted in this period. Open wisrut.com once and check again in a few minutes."));
    }

    if (d.byDay && d.byDay.length) {
      var max = 1;
      d.byDay.forEach(function (r) { if (r.pageViews > max) max = r.pageViews; });
      var days = el("div", "st-days");
      days.appendChild(el("h3", "", "By day"));
      d.byDay.forEach(function (r) {
        var row = el("div", "st-day");
        var label = r.date || "";
        try { label = new Date(r.date + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }); } catch (e) {}
        row.appendChild(el("span", "st-date", label));
        var bar = el("span", "st-bar"), fill = el("i");
        fill.style.width = Math.max(2, Math.round(r.pageViews / max * 100)) + "%";
        bar.appendChild(fill); row.appendChild(bar);
        row.appendChild(el("span", "st-count", num(r.pageViews) + " views, " + num(r.visits) + " visits"));
        days.appendChild(row);
      });
      body.appendChild(days);
    }

    var lists = el("div", "st-lists");
    lists.appendChild(statList("Top pages", d.pages));
    lists.appendChild(statList("Countries", d.countries));
    lists.appendChild(statList("Devices", d.devices));
    lists.appendChild(statList("Where visitors came from", d.referrers));
    body.appendChild(lists);

    if (errKeys.length) {
      var bad = el("div", "dev-panel");
      bad.appendChild(el("h3", "", "Analytics data issues"));
      bad.appendChild(el("p", "meta", "These parts could not be read. Copy this text if you need help fixing it."));
      var ul = el("ul");
      errKeys.forEach(function (k) { ul.appendChild(el("li", "", k + ": " + d.errors[k])); });
      bad.appendChild(ul); body.appendChild(bad);
    }
  }

  function loadStats() {
    var st = $("st-status");
    st.className = "meta"; st.textContent = "Loading...";
    clear($("st-body")); setBusy(true);
    post("dev-stats", { code: CODE, password: PW, days: stDays }, 45000).then(function (x) {
      setBusy(false);
      if (x.status === 401) { st.textContent = ""; gate.store(null); ask("The code or password was not accepted. Sign in again."); return; }
      if (!x.ok) { st.className = "dev-bad"; st.textContent = (x.data && x.data.error) || "Something went wrong (" + x.status + ")."; return; }
      st.textContent = "Last " + x.data.days + " days. Updated " + new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) + ".";
      renderStats(x.data);
    }).catch(function () {
      setBusy(false); st.className = "dev-bad"; st.textContent = "Could not reach the server. Try again.";
    });
  }

  var essayTopics = {};

  function essayVal(id) { return ($(id).value || "").trim(); }
  function essayNum(id) { var n = Number(essayVal(id)); return isFinite(n) ? n : 0; }
  function essayStatus(msg, bad) {
    var s = $("essay-status");
    if (!s) return;
    s.textContent = msg || "";
    s.className = bad ? "dev-bad" : "meta";
  }
  function essayIds(text) {
    return text.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function essaySaveFile(name, text) {
    var blob = new Blob([text], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function essayEnsureScript() {
    if (window.WisrutEssay) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "/essay-paper.js";
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error("Could not load /essay-paper.js.")); };
      document.head.appendChild(s);
    });
  }
  function essayLoad() {
    essayStatus("Loading /essay-paper.json and /developers/essay-questions.json...");
    Promise.all([
      fetch("/essay-paper.json", { cache: "no-cache" }),
      fetch("/developers/essay-questions.json", { cache: "no-cache" })
    ]).then(function (res) {
      if (!res[0].ok) throw new Error("Could not load /essay-paper.json (" + res[0].status + ").");
      if (!res[1].ok) throw new Error("Could not load /developers/essay-questions.json (" + res[1].status + ").");
      return Promise.all([res[0].json(), res[1].json()]);
    }).then(function (pair) {
      var cfg = pair[0], data = pair[1];
      essayTopics = {};
      (data.questions || []).forEach(function (q) { essayTopics[q.id] = q; });
      $("essay-title").value = cfg.title || "";
      $("essay-max").value = cfg.maxMarks == null ? "" : cfg.maxMarks;
      $("essay-minutes").value = cfg.durationMinutes == null ? "" : cfg.durationMinutes;
      $("essay-essays").value = cfg.essays == null ? "" : cfg.essays;
      $("essay-per").value = cfg.marksPerEssay == null ? "" : cfg.marksPerEssay;
      var a = (cfg.sections || []).filter(function (s) { return s.id === "A"; })[0];
      var b = (cfg.sections || []).filter(function (s) { return s.id === "B"; })[0];
      $("essay-a-title").value = a ? a.title : "SECTION A";
      $("essay-b-title").value = b ? b.title : "SECTION B";
      $("essay-a-topics").value = a ? (a.topics || []).join("\n") : "";
      $("essay-b-topics").value = b ? (b.topics || []).join("\n") : "";
      essayStatus("Loaded. Check the topic IDs, then preview or download the updated paper.");
    }).catch(function (err) {
      essayStatus(String((err && err.message) || err), true);
    });
  }
  function essayBuildConfig() {
    var cfg = {
      code: "ESSAY",
      title: essayVal("essay-title"),
      maxMarks: essayNum("essay-max"),
      durationMinutes: essayNum("essay-minutes"),
      essays: essayNum("essay-essays"),
      marksPerEssay: essayNum("essay-per"),
      published: true,
      sections: [
        { id: "A", title: essayVal("essay-a-title") || "SECTION A", instruction: "Choose ONE topic from SECTION A.", topics: essayIds($("essay-a-topics").value) },
        { id: "B", title: essayVal("essay-b-title") || "SECTION B", instruction: "Choose ONE topic from SECTION B.", topics: essayIds($("essay-b-topics").value) }
      ]
    };
    var problems = [];
    if (cfg.maxMarks !== 250) problems.push("maxMarks must be 250");
    if (cfg.durationMinutes !== 180) problems.push("durationMinutes must be 180");
    if (cfg.essays !== 2) problems.push("essays must be 2");
    if (cfg.marksPerEssay !== 125) problems.push("marksPerEssay must be 125");
    if (!cfg.sections[0].topics.length) problems.push("Section A needs at least one topic");
    if (!cfg.sections[1].topics.length) problems.push("Section B needs at least one topic");
    var seen = {};
    cfg.sections.forEach(function (s) {
      s.topics.forEach(function (id) {
        if (seen[id]) problems.push("topic " + id + " appears twice");
        seen[id] = true;
        if (!essayTopics[id]) problems.push("unknown topic ID " + id);
      });
    });
    if (problems.length) { essayStatus("Cannot build: " + problems.join("; "), true); return null; }
    return cfg;
  }
  function essayPreview() {
    var cfg = essayBuildConfig();
    if (!cfg) return;
    essayEnsureScript().then(function () {
      var wrap = $("essay-preview-wrap");
      if (wrap) wrap.hidden = false;
      var frame = $("essay-preview");
      frame.hidden = false;
      frame.srcdoc = window.WisrutEssay.documentFor({ config: cfg, topics: essayTopics });
      essayStatus("Preview opened. Check the paper, then download the JSON if it is right.");
    }).catch(function (err) {
      essayStatus(String((err && err.message) || err), true);
    });
  }
  function essayDownload() {
    var cfg = essayBuildConfig();
    if (!cfg) return;
    essaySaveFile("essay-paper.json", JSON.stringify(cfg, null, 2) + "\n");
    essayStatus("Downloaded essay-paper.json. Replace the source file, run `python build.py`, then commit and push the rebuilt docs/ folder.");
  }
  function essayCopyPublish() {
    var cfg = essayBuildConfig();
    if (!cfg) return;
    var text = "1. Replace content/exams/upsc-mains/essay-paper.json with the downloaded JSON.\n" +
      "2. Run: python build.py\n" +
      "3. Check /exam-notes/upsc-mains/essay/ and the admin JSON files.\n" +
      "4. Commit and push the source file and the rebuilt docs/ folder.\n" +
      "Do not add a button that generates a new paper. The published topics stay fixed.";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        essayStatus("Publish steps copied.");
      }, function () {
        essayStatus(text, false);
      });
    } else {
      essayStatus(text, false);
    }
  }
  $("essay-load").addEventListener("click", essayLoad);
  $("essay-preview-btn").addEventListener("click", essayPreview);
  $("essay-download").addEventListener("click", essayDownload);
  $("essay-publish").addEventListener("click", essayCopyPublish);

  $("dev-run-note").addEventListener("click", function () { run("note", buildNotePrompt(), 8000); });
  $("dev-run-search").addEventListener("click", function () { run("search", val("s-query"), 3000); });
  $("dev-run-free").addEventListener("click", function () {
    var kind = $("f-kind").value, req = val("f-request");
    run("free", req ? "Output type: " + kind + "\n" + req : "", 8000);
  });

  $("dev-copy").addEventListener("click", function () {
    var t = $("dev-text"); t.focus(); t.select();
    var done = false;
    try { done = document.execCommand("copy"); } catch (e) {}
    if (navigator.clipboard && !done) { navigator.clipboard.writeText(lastText).then(function () { say("Copied.", false); }); return; }
    say(done ? "Copied." : "Select the text and copy it by hand.", !done);
  });

  $("dev-download").addEventListener("click", function () {
    var isHtml = looksLikeHtml(lastText);
    var blob = new Blob([lastText], { type: isHtml ? "text/html;charset=utf-8" : "text/plain;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = isHtml ? "wisrut-note.html" : "wisrut-result.txt";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  });

  function docFor(text) {
    if (looksLikeHtml(text)) return text;
    var d = document.createElement("div"); d.textContent = text;
    return '<!doctype html><meta charset="utf-8"><body style="font:15px system-ui,sans-serif;white-space:pre-wrap;padding:12px">' + d.innerHTML + "</body>";
  }
  function preview() { var f = $("dev-preview"); f.hidden = false; f.srcdoc = docFor(lastText); return f; }
  $("dev-preview-btn").addEventListener("click", function () { preview().scrollIntoView({ block: "nearest" }); });
  $("dev-print").addEventListener("click", function () {
    var f = preview();
    f.onload = function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { say("Use Preview, then your browser's print option.", true); } };
  });
})();
