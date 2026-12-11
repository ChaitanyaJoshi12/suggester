/* Suggester picking rules: a copy of suggester/picker.py for the browser.
   tests/test_picker.py runs this file and checks it agrees with Python.
   No DOM code here, so it can run outside a browser. */
var Picker = (function () {
  "use strict";
  var IST = 5.5 * 3600 * 1000, DAY = 86400 * 1000;

  function rngFromSeed(seed) {           // mulberry32
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a) >>> 0;
      t = (((t + Math.imul(t ^ (t >>> 7), 61 | t)) >>> 0) ^ t) >>> 0;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function istDateStr(ms) {
    var d = new Date(ms + IST);
    return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
  }
  function isoToMs(v) { return Date.parse(v); }
  function dateToMs(v) {
    var p = v.split("-");
    return Date.UTC(+p[0], +p[1] - 1, +p[2]) - IST;
  }

  function weekendWindow(now) {
    var dayNo = Math.floor((now + IST) / DAY);
    var midnight = dayNo * DAY - IST;
    var weekday = (dayNo + 3) % 7;     // Mon=0 (1970-01-01 was a Thursday)
    var toFri = weekday <= 4 ? 4 - weekday : -(weekday - 4);
    var fri = midnight + toFri * DAY;
    return [fri + 18 * 3600 * 1000, fri + 3 * DAY - 1000];
  }
  function dayWindow(now, day) {
    var w = weekendWindow(now);
    if (day === "any") return w;
    var sat = w[0] - 18 * 3600 * 1000 + DAY;
    var s = day === "sat" ? sat : sat + DAY;
    return [s, s + DAY - 1000];
  }

  function visibleNow(c, now, maxAge) {
    var today = istDateStr(now);
    if (c.expires_on && c.expires_on < today) return false;
    if (c.is_event) {
      if (isoToMs(c.end) < now) return false;
      if (dateToMs(c.verified_on) < dateToMs(today) - maxAge * DAY) return false;
    }
    return true;
  }
  function available(c, w, now) {
    if (c.start && c.end) {
      var s = isoToMs(c.start), e = isoToMs(c.end);
      return s <= w[1] && w[0] <= e && e >= now;
    }
    if (c.available_from) return dateToMs(c.available_from) <= w[1];
    return true;
  }

  function score(c, prefs, settings, rng) {
    var w = settings.scoring, s = 0;
    if (c.mood_tags.indexOf(prefs.mood) >= 0) s += w.mood_tag;
    if (prefs.who !== "any" && c.who_tags.indexOf(prefs.who) >= 0) s += w.who_tag;
    s += w.fit * (((settings.fit[prefs.mood]) || {})[c.category] || 0);
    if ((c.rating || 0) >= 7.5) s += w.good_rating;
    s += w.jitter * rng();
    if ((prefs.exclude || []).indexOf(c.id) >= 0) s -= 100;
    return s;
  }
  function ranked(cards, prefs, settings, rng) {
    var scored = cards.map(function (c) { return [score(c, prefs, settings, rng), c]; });
    scored.sort(function (a, b) {
      if (b[0] !== a[0]) return b[0] - a[0];
      return a[1].id < b[1].id ? -1 : a[1].id > b[1].id ? 1 : 0;
    });
    return scored.map(function (x) { return x[1]; });
  }

  function pick(cards, prefs, settings, now) {
    var w = settings.scoring;
    var rng = rngFromSeed(prefs.seed || 1);
    var cats = settings.intents[prefs.intent];
    var win = dayWindow(now, prefs.day);

    var pool = cards.filter(function (c) {
      return (c.city === prefs.city || c.city === "*") &&
        visibleNow(c, now, settings.event_max_age_days) && available(c, win, now);
    });
    var strict = pool.filter(function (c) {
      return cats.indexOf(c.category) >= 0 &&
        (prefs.who === "any" || c.who_tags.indexOf(prefs.who) >= 0);
    });

    var picks = [], usedIds = {}, usedVenues = {}, perCat = {};
    function add(c, label, cap, sameVenueOk) {
      if (usedIds[c.id]) return false;
      if (!sameVenueOk && c.venue && usedVenues[c.venue]) return false;
      if (cap && (perCat[c.category] || 0) >= w.max_per_category) return false;
      picks.push({ id: c.id, label: label });
      usedIds[c.id] = true;
      if (c.venue) usedVenues[c.venue] = true;
      perCat[c.category] = (perCat[c.category] || 0) + 1;
      return true;
    }

    var list = ranked(strict, prefs, settings, rng), i;
    for (i = 0; i < list.length && picks.length < w.max_results; i++) add(list[i], "match", cats.length > 1);
    for (i = 0; i < list.length && picks.length < w.min_results; i++) add(list[i], "match", cats.length > 1, true);
    var matches = picks.length;

    if (matches < w.min_results) {
      list = ranked(pool.filter(function (c) { return c.category === "anytime"; }), prefs, settings, rng);
      for (i = 0; i < list.length && picks.length < w.min_results; i++) add(list[i], "anytime", false);
    }
    if (picks.length < w.min_results) {
      list = ranked(pool.filter(function (c) { return c.category !== "anytime"; }), prefs, settings, rng);
      for (i = 0; i < list.length && picks.length < w.min_results; i++) add(list[i], "closest", true);
    }
    var status = matches >= w.min_results ? "ok" : (matches ? "thin" : "none");
    return { status: status, picks: picks };
  }

  return { pick: pick, rngFromSeed: rngFromSeed, weekendWindow: weekendWindow, dayWindow: dayWindow };
})();

