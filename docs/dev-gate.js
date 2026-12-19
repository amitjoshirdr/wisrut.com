/* Developer password dialog. Loaded only when someone opens the Developers link.
   The Worker address is filled in by build.py. */
(function () {
  var BASE = "https://margo-api.amitjoshirdr.workers.dev/api/";
  var KEY = "wisrutdevpassword";
  var CODE_KEY = "wisrutdevcode";
  var overlay = null, codeInput, codeLabel, whoLine, input, msg, btn, current = {};

  // store(code, password) keeps both for this browser tab; store(null) forgets them.
  function store(code, password) {
    try {
      if (code === null) { sessionStorage.removeItem(KEY); sessionStorage.removeItem(CODE_KEY); }
      else { sessionStorage.setItem(CODE_KEY, code); sessionStorage.setItem(KEY, password); }
    } catch (e) {}
  }
  function saved() {
    try {
      var c = sessionStorage.getItem(CODE_KEY) || "", p = sessionStorage.getItem(KEY) || "";
      return c && p ? { code: c, password: p } : null;
    } catch (e) { return null; }
  }

  function verify(code, password) {
    var ctl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    return fetch(BASE + "dev-login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code, password: password }), signal: ctl ? ctl.signal : undefined
    }).then(function (res) {
      clearTimeout(timer);
      return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, ok: res.ok, data: data }; });
    }, function (err) { clearTimeout(timer); throw err; });
  }

  function say(text, bad) { msg.textContent = text; msg.className = bad ? "dev-bad" : "meta"; }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function build() {
    overlay = el("div", "dev-gate");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "dev-gate-title");
    overlay.hidden = true;
    var card = el("div", "dev-gate-card");
    var h = el("h2", "", "Developer password"); h.id = "dev-gate-title";
    card.appendChild(h);
    whoLine = el("p", "dev-who-line");
    card.appendChild(whoLine);
    var hint = el("p", "meta dev-gate-hint", "Enter your developer code and password.");
    card.appendChild(hint);
    var form = document.createElement("form");
    codeLabel = el("label", "", "Developer code"); codeLabel.setAttribute("for", "dev-code");
    codeInput = el("input"); codeInput.type = "text"; codeInput.id = "dev-code"; codeInput.autocomplete = "username";
    codeInput.setAttribute("autocapitalize", "characters"); codeInput.setAttribute("autocorrect", "off");
    codeInput.spellcheck = false; codeInput.maxLength = 20; codeInput.placeholder = "DEV0000000000";
    var label = el("label", "", "Password"); label.setAttribute("for", "dev-password");
    input = el("input"); input.type = "password"; input.id = "dev-password"; input.autocomplete = "current-password";
    msg = el("p", "meta"); msg.setAttribute("role", "status");
    btn = el("button", "btn", "Unlock"); btn.type = "submit";
    var cancel = el("a", "dev-cancel", "Cancel"); cancel.href = "#";
    form.appendChild(codeLabel); form.appendChild(codeInput); form.appendChild(label); form.appendChild(input); form.appendChild(msg); form.appendChild(btn); form.appendChild(cancel);
    card.appendChild(form); overlay.appendChild(card); document.body.appendChild(overlay);

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var typedCode = (current.code || codeInput.value).trim().toUpperCase(), typed = input.value;
      if (!typedCode) { say("Enter your developer code.", true); codeInput.focus(); return; }
      if (!typed) { say("Enter the password.", true); input.focus(); return; }
      btn.disabled = true; say("Checking...", false);
      verify(typedCode, typed).then(function (x) {
        btn.disabled = false;
        if (x.ok) {
          store(typedCode, typed); close();
          var who = { code: typedCode, password: typed, owner: !!(x.data && x.data.owner) };
          if (current.onSuccess) current.onSuccess(who); else window.location.href = "/developers/";
          return;
        }
        if (x.status === 401) { store(null); say("The code or the password is wrong.", true); input.value = ""; input.focus(); return; }
        say((x.data && x.data.error) || "Something went wrong (" + x.status + ").", true);
      }).catch(function () {
        btn.disabled = false;
        say("Could not reach the server. Check your connection and try again.", true);
      });
    });
    cancel.addEventListener("click", function (ev) { ev.preventDefault(); cancelled(); });
    overlay.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { cancelled(); return; }
      if (ev.key !== "Tab") return;
      var items = [input, btn, cancel];
      if (!codeInput.hidden) items.unshift(codeInput);
      if (btn.disabled) items = items.filter(function (x) { return x !== btn; });
      var idx = items.indexOf(document.activeElement);
      if (ev.shiftKey && idx <= 0) { ev.preventDefault(); items[items.length - 1].focus(); }
      else if (!ev.shiftKey && idx === items.length - 1) { ev.preventDefault(); items[0].focus(); }
    });
  }

  function close() {
    if (overlay) overlay.hidden = true;
    document.body.classList.remove("dev-open");
  }
  function cancelled() { close(); if (current.onCancel) current.onCancel(); }

  function open(opts) {
    current = opts || {};
    if (!overlay) build();
    input.value = ""; btn.disabled = false;
    var fixed = !!current.code;
    codeInput.value = fixed ? current.code : "";
    codeInput.hidden = fixed; codeLabel.hidden = fixed;
    whoLine.hidden = !fixed;
    whoLine.textContent = fixed ? "Developer " + current.code : "";
    var sub = overlay.querySelector(".dev-gate-hint");
    if (sub) sub.hidden = fixed;
    say(current.message || "", !!current.message);
    document.body.classList.add("dev-open");
    overlay.hidden = false;
    try { (fixed ? input : codeInput).focus(); } catch (e) {}
  }

  window.wisrutGate = { open: open, close: close, verify: verify, store: store, saved: saved };
})();
