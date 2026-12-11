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
      var most = c.category === "movie" ? w.max_movies_in_mix : w.max_per_category;
      if (cap && (perCat[c.category] || 0) >= most) return false;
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
    if (cats.length > 1) {                // films go last in a mix
      var isFilm = {};
      list.forEach(function (c) { if (c.category === "movie") isFilm[c.id] = true; });
      picks = picks.filter(function (p) { return !isFilm[p.id]; }).concat(picks.filter(function (p) { return isFilm[p.id]; }));
    }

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

/* Sounds, made in code with the Web Audio API. No audio files.
   The idea: a friendly old computer. Soft phone-dialling beeps and key clicks while you
   tap, glassy chimes when it breaks, then a gentle power-down and a warm start-up chord.
   Every tune here is original. Off until the visitor turns it on. */
var Sound = (function () {
  "use strict";
  var ctx = null, on = false, out = null;

  /* volume shape: swell up over `rise` seconds, then fade away */
  function shape(c, to, t, peak, rise, length) {
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    g.connect(to);
    return g;
  }
  function tone(c, to, t, hz, length, peak, o) {
    o = o || {};
    var osc = c.createOscillator();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(hz, t);
    if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(o.slideTo, t + length);
    osc.connect(shape(c, to, t, peak, o.rise || 0.008, length));
    osc.start(t); osc.stop(t + length + 0.02);
  }
  function hush(c, to, t, from, end, length, peak) {          // soft filtered noise
    var buffer = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate), d = buffer.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var s = c.createBufferSource(), f = c.createBiquadFilter();
    s.buffer = buffer; f.type = "bandpass"; f.Q.value = 0.9;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(end, t + length);
    s.connect(f); f.connect(shape(c, to, t, peak, Math.min(0.004 + length * 0.2, 0.12), length));
    s.start(t);
  }
  function key(c, to, t) { hush(c, to, t, 2600, 1800, 0.035, 0.5); tone(c, to, t, 320, 0.05, 0.12); }      // keyboard click
  function dial(c, to, t, low, high) { tone(c, to, t, low, 0.13, 0.11, { rise: 0.015 }); tone(c, to, t, high, 0.13, 0.08, { rise: 0.015 }); }
  function bell(c, to, t, hz, length, peak) { tone(c, to, t, hz, length, peak); tone(c, to, t, hz * 2, length * 0.6, peak * 0.3); }
  function glass(c, to, t, count, spread) {
    for (var i = 0; i < count; i++) bell(c, to, t + Math.random() * spread, [1568, 1760, 2093, 2349, 2637, 3136][i % 6], 0.25 + Math.random() * 0.25, 0.045);
  }

  var sounds = {
    blip: function (c, to, t) { key(c, to, t); bell(c, to, t + 0.01, 784, 0.16, 0.16); },
    crack1: function (c, to, t) { key(c, to, t); glass(c, to, t, 3, 0.05); dial(c, to, t + 0.07, 697, 1209); },
    crack2: function (c, to, t) {
      key(c, to, t); key(c, to, t + 0.05); glass(c, to, t, 6, 0.16);
      dial(c, to, t + 0.08, 770, 1336); dial(c, to, t + 0.22, 697, 1477); dial(c, to, t + 0.36, 852, 1336);
    },
    crack3: function (c, to, t) {
      hush(c, to, t, 4200, 2400, 0.28, 0.4);
      glass(c, to, t, 16, 0.5);
      tone(c, to, t + 0.05, 880, 0.55, 0.14, { slideTo: 262, rise: 0.02 });               // powering down
      [262, 392, 587, 659, 988].forEach(function (hz, i) {                                // and the good part starts up
        tone(c, to, t + 0.55 + i * 0.07, hz, 1.5, 0.12, { rise: 0.06 });
        tone(c, to, t + 0.55 + i * 0.07, hz * 1.003, 1.5, 0.05, { rise: 0.06, type: "triangle" });
      });
    },
    whoosh: function (c, to, t) { hush(c, to, t, 500, 2200, 0.5, 0.35); },
    win: function (c, to, t) { [587, 784, 988, 1175].forEach(function (hz, i) { bell(c, to, t + i * 0.1, hz, 0.6, 0.14); }); }
  };

  /* Safari can leave sound "suspended" or "interrupted" (after switching tabs, a call, or
     another app playing). Wake it first; if it won't wake, start a fresh one. */
  function play(name) {
    if (!on || !ctx) return;
    if (ctx.state === "running") { start(name); return; }
    var asked = Date.now(), done = false;
    function ready() {
      if (done || !ctx || ctx.state !== "running") return;
      done = true;
      if (on && Date.now() - asked < 700) start(name);      // too late is worse than silent
    }
    var waking = ctx.resume();
    if (waking && waking.then) waking.then(ready, function () {});
    setTimeout(function () {
      ready();
      if (!done && ctx.state !== "running") { open(); ctx.resume(); }
    }, 350);
  }
  function start(name) { sounds[name](ctx, out, ctx.currentTime + 0.01); }
  function open() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (ctx && ctx.close) ctx.close();
    // iPhone: the visitor asked for sound, so play it even if the silent switch is on
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* older Safari */ }
    ctx = new Ctx();
    out = chain(ctx);
  }
  /* a low-pass filter keeps everything round and gentle; the compressor stops loud overlaps */
  function chain(c) {
    var soft = c.createBiquadFilter(), limit = c.createDynamicsCompressor(), volume = c.createGain();
    soft.type = "lowpass"; soft.frequency.value = 5200; volume.gain.value = 0.9;
    soft.connect(limit); limit.connect(volume); volume.connect(c.destination);
    return soft;
  }
  function toggle() {
    on = !on;
    if (on && !ctx) open();
    play("win");
    return on;
  }
  return { play: play, toggle: toggle, sounds: sounds, chain: chain };
})();

