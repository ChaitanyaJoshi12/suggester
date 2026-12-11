/* Suggester UI: screens, cards, sound. Picking rules live in picker.js (above, once built). */
(function () {
  "use strict";
  if (typeof document === "undefined") return;

  var $ = function (sel) { return document.querySelector(sel); };
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DATA = null;
  var state = { city: null, mood: null, intent: null, who: "any", day: "any", seed: newSeed(), shown: [] };
  var steps = ["vibe", "results"];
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
    if (loadState === "error") {
      if (navigator.onLine === false) {
        $("#error-title").textContent = "You're offline.";
        $("#error-text").textContent = "Honestly? Not a bad start to a weekend. Try again once you're back, or go with one of these:";
      }
      $("#retry").focus();
    }
    if (loadState !== "ready") return;
    showStep("vibe");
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
    document.body.setAttribute("data-step", "vibe");
    syncApp();
  }
  function leaveDesk() { $("#desk").hidden = true; toApp(); }
  function skipIntro() {
    desk.stop();
    $("#vibe-opener").textContent = "Straight to it.";      // no laptop was harmed
    toApp();
  }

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

  /* ---------- scenes 3 and 4 ---------- */
  function showStep(name) {
    steps.forEach(function (s) { $("#step-" + s).hidden = s !== name; });
    document.body.setAttribute("data-step", name);
    document.querySelector('meta[name="theme-color"]').content = name === "vibe" ? "#ffd3bf" : DATA.moods[state.mood].accent;
    window.scrollTo(0, 0);
    if (name === "results") {
      document.querySelectorAll(".refine input:checked").forEach(centre);
      $("#results-title").focus();
      return;
    }
    checkReady();
    $("#vibe-title").focus({ preventScroll: true });
  }

  function chosen(name) { var r = $('input[name="' + name + '"]:checked'); return r ? r.value : null; }

  /* The button wakes up once there's a city and a mood. Until then it says what's missing. */
  function checkReady() {
    var city = chosen("city"), mood = chosen("mood");
    var missing = city ? (mood ? "" : "Now pick a mood") : (mood ? "Now pick a city" : "Pick a city and a mood first");
    $("#find").setAttribute("aria-disabled", String(!!missing));
    $("#find-hint").textContent = missing;
    $("#find-hint").hidden = !missing;
    return !missing;
  }

  function findWeekend(e) {
    e.preventDefault();
    if (!checkReady()) {
      var group = chosen("city") ? "mood" : "city";
      $("#pick-" + group).scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
      $('input[name="' + group + '"]').focus({ preventScroll: true });
      return;
    }
    state.city = chosen("city");
    setMood(chosen("mood"));
    setIntent(chosen("intent") || "surprise");
    state.seed = newSeed(); state.shown = [];
    showStep("results");
    render(false);
    play("win");
    sparkle();
  }

  function setMood(id) {
    state.mood = id;
    document.body.setAttribute("data-mood", id);      // the whole results page takes its colours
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

  function wireSteps() {
    var form = $("#step-vibe");
    form.addEventListener("submit", findWeekend);
    form.addEventListener("change", function () { checkReady(); play("blip"); buzz(10); });
    $("#specific").addEventListener("toggle", function () {
      if (this.open) this.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
    });
    ["who", "day"].forEach(function (name) {
      document.querySelectorAll('input[name="' + name + '"]').forEach(function (r) {
        r.addEventListener("change", function () { state[name] = r.value; state.shown = []; render(false); });
      });
    });
    document.querySelectorAll('input[name="remood"]').forEach(function (r) {
      r.addEventListener("change", function () {
        setMood(r.value); state.shown = []; render(false); play("blip");
        document.querySelector('meta[name="theme-color"]').content = DATA.moods[r.value].accent;
        centre(r);
      });
    });
    document.querySelectorAll('input[name="reintent"]').forEach(function (r) {
      r.addEventListener("change", function () {
        setIntent(r.value); state.shown = []; render(false); play("blip"); centre(r);
      });
    });
    $("#tune").addEventListener("toggle", function () { if (this.open) this.querySelectorAll("input:checked").forEach(centre); });
    $("#reshuffle").addEventListener("click", function () {
      state.seed = newSeed(); render(true); play("blip"); buzz(10);
      var top = $("#results-status").getBoundingClientRect().top;
      if (top < 0) window.scrollBy({ top: top - 16, behavior: reduceMotion ? "auto" : "smooth" });
    });
    $("#change-mood").addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      $("#remood-" + state.mood).focus({ preventScroll: true });
    });
    $("#change-city").addEventListener("click", function () {       // keeps the mood and plan already picked
      $("#vibe-opener").textContent = "Round two.";
      showStep("vibe");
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
    var title = $("#results-title");
    title.textContent = "Your ";
    title.appendChild(el("span", null, mood.weekend));       // the mood never splits over two lines
    title.appendChild(document.createTextNode(" weekend"));
    $("#results-context").textContent = mood.emoji + " " + city.name + " · " + whenLabel;
    $("#tune-now").textContent = [DATA.intents[state.intent], labelOf("who"), labelOf("day")].join(" · ");

    var list = $("#cards");
    list.textContent = "";
    result.picks.forEach(function (p, i) { list.appendChild(card(byId[p.id], p.label, city, i)); });
    state.shown = result.picks.map(function (p) { return p.id; });

    var n = result.picks.length, matches = result.picks.filter(function (p) { return p.label === "match"; }).length;
    var msg;
    if (result.status === "ok") msg = n + " ideas. Pick one and go.";
    else if (result.status === "thin") msg = "Only " + matches + " proper " + (matches === 1 ? "match" : "matches") +
      " this time. The rest are extras, and we've labelled them.";
    else if (n) msg = "Nothing in " + city.name + " fits that exactly, so here's the next best thing.";
    else msg = city.name + " has gone quiet on us. These never sell out, though:";
    $("#results-status").textContent = (isReshuffle ? "Shuffled! " : "") + msg +
      (/\u00a0$/.test($("#results-status").textContent) ? "" : "\u00a0");   // an invisible change, so screen readers speak it every time
    $("#results-evergreen").hidden = n > 0;
    $("#reshuffle").hidden = n === 0;
  }
  function labelOf(name) { return $('input[name="' + name + '"]:checked + label').textContent; }

  /* A small pop of confetti, only the first time ideas appear. Decoration: nothing waits for it. */
  var sparkled = false;
  function sparkle() {
    var box = $("#sparkles"), r = $("#results-title").getBoundingClientRect();
    if (sparkled || reduceMotion || !box.animate) return;
    sparkled = true;
    for (var i = 0; i < 18; i++) {
      var bit = el("i", "spark spark-" + i % 4), angle = Math.PI * 2 * (i + Math.random()) / 18, far = 70 + Math.random() * 110;
      bit.style.left = r.left + Math.min(r.width, 420) / 2 + "px";
      bit.style.top = r.top + r.height / 2 + "px";
      box.appendChild(bit);
      var x = Math.cos(angle) * far * 1.3, y = Math.sin(angle) * far;
      bit.animate([
        { transform: "translate(0, 0) scale(.3)", opacity: 1, easing: "cubic-bezier(.2, .8, .4, 1)" },
        { transform: "translate(" + x + "px, " + y + "px) rotate(200deg) scale(1)", opacity: 1, offset: 0.6 },
        { transform: "translate(" + x * 1.1 + "px, " + (y + 50) + "px) rotate(320deg) scale(.5)", opacity: 0 }
      ], { duration: 600, fill: "forwards" });
    }
    setTimeout(function () { box.textContent = ""; }, 700);
  }

  function card(c, label, city, i) {
    var li = el("li", "card");
    li.style.setProperty("--i", i);
    var cap = el("div", "card-cap"), words = el("div", "card-words"), body = el("div", "card-body");
    var pills = el("div", "pills");
    pills.appendChild(el("span", label === "anytime" && c.category === "anytime" ? "pill flag" : "pill", c.type_label));
    if (label === "anytime" && c.category !== "anytime") pills.appendChild(el("span", "pill flag", "Anytime idea"));
    if (label === "closest") pills.appendChild(el("span", "pill flag", "Closest vibe"));
    words.appendChild(pills);
    words.appendChild(el("h2", null, c.title));
    cap.appendChild(words);
    if (c.poster) {
      var img = el("img"); img.src = c.poster; img.alt = ""; img.loading = "lazy"; img.width = 80; img.height = 120;
      cap.appendChild(img);
    } else {
      var pic = el("span", "card-emoji", DATA.category_emoji[c.category]); pic.setAttribute("aria-hidden", "true");
      cap.appendChild(pic);
    }
    li.appendChild(cap);

    var facts = el("dl", "facts");
    var where = c.category === "movie" ? "Cinemas in " + city.name : c.where_text;
    [["When", c.when_text], ["Where", where], ["Price", c.price_text || "Check price on site"]].forEach(function (f) {
      facts.appendChild(el("dt", null, f[0])); facts.appendChild(el("dd", null, f[1]));
    });
    body.appendChild(facts);
    body.appendChild(el("p", "reason", c.reason));

    var links = el("div", "card-links");
    var href = c.category === "movie" ? city.showtimes_url : c.link_url;
    var text = c.category === "movie" ? city.showtimes_label : c.link_label;
    links.appendChild(link(href, text, "btn small primary"));
    var mq = c.category === "movie" ? "cinemas in " + city.name : c.maps_query;
    if (mq && href.indexOf("https://www.google.com/maps") !== 0) links.appendChild(link(mapsUrl(mq), "Open in Maps", "btn small"));
    body.appendChild(links);
    body.appendChild(el("p", "trust", c.trust_text));
    li.appendChild(body);
    return li;
  }

  /* ---------- start ---------- */
  initSound();
  initWelcome();
  wireSteps();
  load();
})();