/* Scene 2: break the laptop in three taps. Looks live in desk.css; this only counts taps
   and moves the story along. Desk(onTap, onDone) returns { start, stop }. */
function Desk(onTap, onDone) {
  "use strict";
  var LINES = ["Ugh. This again.", "Ooh, that felt good.", "Again. You've earned it.", "YES. Look at that."];
  var $ = function (id) { return document.getElementById(id); };
  var desk = $("desk"), laptop = $("laptop"), line = $("desk-line"), status = $("desk-status"), glow = $("glow");
  var taps = 0, timer = null, growing = null;

  function calm() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

  function show() {
    desk.setAttribute("data-taps", taps);
    desk.classList.toggle("is-broken", taps === 3);
    line.textContent = LINES[taps];
    line.classList.remove("swap");
  }

  function tap() {
    if (taps >= 3) return;
    taps += 1;
    show();
    void line.offsetWidth;               // restarts the little text bump
    line.classList.add("swap");
    status.textContent = LINES[taps] + " " + (taps < 3 ? taps + " of 3 taps." : "The laptop is in pieces.");
    onTap(taps);
    if (taps === 3) timer = setTimeout(grow, 1300);   // a moment to enjoy the mess
  }

  /* The glowing screen expands until it is the whole page. */
  function grow() {
    var r = $("screen").getBoundingClientRect();
    var from = "inset(" + [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left]
      .map(function (n) { return Math.max(0, Math.round(n)) + "px"; }).join(" ") + " round 8px)";
    glow.hidden = false;
    growing = calm()
      ? glow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 })
      : glow.animate([{ clipPath: from }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { duration: 550, easing: "cubic-bezier(.6, 0, .3, 1)" });
    growing.onfinish = function () {
      onDone();
      growing = glow.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm() ? 150 : 350 });
      growing.onfinish = function () { glow.hidden = true; };
    };
  }

  laptop.addEventListener("click", tap);
  laptop.addEventListener("keydown", function (e) { if (e.repeat) e.preventDefault(); });   // holding Enter is one tap

  return {
    start: function () { taps = 0; status.textContent = ""; show(); desk.hidden = false; laptop.focus(); },
    stop: function () { clearTimeout(timer); if (growing) growing.cancel(); glow.hidden = true; desk.hidden = true; }
  };
}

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

  /* ---------- sound: off by default, only after a tap ---------- */
  var sound = { on: false, clips: null };
  function initSound() {
    var btn = $("#sound-toggle");
    btn.hidden = false;
    btn.addEventListener("click", function () {
      sound.on = !sound.on;
      if (sound.on && !sound.clips) {
        sound.clips = { pop: new Audio("sounds/pop.wav"), tada: new Audio("sounds/tada.wav") };
        sound.clips.pop.volume = 0.5; sound.clips.tada.volume = 0.5;
      }
      btn.setAttribute("aria-pressed", String(sound.on));
      play("pop");
    });
  }
  function play(name) {
    if (!sound.on || !sound.clips) return;
    var clip = sound.clips[name];
    try { clip.currentTime = 0; var p = clip.play(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* ignore */ }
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
  var desk = Desk(function () { play("pop"); }, leaveDesk);

  function toDesk() { setScene("desk", "#d8d3ca"); desk.start(); }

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
    $("#lets-go").addEventListener("click", function () { play("pop"); toDesk(); });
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
    if (name === "results") { $("#results-title").focus(); return; }
    var form = $("#step-" + name);
    var target = form.querySelector("input:checked") || form.querySelector("input");
    target.focus();
  }

  function nextFrom(step) {
    var form = $("#step-" + step);
    var chosen = form.querySelector("input:checked");
    if (!chosen) { form.querySelector("input").focus(); return; }
    state[step] = chosen.value;
    if (step === "mood") {
      document.documentElement.style.setProperty("--accent", DATA.moods[state.mood].accent);
    }
    if (step === "intent") {
      state.seed = newSeed(); state.shown = [];
      showStep("results");
      render(false);
      play("tada");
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
          play("pop");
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
    $("#reshuffle").addEventListener("click", function () { state.seed = newSeed(); render(true); play("pop"); });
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