/* A tiny buzz under the thumb, on phones that can (Android; iPhones don't offer it to websites). */
function buzz(pattern) {
  "use strict";
  if (!navigator.vibrate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try { navigator.vibrate(pattern); } catch (e) { /* not important */ }
}

/* Scene 2: break the laptop in three taps. Looks live in desk.css; this only counts taps
   and moves the story along. Desk(play, onDone) returns { start, stop }. */
function Desk(play, onDone) {
  "use strict";
  var LINES = ["Tap to break it", "Ooh, that felt good.", "Again. You've earned it.", "YES. Look at that."];
  var HOLD = 550;                        // ms between the smash and moving on
  var $ = function (id) { return document.getElementById(id); };
  var desk = $("desk"), laptop = $("laptop"), line = $("desk-line"), status = $("desk-status"), glow = $("glow");
  var taps = 0, timer = null;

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
    play("crack" + taps);
    buzz([15, 25, [40, 30, 60]][taps - 1]);       // each tap feels bigger than the last
    if (taps === 3) timer = setTimeout(grow, HOLD);
  }

  /* Animate the glow, then carry on. The timer is the boss, not the animation,
     so a slow phone (or an old browser) can never get stuck here. */
  function animateGlow(frames, ms, next) {
    if (glow.animate) glow.animate(frames, { duration: ms, easing: "cubic-bezier(.6, 0, .3, 1)", fill: "forwards" });
    timer = setTimeout(next, ms);
  }
  function clearGlow() {
    clearTimeout(timer);
    glow.hidden = true;
    if (glow.getAnimations) glow.getAnimations().forEach(function (a) { a.cancel(); });
  }

  /* The glowing screen expands until it is the whole page. */
  function grow() {
    var r = $("screen").getBoundingClientRect();
    var from = "inset(" + [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left]
      .map(function (n) { return Math.max(0, Math.round(n)) + "px"; }).join(" ") + " round 8px)";
    var grown = calm() ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ clipPath: from }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }];
    glow.hidden = false;
    play("whoosh");
    animateGlow(grown, calm() ? 150 : 450, function () {
      onDone();
      animateGlow([{ opacity: 1 }, { opacity: 0 }], calm() ? 150 : 250, clearGlow);
    });
  }

  laptop.addEventListener("click", tap);
  laptop.addEventListener("keydown", function (e) { if (e.repeat) e.preventDefault(); });   // holding Enter is one tap

  return {
    start: function () { taps = 0; status.textContent = ""; show(); desk.hidden = false; laptop.focus(); },
    stop: function () { clearGlow(); desk.hidden = true; }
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
