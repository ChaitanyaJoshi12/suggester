/* Suggester UI: screens, cards, sound. Picking rules live in picker.js (above, once built). */
(function () {
  "use strict";
  if (typeof document === "undefined") return;

  var $ = function (sel) { return document.querySelector(sel); };
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DATA = null;
  var state = { city: null, mood: null, intent: null, who: "any", day: "any", seed: newSeed(), shown: [] };
  var steps = ["city", "mood", "intent", "results"];
  var MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  var DAYS = "Sun Mon Tue Wed Thu Fri Sat".split(" ");

  function newSeed() {
    var a = new Uint32Array(1);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return a[0] || 1;
  }

  /* ---------- sound: off by default (see sound.js) ---------- */
  var play = Sound.play;
  function initSound() {
    var btn = $("#sound-toggle");
    btn.hidden = false;
    btn.addEventListener("click", function () { btn.setAttribute("aria-pressed", String(Sound.toggle())); });
  }

  /* ---------- loading data ---------- */
  // Data loads quietly behind the welcome screen. Its loading/error messages
  // only appear once the visitor has moved past the intro.
  var scene = "welcome", loadState = "loading";

  function syncApp() {
    if (scene !== "app") return;
    $("#loading").hidden = loadState !== "loading";
    $("#error").hidden = loadState !== "error";
    $("#app").hidden = loadState !== "ready";
    if (loadState === "error") $("#retry").focus();
    if (loadState !== "ready") return;
    if (state.intent) { showStep("results"); render(false); } else { showStep(state.city ? "mood" : "city"); }
  }

  function setScene(name, barColour) {
    scene = name;
    document.body.setAttribute("data-scene", name);
    document.querySelector('meta[name="theme-color"]').content = barColour;
    $("#welcome").hidden = true;
    window.scrollTo(0, 0);
  }
  var desk = Desk(play, leaveDesk);

  function toDesk() { setScene("desk", "#dcd6cd"); desk.start(); }

  function toApp() {
    setScene("app", "#fff6ee");
    $("#skip-intro").hidden = true;
    syncApp();
  }
  function leaveDesk() { $("#desk").hidden = true; toApp(); }
  function skipIntro() { desk.stop(); toApp(); }

  function initWelcome() {
    var day = new Date(Date.now() + 5.5 * 3600 * 1000).getUTCDay();   // day of the week in India
    var weekend = day === 5 || day === 6 || day === 0;
    $("#welcome-sub").textContent = weekend ? "It's the weekend. Let's not waste it." : "Planning ahead? Respect.";
    $("#lets-go").addEventListener("click", function () { play("blip"); toDesk(); });
    $("#skip-intro").addEventListener("click", skipIntro);
  }

  function load() {
    loadState = "loading";
    syncApp();
    fetch("data/site-data.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (data) {
        DATA = data;
        loadState = "ready";
        syncApp();
      })
      .catch(function () {
        loadState = "error";
        syncApp();
      });
  }

  /* ---------- steps ---------- */
  function showStep(name) {
    steps.forEach(function (s) { $("#step-" + s).hidden = s !== name; });
    window.scrollTo(0, 0);
    if (name === "results") {
      document.querySelectorAll(".refine input:checked").forEach(centre);
      $("#results-title").focus();
      return;
    }
    var form = $("#step-" + name);
    var target = form.querySelector("input:checked") || form.querySelector("input");
    target.focus();
  }

  function setMood(id) {
    state.mood = id;
    document.documentElement.style.setProperty("--accent", DATA.moods[id].accent);
    $("#mood-" + id).checked = true;        // keep the mood screen and
    $("#remood-" + id).checked = true;      // the results switcher in step
  }

  function setIntent(id) {
    state.intent = id;
    $("#intent-" + id).checked = true;
    $("#reintent-" + id).checked = true;
  }
  /* slide a chosen chip to the middle of its swipeable row */
  function centre(input) {
    var chip = input.nextElementSibling, row = chip.parentNode;
    row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: reduceMotion ? "auto" : "smooth" });
  }

  function nextFrom(step) {
    var form = $("#step-" + step);
    var chosen = form.querySelector("input:checked");
    if (!chosen) { form.querySelector("input").focus(); return; }
    state[step] = chosen.value;
    if (step === "mood") setMood(state.mood);
    if (step === "intent") {
      setIntent(state.intent);
      state.seed = newSeed(); state.shown = [];
      showStep("results");
      render(false);
      play("win");
    } else {
      showStep(steps[steps.indexOf(step) + 1]);
    }
  }

  function wireSteps() {
    ["city", "mood", "intent"].forEach(function (step) {
      var form = $("#step-" + step);
      form.addEventListener("submit", function (e) { e.preventDefault(); nextFrom(step); });
      // A real tap/click on a tile picks it and moves on. Keyboard users
      // move with arrow keys and press Enter (or the Next button).
      form.querySelectorAll(".tile").forEach(function (tile) {
        tile.addEventListener("click", function (e) {
          if (e.detail === 0) return;          // keyboard-triggered, don't auto-advance
          play("blip");
          if (!reduceMotion) {
            tile.classList.remove("pop"); void tile.offsetWidth; tile.classList.add("pop");
          }
          setTimeout(function () { nextFrom(step); }, reduceMotion ? 0 : 220);
        });
      });
    });
    document.querySelectorAll("[data-back]").forEach(function (b) {
      b.addEventListener("click", function () { showStep(b.getAttribute("data-back")); });
    });
    ["who", "day"].forEach(function (name) {
      document.querySelectorAll('input[name="' + name + '"]').forEach(function (r) {
        r.addEventListener("change", function () { state[name] = r.value; state.shown = []; render(false); });
      });
    });
    document.querySelectorAll('input[name="remood"]').forEach(function (r) {
      r.addEventListener("change", function () {
        setMood(r.value); state.shown = []; render(false); play("blip");
        centre(r);
      });
    });
    document.querySelectorAll('input[name="reintent"]').forEach(function (r) {
      r.addEventListener("change", function () {
        setIntent(r.value); state.shown = []; render(false); play("blip"); centre(r);
      });
    });
    $("#reshuffle").addEventListener("click", function () { state.seed = newSeed(); render(true); play("blip"); });
    $("#restart").addEventListener("click", function () {
      document.querySelectorAll("#app form").forEach(function (f) { f.reset(); });
      state.city = state.mood = state.intent = null;
      document.documentElement.style.removeProperty("--accent");
      showStep("city");
    });
    $("#retry").addEventListener("click", load);
  }

  /* ---------- results ---------- */
  function fmtDate(ms) { var d = new Date(ms + 5.5 * 3600 * 1000); return DAYS[d.getUTCDay()] + " " + d.getUTCDate() + " " + MONTHS[d.getUTCMonth()]; }
  function mapsUrl(q) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function link(href, text, cls) {
    var a = el("a", cls, text);
    a.href = href; a.target = "_blank"; a.rel = "noopener";
    var arrow = el("span", null, " ↗"); arrow.setAttribute("aria-hidden", "true"); a.appendChild(arrow);
    var hint = el("span", "sr-only", " (opens in a new tab)"); a.appendChild(hint);
    return a;
  }

  function render(isReshuffle) {
    var now = Date.now();
    var city = DATA.cities[state.city], mood = DATA.moods[state.mood];
    var prefs = { city: state.city, mood: state.mood, intent: state.intent, who: state.who, day: state.day,
                  seed: state.seed, exclude: isReshuffle ? state.shown : [] };
    var result = Picker.pick(DATA.cards, prefs, DATA.settings, now);
    var byId = {};
    DATA.cards.forEach(function (c) { byId[c.id] = c; });

    var w = Picker.dayWindow(now, state.day);
    var whenLabel = state.day === "any" ? fmtDate(w[0]) + " – " + fmtDate(w[1]) : fmtDate(w[0]);
    $("#results-context").textContent = city.name + " · " + mood.emoji + " " + mood.name + " · " +
      DATA.intents[state.intent] + " · " + whenLabel;

    var list = $("#cards");
    list.textContent = "";
    result.picks.forEach(function (p, i) { list.appendChild(card(byId[p.id], p.label, city, i)); });
    state.shown = result.picks.map(function (p) { return p.id; });

    var n = result.picks.length, matches = result.picks.filter(function (p) { return p.label === "match"; }).length;
    var msg;
    if (result.status === "ok") msg = "Found " + n + " ideas for you.";
    else if (result.status === "thin") msg = "Only " + matches + " " + (matches === 1 ? "match" : "matches") +
      " so far, so we've added a few extras (labelled).";
    else if (n) msg = "Nothing verified matches that in " + city.name + " yet. Here are the closest vibes we've got.";
    else msg = "Nothing verified for " + city.name + " this weekend yet. Here are a few easy ideas instead.";
    $("#results-status").textContent = (isReshuffle ? "New picks. " : "") + msg;
    $("#results-evergreen").hidden = n > 0;
    $("#reshuffle").hidden = n === 0;
  }

  function card(c, label, city, i) {
    var li = el("li", "card");
    li.style.setProperty("--i", i);
    var pills = el("div", "pills");
    pills.appendChild(el("span", "pill", c.type_label));
    if (label === "anytime" && c.category !== "anytime") pills.appendChild(el("span", "pill flag", "Anytime idea"));
    if (label === "closest") pills.appendChild(el("span", "pill flag", "Closest vibe"));
    li.appendChild(pills);

    var head = el("div", "card-head");
    if (c.poster) {
      var img = el("img"); img.src = c.poster; img.alt = ""; img.loading = "lazy"; img.width = 64; img.height = 96;
      head.appendChild(img);
    }
    head.appendChild(el("h2", null, c.title));
    li.appendChild(head);

    var facts = el("dl", "facts");
    var where = c.category === "movie" ? "Cinemas in " + city.name : c.where_text;
    [["When", c.when_text], ["Where", where], ["Price", c.price_text || "Check price on site"]].forEach(function (f) {
      facts.appendChild(el("dt", null, f[0])); facts.appendChild(el("dd", null, f[1]));
    });
    li.appendChild(facts);
    li.appendChild(el("p", "reason", c.reason));

    var links = el("div", "card-links");
    var href = c.category === "movie" ? city.showtimes_url : c.link_url;
    var text = c.category === "movie" ? city.showtimes_label : c.link_label;
    links.appendChild(link(href, text, "btn small primary"));
    var mq = c.category === "movie" ? "cinemas in " + city.name : c.maps_query;
    if (mq && href.indexOf("https://www.google.com/maps") !== 0) links.appendChild(link(mapsUrl(mq), "Open in Maps", "btn small"));
    li.appendChild(links);
    li.appendChild(el("p", "trust", c.trust_text));
    return li;
  }

  /* ---------- start ---------- */
  initSound();
  initWelcome();
  wireSteps();
  load();
})();
