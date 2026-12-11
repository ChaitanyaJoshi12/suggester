var CONFIG = {"moods": [{"id": "empty_head", "art": "fried", "back": "movie", "name": "Brain: fried", "line": "Zero effort, please.", "good_for": "A light film, a few easy laughs", "weekend": "brain-off", "best": "movie", "why": "Sit back, switch off, let the screen do the work.", "mix": ["movie", "stage", "outdoors"], "a": "#eaf1f4", "b": "#b9cfdb", "c": "#8ea9c3"}, {"id": "lowkey_lazy", "art": "cozy", "back": "home", "name": "Cozy mode", "line": "Blanket. Snacks. Bliss.", "good_for": "Slow cafés, a good film, staying warm", "weekend": "cozy", "best": "cafe", "why": "Warm cup, soft chair, nowhere to be.", "mix": ["cafe", "movie", "boardgame_cafe"], "a": "#f3e9f5", "b": "#cfbfe0", "c": "#a594c5"}, {"id": "touch_grass", "art": "grass", "back": "walk", "name": "Touch grass", "line": "Need air. And a tree.", "good_for": "Parks, long walks, open skies", "weekend": "fresh-air", "best": "outdoors", "why": "Trees, fresh air and zero notifications.", "mix": ["outdoors", "cafe", "music"], "a": "#f3f1d8", "b": "#bdd2ab", "c": "#83ab93"}, {"id": "squad", "art": "squad", "back": "games", "name": "Squad up", "line": "People over plans.", "good_for": "Board games, comedy nights", "weekend": "squad", "best": "boardgame_cafe", "why": "One table, big laughs, mild betrayal.", "mix": ["boardgame_cafe", "stage", "music"], "a": "#fdefd2", "b": "#f2cb93", "c": "#d99d68"}, {"id": "main_character", "art": "main", "back": "gig", "name": "Main character", "line": "The city's your film set.", "good_for": "Live gigs, big nights out", "weekend": "main-character", "best": "music", "why": "Lights, music, and you in the middle of it.", "mix": ["music", "stage", "outdoors"], "a": "#fbe3d0", "b": "#e8a58d", "c": "#b96f8b"}, {"id": "date_mode", "art": "date", "back": "dinner", "name": "Date mode", "line": "Just us two. No chaos.", "good_for": "A show, a cosy café, a long dinner", "weekend": "date", "best": "stage", "why": "Laugh together first. Dinner after.", "mix": ["stage", "cafe", "outdoors"], "a": "#f9dcd6", "b": "#cf8fa3", "c": "#70517b"}], "activities": [{"id": "movie", "art": "movie", "name": "Movie", "why": "Big screen, bigger popcorn."}, {"id": "stage", "art": "standup", "name": "Stand-up or a play", "why": "Good jokes, good stories, great seats."}, {"id": "music", "art": "gig", "name": "Live music", "why": "Loud, live and worth the late night."}, {"id": "boardgame_cafe", "art": "games", "name": "Board games", "why": "Dice, snacks and a little drama."}, {"id": "cafe", "art": "cafe", "name": "Cafés", "why": "Good coffee, a corner table, no clock."}, {"id": "outdoors", "art": "walk", "name": "Out and about", "why": "Fresh air, nice views, no big plan."}, {"id": "surprise", "art": "surprise", "name": "Surprise me", "why": ""}], "counter": "chaitanyawebsite", "endpoint": "https://script.google.com/macros/s/AKfycbyHJ5JgBHL8LvzW_AU1v_KgQf99NQ51q0TdCpirnZj7_1ALfZNe9VkG9MP9zofsvRue/exec"};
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
    return s + w.jitter * rng();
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
    var cats = settings.intents[prefs.intent], mixed = cats.length > 1, seen = prefs.exclude || [];
    var win = dayWindow(now, prefs.day);

    var pool = cards.filter(function (c) {
      return (c.city === prefs.city || c.city === "*") &&
        visibleNow(c, now, settings.event_max_age_days) && available(c, win, now);
    });
    var fits = pool.filter(function (c) { return prefs.who === "any" || c.who_tags.indexOf(prefs.who) >= 0; });
    function rank(list) { return ranked(list, prefs, settings, rng); }
    function isSeen(c) { return seen.indexOf(c.id) >= 0; }

    var picks = [], usedIds = {}, usedVenues = {}, perCat = {};
    function addAll(list, label, capped, sameVenueOk) {
      list.forEach(function (c) {
        if (picks.length >= w.results || usedIds[c.id]) return;
        if (!sameVenueOk && c.venue && usedVenues[c.venue]) return;
        var most = c.category === "movie" ? w.max_movies_in_mix : w.max_per_category;
        if (capped && (perCat[c.category] || 0) >= most) return;
        picks.push({ id: c.id, label: label });
        usedIds[c.id] = true;
        if (c.venue) usedVenues[c.venue] = true;
        perCat[c.category] = (perCat[c.category] || 0) + 1;
      });
    }

    var exact = rank(fits.filter(function (c) { return cats.indexOf(c.category) >= 0; })), related = [];
    settings.related[prefs.intent].forEach(function (cat) {
      if (cats.indexOf(cat) < 0) related = related.concat(rank(fits.filter(function (c) { return c.category === cat; })));
    });

    [false, true].forEach(function (repeats) {
      var mine = exact.filter(function (c) { return isSeen(c) === repeats; });
      addAll(mine, "match", mixed);
      addAll(mine, "match", mixed, true);      // a second show at one venue beats a filler
      addAll(related.filter(function (c) { return isSeen(c) === repeats; }), "related", false);
    });
    var rest = rank(pool);
    addAll(rest.filter(function (c) { return !isSeen(c); }), "closest", true);
    addAll(rest, "closest", true);

    if (mixed) {                               // films go last in a mix
      var isFilm = {};
      pool.forEach(function (c) { if (c.category === "movie") isFilm[c.id] = true; });
      picks = picks.filter(function (p) { return !isFilm[p.id]; }).concat(picks.filter(function (p) { return isFilm[p.id]; }));
    }
    var matches = picks.filter(function (p) { return p.label === "match"; }).length;
    return { status: !exact.length ? "none" : matches >= w.results ? "ok" : "thin", picks: picks };
  }

  return { pick: pick, rngFromSeed: rngFromSeed, weekendWindow: weekendWindow, dayWindow: dayWindow };
})();

/* Sounds, made in code with the Web Audio API. No audio files.
   Soft and low on purpose: thuds for the hammer, kalimba plucks for everything else.
   Every note is from one five-note (pentatonic) scale, so any two sound fine together.
   Off until the visitor turns it on; that choice is remembered on their own device. */
var Sound = (function () {
  "use strict";
  var LOUDEST = 0.15;                                   // overall volume: 1 would be full blast
  var ctx = null, out = null, on = false, touched = false;
  var D3 = 146.8, G3 = 196, A3 = 220, C4 = 261.6, D4 = 293.7, E4 = 329.6, G4 = 392, A4 = 440, C5 = 523.3, D5 = 587.3, E5 = 659.3;

  /* volume shape: swell up over `rise` seconds, then fade away, so nothing ever clicks */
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
    osc.connect(shape(c, to, t, peak, o.rise || 0.006, length));
    osc.start(t); osc.stop(t + length + 0.02);
  }
  function hush(c, to, t, from, end, length, peak, rise) {          // soft filtered noise
    var buffer = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate), d = buffer.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var s = c.createBufferSource(), f = c.createBiquadFilter();
    s.buffer = buffer; f.type = "lowpass"; f.Q.value = 0.4;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(end, t + length);
    s.connect(f); f.connect(shape(c, to, t, peak, rise || 0.004, length));
    s.start(t);
  }
  function thud(c, to, t, peak) {
    tone(c, to, t, 170, 0.2, peak, { slideTo: 62 });
    tone(c, to, t, 250, 0.07, peak * 0.5, { slideTo: 130, type: "triangle" });
    hush(c, to, t, 900, 220, 0.13, peak * 0.7);
  }
  function pluck(c, to, t, hz, peak) {                                // a wooden kalimba key
    tone(c, to, t, hz, 0.55, peak);
    tone(c, to, t, hz * 3, 0.07, peak * 0.1);
  }

  var sounds = {
    hit1: function (c, to, t) { thud(c, to, t, 0.75); hush(c, to, t + 0.03, 1500, 500, 0.09, 0.25); },
    hit2: function (c, to, t) { thud(c, to, t, 0.9); [0.03, 0.09, 0.15].forEach(function (d) { hush(c, to, t + d, 1600, 500, 0.08, 0.3); }); },
    hit3: function (c, to, t) { thud(c, to, t, 1); for (var i = 0; i < 7; i++) hush(c, to, t + 0.04 + i * 0.055, 1500 - i * 120, 350, 0.12, 0.4 - i * 0.045); },
    burst: function (c, to, t) { [D4, G4, A4, C5, D5].forEach(function (hz, i) { pluck(c, to, t + 0.18 + i * 0.085, hz, 0.45); }); [D3, A3].forEach(function (hz) { tone(c, to, t + 0.18, hz, 1.2, 0.22, { rise: 0.2 }); }); },
    whoosh: function (c, to, t) { hush(c, to, t, 350, 1300, 0.45, 0.35, 0.2); },
    deal: function (c, to, t) { [G3, A3, C4, D4, E4, G4].forEach(function (hz, i) { hush(c, to, t + 0.2 + i * 0.26, 1300, 500, 0.09, 0.3, 0.02); pluck(c, to, t + 0.75 + i * 0.26, hz, 0.28); }); },
    flip: function (c, to, t) { hush(c, to, t, 500, 1400, 0.22, 0.25, 0.1); pluck(c, to, t + 0.2, D4, 0.4); pluck(c, to, t + 0.3, A4, 0.32); },
    pick: function (c, to, t) { pluck(c, to, t, G4, 0.4); },
    shuffle: function (c, to, t) { [E4, D4, G4].forEach(function (hz, i) { hush(c, to, t + i * 0.08, 1300, 500, 0.08, 0.25, 0.02); pluck(c, to, t + 0.04 + i * 0.08, hz, 0.28); }); },
    yes: function (c, to, t) { [C4, E4, G4, C5].forEach(function (hz, i) { pluck(c, to, t + i * 0.09, hz, 0.42); }); },
    thanks: function (c, to, t) { [G4, C5, E5].forEach(function (hz, i) { pluck(c, to, t + i * 0.11, hz, 0.36); }); }
  };

  /* Browsers only allow sound after a tap or key press, so nothing is created before that.
     Safari can also leave sound "suspended" or "interrupted" (after switching tabs, a call, or
     another app playing). Wake it first; if it won't wake, start a fresh one. */
  function play(name) {
    if (!on || !touched) return;
    if (!ctx) open();
    if (!ctx) return;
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
  /* a low-pass filter keeps everything round and gentle */
  function chain(c) {
    var soft = c.createBiquadFilter(), volume = c.createGain();
    soft.type = "lowpass"; soft.frequency.value = 2600; volume.gain.value = LOUDEST;
    soft.connect(volume); volume.connect(c.destination);
    return soft;
  }

  function touch() { touched = true; }
  if (typeof document !== "undefined") ["pointerdown", "keydown", "click"].forEach(function (e) { document.addEventListener(e, touch, true); });

  /* the on/off button. Private browsing can refuse storage, hence the try/catch */
  function button(b) {
    function show() { b.setAttribute("aria-pressed", String(on)); }
    if (!(window.AudioContext || window.webkitAudioContext)) return;
    try { on = localStorage.getItem("suggester-sound") === "on"; } catch (e) { on = false; }
    show(); b.hidden = false;
    b.addEventListener("click", function () {
      on = !on; show();
      try { localStorage.setItem("suggester-sound", on ? "on" : "off"); } catch (e) { /* fine, just not remembered */ }
      play("yes");
    });
  }
  return { play: play, button: button, sounds: sounds, chain: chain };
})();

/* A tiny buzz under the thumb, on phones that can (Android; iPhones don't offer it to websites). */
function buzz(pattern) {
  "use strict";
  if (!navigator.vibrate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try { navigator.vibrate(pattern); } catch (e) { /* not important */ }
}

/* Pip: an original character. A suave bunny card dealer, drawn in code. */
var PIP = (function () {
  "use strict";
  var defs = '<svg class="defs" width="0" height="0" aria-hidden="true"><defs>' +
    '<linearGradient id="pFur" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#fae3cb"/><stop offset=".5" stop-color="#ebc8ab"/><stop offset="1" stop-color="#bd8876"/></linearGradient>' +
    '<linearGradient id="pEar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eeb2a3"/><stop offset="1" stop-color="#b96f78"/></linearGradient>' +
    '<linearGradient id="pSuit" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#465a78"/><stop offset=".5" stop-color="#2f3f5a"/><stop offset="1" stop-color="#1f2a3f"/></linearGradient>' +
    '<linearGradient id="pSleeve" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4c617f"/><stop offset="1" stop-color="#26344d"/></linearGradient>' +
    '<linearGradient id="pTrouser" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dccbad"/><stop offset="1" stop-color="#b59d79"/></linearGradient>' +
    '<linearGradient id="pVest" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8efdd"/><stop offset="1" stop-color="#dfcfb2"/></linearGradient>' +
    '<linearGradient id="pLens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a211f"/><stop offset=".6" stop-color="#4a3830"/><stop offset="1" stop-color="#8a6a54"/></linearGradient>' +
    '<linearGradient id="pDeck" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9b5c60"/><stop offset="1" stop-color="#733f4b"/></linearGradient>' +
    '<linearGradient id="pHat" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#c8ab87"/><stop offset=".5" stop-color="#a88763"/><stop offset="1" stop-color="#836446"/></linearGradient>' +
    '<pattern id="pCable" width="18" height="16" patternUnits="userSpaceOnUse" x="3"><path d="M4 0c0 6 8 5 8 10 0 3-2 4-4 6M12 0c0 3-2 4-4 5M4 16c0-3 1-4 3-6" stroke="#c2ad88" stroke-width="1.500" fill="none" stroke-linecap="round" opacity=".85"/><path d="M0 0v16" stroke="#c2ad88" stroke-width="1" opacity=".55"/></pattern>' +
    '<linearGradient id="pShirt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfaf4"/><stop offset="1" stop-color="#d8dfe6"/></linearGradient><linearGradient id="pGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8c49c"/><stop offset="1" stop-color="#a88b5e"/></linearGradient>' +
    '</defs></svg>';

  /* Head, shades and hat, 3/4 view. Used big on the page and small inside the scenes. */
  var head =
    '<g class="p-earL"><path d="M152 98C118 62 102 12 114-22c6-15 24-9 33 13 13 34 22 70 28 104z" fill="url(#pFur)"/><path d="M149 84C129 50 117 14 123-7c4-10 13-1 18 14 9 28 13 52 17 76z" fill="url(#pEar)"/><path d="M130 2c3 26 9 48 17 68M139 18c2 16 6 34 12 50" stroke="#fff0de" stroke-width="1.600" stroke-linecap="round" fill="none" opacity=".5"/></g>' +
    '<g class="p-earR"><path d="M182 92c1-42 10-80 31-100 19-17 44-4 55 21 9 22 10 40 2 45-10 6-19-11-29-26-9-11-17-1-21 14-4 17-6 32-8 48z" fill="url(#pFur)"/><path d="M229 1c17-1 31 19 36 40 1 9-4 7-8 1-11-18-19-27-31-25-8-1-5-14 3-16z" fill="url(#pEar)"/><path d="M234 9c12 3 20 12 25 24M205 30c-7 14-11 32-13 50" stroke="#fff0de" stroke-width="1.600" stroke-linecap="round" fill="none" opacity=".6"/></g>' +
    '<path d="M113 112c-12 34-8 69 13 90 16 16 43 23 69 20 28-2 58-12 66-33 7-16 0-31-15-40-8-10-7-22-7-37z" fill="url(#pFur)"/>' +
    '<path d="M113 112c-12 34-8 69 13 90 10 10 24 17 40 19-24-22-32-58-26-104z" fill="#b98878" opacity=".28"/>' +
    '<path d="M112 168l-11 5 12 5-13 8 15 4-10 11 17 1-5 11 19-5z" fill="#edceb3"/><path d="M126 176c3 8 8 15 15 20M120 186c4 7 9 12 15 16M142 190c5 5 11 8 18 10" stroke="#b98878" stroke-width="1.700" stroke-linecap="round" fill="none" opacity=".55"/><ellipse cx="176" cy="184" rx="13" ry="8" fill="#d9614f" opacity=".16"/>' +
    '<path d="M184 173c11-20 42-29 66-22 19 8 20 28 10 43-13 17-54 23-71 11-12-9-11-22-5-32z" fill="#fffaf3"/>' +
    '<path d="M192 205c17 8 48 4 62-9-4 14-24 24-44 24-12 0-18-7-18-15z" fill="#e4c3ae" opacity=".6"/>' +
    '<path d="M237 149c8-7 23-5 29 2 2 7-6 15-13 15-9 0-16-8-16-17z" fill="#b5596a"/><path d="M244 149c4-3 10-3 14 0-3 3-11 3-14 0z" fill="#f9d8d2"/><path d="M246 160q4 3 8 1" stroke="#7d3a4d" stroke-width="1.800" stroke-linecap="round" fill="none"/>' +
    '<path d="M253 166c0 9-5 14-13 18-13 6-28 3-36-6M199 175c4 2 6 6 5 11" stroke="#3b2d4b" stroke-width="3.200" stroke-linecap="round" fill="none"/>' +
    '<path d="M214 168q-26-8-50-5M213 173q-26-1-48 6M214 178q-22 4-40 15" stroke="#fff8ef" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M214 168q-26-8-50-5M213 173q-26-1-48 6M214 178q-22 4-40 15" stroke="#8d6a63" stroke-width=".9" stroke-linecap="round" fill="none"/><g fill="#b98878"><circle cx="222" cy="166" r="1.500"/><circle cx="228" cy="171" r="1.500"/><circle cx="221" cy="174" r="1.500"/></g><path d="M226 184l3 8 8-1 1-8z" fill="#fff"/><path d="M226 185l3 7 7-1 1-8M232 184l1 8" stroke="#d9c3b6" stroke-width="1" fill="none"/>' +
    /* shades */
    '<path d="M110 130l18 2v7l-18-3z" fill="#2a2139"/><path d="M124 125l64 4c4 0 5 6 3 14-4 18-15 27-31 26-21 0-34-13-36-32z" fill="url(#pLens)"/><path d="M198 129l42-5c5 1 5 8 3 16-4 14-13 20-25 19-13-1-20-11-22-23z" fill="url(#pLens)"/><path d="M124 125l64 4c4 0 5 6 3 14-4 18-15 27-31 26-21 0-34-13-36-32zM198 129l42-5c5 1 5 8 3 16-4 14-13 20-25 19-13-1-20-11-22-23z" stroke="#6b4630" stroke-width="3" fill="none"/><path d="M188 131q6-5 10 0" stroke="#6b4630" stroke-width="4" fill="none"/>' +
    '<path d="M136 134l20 1-12 21c-5-5-8-12-8-22zM162 136l7 0-14 27-6-3zM206 134l13-2-9 17c-3-4-4-9-4-15z" fill="#fff" opacity=".2"/>' +
    /* fedora */
    '<path d="M117 108c-2-28 8-50 26-55 14-4 20 7 33 7 14-4 29-9 43 2 12 10 15 28 17 46z" fill="url(#pHat)"/><path d="M143 53c14-4 20 7 33 7-12 8-22 22-25 46l-34 2c-2-28 8-50 26-55z" fill="#dcc19b" opacity=".45"/><path d="M176 60c-2 12-1 22 3 32" stroke="#6a4f36" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/>' +
    '<path d="M142 60c-9 10-13 24-13 38M214 62c7 8 10 18 11 28" stroke="#e0c8a4" stroke-width="2" stroke-linecap="round" fill="none" opacity=".55"/><path d="M117 90q59 13 117-2l3 18q-60 15-121 1z" fill="#2f3f5a"/><path d="M117 90q59 13 117-2l.500 4q-59 15-117.800 2z" fill="#5d7190" opacity=".7"/>' +
    '<path d="M78 112c10-13 40-7 98 0 54-7 92-21 112-14 8 5-3 16-25 23-44 13-114 17-158 6-17-4-29-10-27-15z" fill="url(#pHat)"/><path d="M78 112c10-13 40-7 98 0 54-7 92-21 112-14-30 0-66 13-112 19-46-5-80-9-98-5z" fill="#e0c8a4" opacity=".55"/>';

  var body =
    '<ellipse cx="184" cy="627" rx="120" ry="9" fill="#33283d" opacity=".15"/>' +
    '<circle cx="98" cy="424" r="20" fill="url(#pFur)"/><path d="M82 438l-8 2 3-8-9-2 6-7-7-6 9-3-3-9 9 2 3-8 7 6" fill="#f3d5bb"/><circle cx="87" cy="416" r="12" fill="#fff4e6"/><path d="M82 420q4-8 11-8M88 428q6-3 8-9" stroke="#d9b39a" stroke-width="1.500" stroke-linecap="round" fill="none"/>' +
    /* trousers */
    '<path d="M110 424l70 6-4 92c-2 34-7 60-11 78h-42c-5-46-13-110-13-176z" fill="url(#pTrouser)"/><path d="M176 430l70-6c2 66-1 130-2 176h-42c-10-40-24-110-26-170z" fill="url(#pTrouser)"/><path d="M144 440c2 60 2 110-1 158M214 440c4 60 8 110 9 158" stroke="#8f7855" stroke-width="1.800" opacity=".55" fill="none"/><path d="M122 588h44l-1 11h-42zM202 588h43l-1 11h-40z" fill="#cdb993"/><path d="M122 588h44M202 588h43" stroke="#8f7855" stroke-width="1.400" opacity=".7"/><path d="M128 462q12 6 26 2M222 470q12 2 20-4M126 530q10 5 24 1M224 534q10 2 18-3" stroke="#7d6748" stroke-width="1.600" stroke-linecap="round" fill="none" opacity=".22"/>' +
    /* penny loafers */
    '<path d="M122 594h44c3 10 3 20 1 28H90c-4-13 8-20 22-22z" fill="#8a5f43"/><path d="M90 622c-4-13 8-20 22-22 8-1 16 0 24 4-12 2-20 9-22 18z" fill="#a0714f"/><path d="M118 598l26 4-2 12-28-4z" fill="#6f4931"/><path d="M126 605l9 1.500" stroke="#3b271d" stroke-width="2" stroke-linecap="round"/><path d="M88 618h80v5c0 3-2 4-5 4H95c-5 0-8-4-7-9z" fill="#3b271d"/>' +
    '<path d="M202 594h44l12 6c16 4 28 10 25 22h-82c-2-9-2-18 1-28z" fill="#8a5f43"/><path d="M283 622c3-13-9-20-25-22-8-1-16 0-24 4 12 2 20 9 22 18z" fill="#a0714f"/><path d="M250 598l-26 4 2 12 28-4z" fill="#6f4931"/><path d="M242 605l-9 1.500" stroke="#3b271d" stroke-width="2" stroke-linecap="round"/><path d="M200 618h84c1 6-2 9-7 9h-72c-3 0-5-1-5-4z" fill="#3b271d"/>' +
    /* neck, waistcoat, shirt, tie */
    '<path d="M150 204l56 8 2 60-60-6z" fill="#c4937f"/>' +
    '<path d="M142 250h72l8 170q-42 12-86 0z" fill="url(#pVest)"/><path d="M142 250h72l8 170q-42 12-86 0z" fill="url(#pCable)"/><path d="M136 408q44 12 86 0M136 416q44 12 86 0" stroke="#c2ad88" stroke-width="1.600" fill="none"/>' +
    '<path d="M150 238h58l-30 27z" fill="#c4937f"/><path d="M148 244l30 18 32-18-32 88z" fill="#dde8f1"/><path d="M149 246l29 84 31-84" stroke="#fbf4e6" stroke-width="5" stroke-linejoin="round" fill="none"/><path d="M152 246l26 76 28-76" stroke="#c2ad88" stroke-width="1.200" fill="none"/><path d="M169 262h18l-4 13h-10zM173 275h10l7 36-12 15-12-15z" fill="#3f5a4e"/><path d="M175 284l9 6M172 296l14 8M175 306l9 5" stroke="#587567" stroke-width="1.600"/>' +
    '<path d="M150 232l28 30-15 16-19-32zM208 234l-30 28 17 16 18-32z" fill="#eaf1f7"/><path d="M163 278l15-16 17 16" stroke="#dcc5b8" stroke-width="1.500" fill="none"/>' +
    /* jacket */
    '<path d="M145 243c-28 8-50 14-55 37-6 44 8 106 11 156 18 7 36 9 50 9l-6-84 6-60z" fill="url(#pSuit)"/><path d="M212 243c26 8 44 14 50 37 8 44-4 106-6 156-16 7-32 9-46 9l4-84-4-60z" fill="url(#pSuit)"/>' +
    '<path d="M145 243l-20 29 12 11-9 9 25 58 5-56zM212 243l18 29-11 11 9 9-23 58-5-56z" fill="#3a4c69"/><path d="M145 243l-20 29 12 11M212 243l18 29-11 11" stroke="#7f93b0" stroke-width="1.600" fill="none"/>' +
    '<path d="M228 319l1-8 23 1-1 8z" fill="#fffaf3"/><path d="M226 317h28v3h-28z" fill="#1b2436"/><path d="M107 396h32v7h-32zM221 396h32v7h-32z" fill="#33445f" stroke="#1b2436" stroke-width="1.200"/><g fill="url(#pGold)"><circle cx="150" cy="380" r="3.200"/><circle cx="148" cy="406" r="3.200"/></g>' +
    '<path d="M91 290c-4 44 8 100 11 144" stroke="#7f93b0" stroke-width="2" fill="none" opacity=".5"/>';

  /* left arm cradles the deck; right forearm pulls a card off the top and flicks it */
  var deck = '<g transform="rotate(-10 178 352)"><g fill="#fffaf3" stroke="#d9c3b6" stroke-width="1"><rect x="163" y="327" width="46" height="62" rx="5"/><rect x="160" y="325" width="46" height="62" rx="5"/><rect x="157" y="323" width="46" height="62" rx="5"/><rect x="154" y="321" width="46" height="62" rx="5"/></g><rect x="151" y="318" width="46" height="62" rx="5" fill="url(#pDeck)" stroke="#fffaf3" stroke-width="2.500"/><path d="M174 330l11 19-11 19-11-19z" fill="none" stroke="#fffaf3" stroke-width="2"/><circle cx="174" cy="349" r="3" fill="#fffaf3"/></g>';
  var leftArm = '<path d="M108 258c-28 10-42 54-47 94-2 24 14 36 40 33l48-9-4-30-36 4c2-24 10-44 20-62z" fill="url(#pSleeve)"/><path d="M62 350c0-30 14-74 38-88" stroke="#7f93b0" stroke-width="2" fill="none" opacity=".6"/><path d="M143 345l11-2 5 32-11 2z" fill="#fffaf3"/><circle cx="152" cy="369" r="2.400" fill="url(#pGold)"/><g fill="url(#pGold)"><circle cx="130" cy="378" r="2"/><circle cx="123" cy="379" r="2"/><circle cx="116" cy="380" r="2"/></g><path d="M72 330q12 8 30 4M66 350q14 12 34 6" stroke="#1b2436" stroke-width="2" stroke-linecap="round" fill="none" opacity=".35"/>';
  var fingers = '<path d="M155 346c10-5 20-3 20 3 0 4-5 5-9 5 7 0 11 2 10 7 0 4-5 5-10 5 5 0 8 3 6 7-2 5-12 5-17-1z" fill="#edceb3"/><path d="M166 354h-6M166 366h-6" stroke="#b98878" stroke-width="1.500" stroke-linecap="round"/>';
  var upper = '<path d="M238 256c28 8 42 44 52 82 3 16-12 26-27 18-12-22-24-40-31-62z" fill="url(#pSleeve)"/>';
  var fore = '<g class="p-fore"><g class="p-held"><g transform="rotate(8 196 346)"><rect x="172" y="318" width="34" height="46" rx="4" fill="url(#pDeck)" stroke="#fffaf3" stroke-width="2.200"/><path d="M189 328l8 13-8 13-8-13z" fill="none" stroke="#fffaf3" stroke-width="1.600"/></g></g><path d="M272 328c20 2 26 26 10 36l-54 4-4-30z" fill="url(#pSleeve)"/><path d="M217 339l11-2 4 31-11 2z" fill="#fffaf3"/><path d="M214 340l5-1 4 31-5 1z" fill="#8d4a35"/><circle cx="217" cy="354" r="7" fill="url(#pGold)" stroke="#8d4a35" stroke-width="1"/><circle cx="217" cy="354" r="4.500" fill="#fffaf3"/><path d="M217 351v3h2.500" stroke="#33283d" stroke-width="1.100" fill="none"/><g fill="url(#pGold)"><circle cx="240" cy="363" r="2"/><circle cx="247" cy="362.500" r="2"/><circle cx="254" cy="362" r="2"/></g><path d="M220 341c-12-6-24-4-30 2-5 5-1 9 6 8-8 2-10 8-4 10-4 4 0 8 8 7l21-1z" fill="#edceb3"/><path d="M196 351h9M193 360h10" stroke="#b98878" stroke-width="1.500" stroke-linecap="round"/></g>';


  /* ---- the dealer only: no tie, open collar, shades off, slimmer cut. Everyone else keeps the outfit above. ---- */
  var dealer = (function () {
    var s0 = head.indexOf('<path d="M110 130l18 2'), s1 = head.indexOf('<path d="M117 108c-2-28');
    var face = head.slice(0, s0).replace(/<path d="M226 184l3 8[^>]*><path d="M226 185[^>]*>/, "").replace(/<ellipse cx="176" cy="184"[^>]*>/, ""), hat = head.slice(s1), shades = head.slice(s0, s1);
    function eye(x, y, k, look) {
      return '<g transform="translate(' + x + " " + y + ") scale(" + k + ' 1)"><path d="M-17 1C-11-9 8-11 17-3 14 8 6 12-2 12-10 12-15 7-17 1z" fill="#fffdf8"/><circle cx="' + look + '" cy="1.500" r="8.200" fill="#6f8f62"/><circle cx="' + look + '" cy="1.500" r="8.200" fill="none" stroke="#3f5a3c" stroke-width="1.500"/><circle cx="' + (look + .5) + '" cy="1.500" r="4" fill="#231a1c"/><circle cx="' + (look + 3) + '" cy="-.500" r="1.800" fill="#fff"/>' +
        '<path d="M-19 1C-13-14 9-16 19-4 9-5-6-5-19 1z" fill="#d9ae92"/><path d="M-21 2C-10-5 7-6 19-3" stroke="#33231f" stroke-width="3.600" stroke-linecap="round" fill="none"/></g>';
    }
    var dHead = face + '<g class="p-open">' + eye(154, 148, 1.050, 5) + eye(209, 143, .82, 4) + '</g><g class="p-shut" stroke="#33231f" stroke-width="4" stroke-linecap="round" fill="none"><path d="M138 146q15 9 31 1M197 143q12 8 24 0"/></g><g class="p-shades"><g transform="translate(17 43) scale(.9 .88) rotate(1 170 130)">' + shades + '</g></g>' +
      '<g class="p-brow1"><path d="M134 133c10-4 22-3 34 3" stroke="#5a3d33" stroke-width="5.500" stroke-linecap="round" fill="none"/></g><g class="p-brow2"><path d="M197 128c7-8 18-9 26-4" stroke="#5a3d33" stroke-width="5" stroke-linecap="round" fill="none"/></g>' +
      '<g transform="translate(-1 -8) rotate(-4 180 110)">' + hat + "</g>";
    var f0 = body.indexOf('<path d="M122 594h44'), shoes = body.slice(f0, body.indexOf('<path d="M150 204')), cut = shoes.indexOf('<path d="M202 594');
    var dBody = '<ellipse cx="186" cy="627" rx="112" ry="8" fill="#33283d" opacity=".15"/>' +
      '<g transform="translate(22 6)">' + body.slice(body.indexOf('<circle cx="98" cy="424"'), body.indexOf('<path d="M110 424')) + "</g>" +
      /* long, slim trousers; weight on one hip */
      '<path d="M134 408h90c4 16 9 30 10 48 2 50 6 96 13 142h-35c-6-46-16-92-30-134-3 44-6 90-9 134h-35c-6-46-12-92-13-138 0-20 5-36 9-52z" fill="url(#pTrouser)"/><path d="M182 464c-6-14-8-30-6-46" stroke="#8f7855" stroke-width="1.800" stroke-linecap="round" fill="none" opacity=".6"/><path d="M148 428c-3 60 2 116 8 168M214 428c6 60 12 116 16 168" stroke="#8f7855" stroke-width="1.700" opacity=".5" fill="none"/><path d="M138 589h35M211 589h35" stroke="#8f7855" stroke-width="1.400" opacity=".7"/>' +
      '<g transform="translate(7 0)">' + shoes.slice(0, cut) + '</g><g transform="translate(4 0)">' + shoes.slice(cut) + "</g>" +
      /* neck, chest, open white shirt */
      '<path d="M159 200l40 6c0 18 4 30 16 38l-36 96-36-96c12-8 16-22 16-44z" fill="#dcb094"/><path d="M159 214c12 10 28 12 40 6l1 12c-12 10-30 8-41-4z" fill="#8d5a4a" opacity=".35"/><path d="M152 252c8 6 18 8 25 5M207 252c-8 6-16 8-23 5" stroke="#a97a66" stroke-width="2" stroke-linecap="round" fill="none" opacity=".8"/><path d="M180 270v30" stroke="#a97a66" stroke-width="1.600" stroke-linecap="round" fill="none" opacity=".4"/>' +
      '<path d="M146 242c6 30 18 62 33 90 16-28 28-60 34-90l10 6 2 164h-92l2-164z" fill="#fcf9f3"/><path d="M179 332l1 78" stroke="#d8ccbb" stroke-width="1.600"/><g fill="#d8ccbb"><circle cx="184" cy="396" r="1.800"/></g><path d="M140 392c10 6 18 8 26 8M220 390c-8 6-14 8-20 9" stroke="#d8ccbb" stroke-width="1.600" stroke-linecap="round" fill="none"/>' +
      '<path d="M152 228c-8 6-14 14-16 24l24 34c2-8 3-14 2-20-6-12-9-24-10-38zM206 230c8 6 14 13 16 22l-24 34c-2-8-3-14-2-20 6-11 9-23 10-36z" fill="#fff"/><path d="M160 286c2-8 3-14 2-20M198 286c-2-8-3-14-2-20" stroke="#d8ccbb" stroke-width="1.400" fill="none"/>' +
      /* belt */
      '<path d="M133 405h92l1 12h-94z" fill="#6f4931"/><rect x="172" y="403" width="17" height="16" rx="3" fill="none" stroke="url(#pGold)" stroke-width="2.800"/>' +
      /* blazer: wide shoulder, narrow waist */
      '<path d="M146 238c-26 6-48 10-58 30 2 40 18 74 31 106 4 14-3 36-8 60 14 7 28 8 38 5-3-62-6-120-3-201z" fill="url(#pSuit)"/><path d="M212 238c26 6 48 10 58 30-2 40-16 74-29 106-4 14 3 36 8 60-14 7-28 8-38 5 3-62 4-120 1-201z" fill="url(#pSuit)"/>' +
      '<path d="M146 238l-24 30 14 12-10 9 24 74c1-42 0-84-4-125zM212 238l22 30-13 12 10 9-22 74c-1-42 0-84 3-125z" fill="#3a4c69"/><path d="M146 238l-24 30 14 12M212 238l22 30-13 12" stroke="#7f93b0" stroke-width="1.600" fill="none"/><path d="M119 398l26 3M217 401l24-3" stroke="#1b2436" stroke-width="2.600" stroke-linecap="round"/><circle cx="144" cy="386" r="3" fill="url(#pGold)"/>';
    var dLeft = '<path d="M114 246c-26 4-38 26-45 54-7 26-12 46-11 62 2 18 16 25 38 21l49-9-5-31-36 4c3-20 12-38 22-56z" fill="url(#pSleeve)"/><path d="M62 352c2-30 14-72 34-92" stroke="#7f93b0" stroke-width="2" stroke-linecap="round" fill="none" opacity=".65"/><path d="M76 336q12 8 26 8" stroke="#1b2436" stroke-width="2" stroke-linecap="round" fill="none" opacity=".35"/>' + leftArm.slice(leftArm.indexOf('<path d="M143 345'), leftArm.indexOf('<path d="M72 330'));
    var dUpper = '<path d="M236 246c26 4 36 24 43 50 6 20 11 34 11 46 0 18-19 25-31 13-9-20-17-38-29-58z" fill="url(#pSleeve)"/>';
    return dBody + dLeft + deck + fingers + '<g transform="translate(25 31) scale(.86)"><g class="p-head"><g class="p-tilt">' + dHead + "</g></g></g>" + dUpper + fore;
  })();

  /* ---- Pip at work: no hat, shirt and loose tie. `tired` before the first tap, `awake` after. ---- */
  var office = (function () {
    var face = head.slice(0, head.indexOf('<path d="M110 130l18 2')).replace(/<path d="M226 184l3 8[^>]*><path d="M226 185[^>]*>/, "");
    var SKULL = '<path d="M113 112c-12 34-8 69', GRIN = "M253 166c0 9-5 14-13 18-13 6-28 3-36-6M199 175c4 2 6 6 5 11";
    /* no hat here, so the head needs a top: close the same outline with a round crown */
    var OPEN_TOP = "-15-40-8-10-7-22-7-37z", CROWN = "-15-40-8-10-7-22-7-37C239 74 214 52 175 52S113 76 113 112z";
    var SIDE = "-26-104z", SIDE_UP = "-26-104c-2-20 4-38 14-50-24 8-38 24-41 45z";
    var dome = '<path d="M166 58c-8-12-4-24 8-28-2 7 1 11 6 12 1-9 9-14 18-13-6 5-7 11-4 18z" fill="#e2b99b"/>';
    function bare(mouth, earL, earR) {
      return face.replace('<g class="p-earL">', '<g transform="' + earL + '">').replace('<g class="p-earR">', '<g transform="' + earR + '">').replace(SKULL, dome + SKULL).replace(OPEN_TOP, CROWN).replace(SIDE, SIDE_UP).replace(GRIN, mouth);
    }
    var tiredEyes = '<g><path d="M136 146c8-4 22-4 32 1-2 12-9 17-17 17-9 0-14-8-15-18z" fill="#f7f1ea"/><circle cx="155" cy="153" r="7.500" fill="#6f8f62"/><circle cx="156" cy="154" r="3.800" fill="#231a1c"/><path d="M134 147c4-14 30-16 37 0-10 5-27 6-37 0z" fill="#cfa389"/><path d="M134 147c10 6 27 6 37 0" stroke="#33231f" stroke-width="3.400" stroke-linecap="round" fill="none"/><path d="M139 168c7 6 19 6 26 0M143 174c5 3 12 3 17 0" stroke="#a0705f" stroke-width="2.200" stroke-linecap="round" fill="none"/>' +
      '<path d="M196 142c6-4 18-4 25 0-1 11-7 15-13 15-7 0-11-6-12-15z" fill="#f7f1ea"/><circle cx="211" cy="149" r="6.200" fill="#6f8f62"/><circle cx="212" cy="150" r="3.200" fill="#231a1c"/><path d="M195 143c3-12 23-14 28-1-8 5-20 5-28 1z" fill="#cfa389"/><path d="M195 143c8 4 20 4 28-1" stroke="#33231f" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M134 130c9-7 20-9 30-7M200 124c7-2 15 0 21 5" stroke="#7a5647" stroke-width="4.600" stroke-linecap="round" fill="none"/></g>';
    var wideEyes = '<ellipse cx="153" cy="146" rx="16" ry="18" fill="#fffdf8"/><ellipse cx="209" cy="142" rx="12.500" ry="16" fill="#fffdf8"/><circle cx="158" cy="147" r="9" fill="#6f8f62"/><circle cx="213" cy="143" r="7.600" fill="#6f8f62"/><circle cx="159" cy="147" r="5" fill="#231a1c"/><circle cx="214" cy="143" r="4.200" fill="#231a1c"/><circle cx="162" cy="143" r="2.400" fill="#fff"/><circle cx="216" cy="140" r="2" fill="#fff"/><path d="M137 141c5-15 25-18 33-2M196 137c4-13 20-15 27-2" stroke="#33231f" stroke-width="3.600" stroke-linecap="round" fill="none"/><path d="M132 118c9-9 23-11 34-5M198 111c8-7 19-6 26 2" stroke="#5a3d33" stroke-width="5" stroke-linecap="round" fill="none"/>';
    var shirt = '<path d="M150 204l56 8 4 50-66-4z" fill="#c4937f"/><path d="M84 420c-6-76 2-134 60-168l34 22 36-22c52 30 62 92 58 168z" fill="url(#pShirt)"/><path d="M178 290v130M112 300c-4 30-4 60-2 90M246 300c4 30 4 60 3 90" stroke="#c9bda9" stroke-width="2" stroke-linecap="round" fill="none" opacity=".8"/><path d="M146 234l-14 22 28 30 18-18zM210 236l14 20-28 30-18-18z" fill="#fff"/><path d="M160 286l18-18 18 18" stroke="#cbbfae" stroke-width="1.800" fill="none"/>' +
      '<g transform="rotate(7 180 290)"><path d="M168 284h22l-5 15h-13z" fill="#3f5a4e"/><path d="M173 299h11l11 70-16 16-14-16z" fill="#48665a"/><path d="M170 316l18 8M168 336l22 9" stroke="#6b8a7c" stroke-width="2.400"/></g>';
    var tired = '<g class="o-breath">' + shirt + '<path d="M106 262c-24 10-36 34-42 62l26 14c10-20 22-34 34-44z" fill="url(#pShirt)"/></g>' +
      '<g class="o-droop"><g transform="rotate(-9 178 216) translate(2 12)">' + bare("M250 167c0 6-3 9-8 10-13-4-29-1-39 10", "rotate(-58 150 100)", "translate(6 6) rotate(16 196 92)") + tiredEyes + '</g></g>' +
      '<path d="M58 372c-2-50 8-110 30-150l34 12c-12 42-22 92-24 138z" fill="url(#pShirt)"/><path d="M70 350c2-40 12-84 26-118" stroke="#c9bda9" stroke-width="2" fill="none" opacity=".8"/><path d="M84 236c-8-18 2-36 20-38 16-2 28 8 28 22 0 12-8 20-20 24z" fill="#edceb3"/><path d="M112 204c8 3 13 9 13 17M104 212c7 2 11 7 12 13" stroke="#b98878" stroke-width="2" stroke-linecap="round" fill="none"/>';
    var awake = shirt + '<path d="M112 258c-34 10-56 46-58 84 6 26 44 34 68 34l4-34c-14-2-26-8-28-16 4-16 14-28 26-38z" fill="url(#pShirt)"/><path d="M66 340c2-24 14-48 32-62" stroke="#c9bda9" stroke-width="2" fill="none" opacity=".8"/>' +
      '<g class="o-head">' + bare("M256 164c-2 8-8 12-14 13-14 3-30 1-42-5M194 168c3 1 6 3 6 7", "rotate(-6 150 100)", "rotate(-8 196 92)") + '<path d="M202 175c14 6 32 6 44 0 2 14-8 24-21 24-12 0-22-9-23-24z" fill="#7d2440"/><path d="M211 190c6-5 20-5 26 0-4 6-8 9-14 9-5 0-9-3-12-9z" fill="#d9727f"/><path d="M214 178h18l-1 8h-16z" fill="#fff"/><path d="M223 179v7" stroke="#d9c3b6"/>' + wideEyes + '</g>';
    return { tired: tired, awake: awake };
  })();

  /* the hat tip: one hand on the brim, the other in his pocket */
  var pocketArm = '<path d="M238 254c30 8 46 46 54 96 4 30 4 60-2 92h-40c4-50 2-100-18-134z" fill="url(#pSleeve)"/>' + '<path d="M262 276c14 22 22 52 25 90" stroke="#7f93b0" stroke-width="2" stroke-linecap="round" fill="none" opacity=".6"/><path d="M250 330q14 8 30 2" stroke="#1b2436" stroke-width="2" stroke-linecap="round" fill="none" opacity=".35"/>';
  var tipArm = '<path d="M144 243C92 249 44 270 22 300c-10 14-8 30 6 34 26 6 66-2 92-18z" fill="url(#pSleeve)"/><path d="M15 318c3-50 20-104 36-150l36 10c-6 42-12 84-20 124-7 30-53 40-52 16z" fill="url(#pSleeve)"/>' +
    '<path d="M22 312c4-46 18-92 32-134" stroke="#7f93b0" stroke-width="2.200" stroke-linecap="round" fill="none" opacity=".7"/><path d="M66 300q-8 12-24 16M60 284q-6 8-16 10" stroke="#1b2436" stroke-width="2" stroke-linecap="round" fill="none" opacity=".4"/><g fill="url(#pGold)"><circle cx="80" cy="190" r="2.200"/><circle cx="78" cy="199" r="2.200"/><circle cx="76" cy="208" r="2.200"/></g>' +
    '<path d="M49 170l5-17 37 10-4 17z" fill="#fffaf3"/><circle cx="82" cy="170" r="2.400" fill="url(#pGold)"/>';
  var tipHand = '<path d="M55 155c-5-18 0-34 13-41 7-4 13-2 14 4l16-8c8-3 12 5 6 10l-13 8 13-2c8 0 9 9 1 11l-13 4 8 1c6 2 5 9-1 10l-8 1c-2 4-2 8-1 12z" fill="#edceb3"/><path d="M82 119l-8 6M91 129l-11 4M92 141l-10 2" stroke="#b98878" stroke-width="1.700" stroke-linecap="round"/>';

  return {
    defs: defs,
    office: office,
    hatTip: function (x, y, s) { return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + body.slice(body.indexOf('<path d="M110 424')) + pocketArm + tipArm + '<g class="p-nod">' + head + tipHand + "</g></g>"; },
    full: '<svg class="pip" id="pip" viewBox="0 0 270 676" role="img" aria-label="Pip, a suave bunny in a felt hat, a navy blazer and an open-collared white shirt, dealing cards"><g transform="translate(-40 44)">' + dealer + "</g></svg>",
    head: function (x, y, s) { return '<g transform="translate(' + x + " " + y + ") scale(" + s + ') translate(-180 -222)">' + head + "</g>"; }
  };
})();

/* Card fronts and activity scenes. Small helpers draw the friends, so everyone shares one style. */
var SCENES = (function () {
  "use strict";
  var INK = "#33283d";
  function lg(id, a, b, c, flat) {
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (flat ? 1 : 0) + '" y2="' + (flat ? 0 : 1) + '"><stop offset="0" stop-color="' + a + '"/>' +
      (c ? '<stop offset=".55" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/>' : '<stop offset="1" stop-color="' + b + '"/>') + "</linearGradient>";
  }
  var defs = '<svg class="defs" width="0" height="0" aria-hidden="true"><defs>' +
    lg("gDusk", "#4b3a63", "#a4637f", "#f0b48f") + lg("gNight", "#2e2542", "#6a4a72", "#b36f84") + lg("gCurtain", "#b5596a", "#6f3350") + lg("gCurtain2", "#d07a78", "#8a4059") +
    lg("gWood", "#e5b98d", "#b9805f") + lg("gSun", "#ffe6b3", "#f5ae86") + lg("gSky", "#fbe6d2", "#f3c3a4", "#d98d8c") + lg("gDay", "#dcebe6", "#f7ecd2") +
    lg("gHill", "#b9d0a2", "#8db08d") + lg("gHill2", "#8fb28e", "#5f8f78") + lg("gRoom", "#e9ddec", "#cdbada") + lg("gSofa", "#8f7fae", "#5f507c") + lg("gBlanket", "#eeb79c", "#cf8080") +
    lg("gCafe", "#f8dcb4", "#dca27b") + lg("gCoat", "#d9826b", "#8f3f5a") + lg("gScreen", "#ffe9c2", "#f3a98f", "#8c5e80") + lg("gShow", "#9d86a3", "#cfa09b", "#efc9a6") + lg("gMagic", "#6f5d8a", "#b5788f", "#f2bd98") + lg("gWall", "#f3dcc6", "#d9a98e") +
    '<radialGradient id="gGlow"><stop offset="0" stop-color="#fff0c8" stop-opacity=".95"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="gBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d6" stop-opacity=".75"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></linearGradient></defs></svg>';

  var HAIR_BACK = {
    long: '<path d="M-23-40c-6 20-9 44-4 58h54c5-14 3-38-4-58-6-28-40-28-46 0z"/>',
    bun: '<circle cx="0" cy="-66" r="10"/>', puff: '<circle cx="0" cy="-44" r="29"/>', bob: '<path d="M-24-40c-5 12-6 24-3 34h54c3-10 2-22-3-34-6-28-42-28-48 0z"/>'
  };
  var HAIR = {
    long: '<path d="M-21-34c-3-41 45-41 42 0-12-4-22-10-27-18-3 8-8 14-15 18z"/>',
    bun: '<path d="M-21-34c-3-41 45-41 42 0-8-12-34-12-42 0z"/>',
    bob: '<path d="M-22-28c-5-49 49-49 44 0-3-8-8-12-12-13-10 3-22 1-27-2-3 4-5 9-5 15z"/>',
    short: '<path d="M-22-36c-1-28 20-30 30-27 12 2 16 14 13 28-2-7-5-10-8-11-10 3-20 2-27-2-4 3-7 7-8 12z"/>',
    curly: '<path d="M-22-36c-8-10 0-20 7-20 4-10 16-9 19-6 9-3 18 4 16 11 5 5 4 12 1 16-1-9-5-12-9-12-9 4-19 2-25-1-5 2-8 6-9 12z"/>',
    puff: '<path d="M-21-34c-2-38 44-38 42 0-8-9-34-9-42 0z"/>',
    hijab: '', turban: '<path d="M-25-36c-3-22 12-34 25-34s29 12 25 34c-8-9-16-14-25-18-9 4-17 9-25 18z"/><path d="M-22-44C-8-46 6-54 14-67M-24-38C-6-42 14-48 22-58" stroke="#fff" stroke-opacity=".35" stroke-width="1.800" fill="none"/>'
  };
  /* a friend, waist up. (0,0) is the base of the neck */
  function P(x, y, s, o) {
    var h = '<g transform="translate(' + x + " " + y + ") scale(" + (o.flip ? -s : s) + " " + s + ')"' + (o.cls ? ' class="' + o.cls + '"' : "") + ">", hair = o.hc || "#3b2b40";
    h += '<g class="sway">';
    h += '<g fill="' + hair + '">' + (HAIR_BACK[o.hair] || "") + "</g>";
    if (o.up) h += '<path d="M-27 16l-16-30 8-24M27 16l18-28-4-26" stroke="' + o.top + '" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="-34" cy="-44" r="7" fill="' + o.skin + '"/><circle cx="40" cy="-44" r="7" fill="' + o.skin + '"/>';
    h += '<path d="M-39 74c1-50 6-64 27-70 8-3 16-3 24 0 21 6 26 20 27 70z" fill="' + o.top + '"/><path d="M10 4c22 5 28 20 29 70H16C22 44 20 20 10 4z" fill="#33283d" opacity=".14"/>';
    h += '<path d="M-8-16H8V2c0 8-16 8-16 0z" fill="' + o.skin + '"/><path d="M-8-12c5 6 11 6 16 0v7c-5 4-11 4-16 0z" fill="#33283d" opacity=".16"/>';
    if (o.hair === "hijab") h += '<path d="M-26-34c0-34 52-34 52 0 2 18 2 32-6 42-12 8-28 8-40 0-8-10-8-24-6-42z" fill="' + hair + '"/><path d="M-20 0c12 8 28 8 40-2l4 16c-14 8-34 8-46-2z" fill="' + hair + '"/>';
    h += '<path d="M-20-36c0-22 9-25 20-25s20 3 20 25c0 24-9 30-20 30s-20-6-20-30z" fill="' + o.skin + '"/>';
    if (o.beard) h += '<path d="M-20-34c0 22 8 30 20 30s20-8 20-30c-4 6-6 9-7 12-8-5-18-5-26 0-1-3-3-6-7-12z" fill="' + hair + '"/>';
    h += '<g fill="' + (o.hair === "turban" ? o.wrap : hair) + '">' + (HAIR[o.hair] || "") + "</g>";
    h += '<path d="M-13-31c2-4 7-4 9 0M4-31c2-4 7-4 9 0" stroke="' + INK + '" stroke-width="2" stroke-linecap="round" fill="none"/>';
    h += o.laugh ? '<path d="M-8-20H8c0 8-4 11-8 11s-8-3-8-11z" fill="#7c3340"/><path d="M-6-20H6v3H-6z" fill="#fff"/>' : '<path d="M-7-19c4 5 10 5 14 0" stroke="' + (o.beard ? "#fff1e0" : "#7c3340") + '" stroke-width="2.200" stroke-linecap="round" fill="none"/>';
    h += '<circle cx="-14" cy="-22" r="4" fill="#d9614f" opacity=".28"/><circle cx="14" cy="-22" r="4" fill="#d9614f" opacity=".28"/>';
    if (o.glasses) h += '<g stroke="#33283d" stroke-width="1.800" fill="none"><circle cx="-9" cy="-31" r="7"/><circle cx="9" cy="-31" r="7"/><path d="M-2-31h4"/></g>';
    return h + (o.extra || "") + "</g></g>";
  }
  /* a friend walking. (0,0) is the ground between the feet */
  function Walk(x, s, o, y) {
    var hair = o.hc || "#3b2b40";
    return '<g transform="translate(' + x + " " + (y || 206) + ") scale(" + (o.flip ? -s : s) + " " + s + ')"><g class="step">' +
      '<ellipse cx="0" cy="2" rx="22" ry="3.500" fill="#33283d" opacity=".16"/>' +
      '<path d="M2-46L-13-22-19-3" stroke="' + o.leg2 + '" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M-22-2h9" stroke="#fff4e6" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M0-46L12-25 14-3" stroke="' + o.leg + '" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M13-2h10" stroke="#fff4e6" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M8-82L18-64 26-54" stroke="' + o.top + '" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="28" cy="-52" r="4.500" fill="' + o.skin + '"/>' +
      (o.dress ? '<path d="M-11-90c6-4 16-4 22 0 2 20 8 36 12 52h-40c2-18 2-34 6-52z" fill="' + o.top + '"/>' : '<path d="M-12-88c6-5 18-5 24 0 2 18 1 30 0 44h-24c-1-14-2-28 0-44z" fill="' + o.top + '"/>') +
      '<path d="M-7-82L-16-64-12-48" stroke="' + o.top + '" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M-7-82L-16-64-12-48" stroke="#33283d" stroke-opacity=".12" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="-11" cy="-46" r="4.500" fill="' + o.skin + '"/>' +
      '<g transform="translate(0 -90) scale(.5)"><g fill="' + hair + '">' + (HAIR_BACK[o.hair] || "") + '</g><path d="M-8-16H8V6H-8z" fill="' + o.skin + '"/><path d="M-20-36c0-22 9-25 20-25s20 3 20 25c0 24-9 30-20 30s-20-6-20-30z" fill="' + o.skin + '"/><g fill="' + (o.wrap || hair) + '">' + (HAIR[o.hair] || "") + '</g><path d="M-5-31c2-4 7-4 9 0M8-31c2-4 7-4 9 0" stroke="' + INK + '" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M0-19c4 6 11 5 14 0" stroke="#7c3340" stroke-width="3" stroke-linecap="round" fill="none"/></g></g></g>';
  }
  function crowd(y, fill, list) {      // heads from behind
    return '<g fill="' + fill + '">' + list.map(function (c) {
      return '<g transform="translate(' + c[0] + " " + (y + (c[2] || 0)) + ')"><g class="sway"><circle cx="0" cy="-20" r="' + c[1] + '"/><path d="M-24 26c0-26 8-32 24-32s24 6 24 32z"/>' + (c[3] ? '<path d="M-20 4l-6-34M20 4l8-32" stroke="' + fill + '" stroke-width="8" stroke-linecap="round"/>' : "") + "</g></g>"; }).join("") + "</g>";
  }
  var A = { skin: "#b97a56", hair: "long", top: "#d98d80" }, B = { skin: "#e8b48c", hair: "curly", hc: "#5a3b36", top: "#7ba5a0", beard: 1 },
      C = { skin: "#8f5a41", hair: "puff", hc: "#2f2233", top: "#e6b25f" }, D = { skin: "#d59c78", hair: "turban", wrap: "#c4606a", hc: "#33283d", beard: 1, top: "#6d7fa5" },
      E = { skin: "#f0c6a4", hair: "bob", hc: "#6b3f3a", top: "#a594c5", glasses: 1 }, F = { skin: "#c98d66", hair: "hijab", hc: "#83ab93", top: "#5f8f78" };
  function mix(a, b) { var o = {}; [a, b].forEach(function (z) { for (var k in z) o[k] = z[k]; }); return o; }
  function wrap(label, inner) { return '<svg class="scene" viewBox="0 0 320 232" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + label + '">' + inner + "</svg>"; }
  var bulbs = function (y) { return '<path d="M0 ' + y + 'q40 22 80 4 40 22 80 0 40 22 80 0 40 18 80-6" stroke="#4a3a5e" stroke-width="1.500" fill="none"/><g class="bulbs" fill="#ffe3a8">' + [22, 60, 102, 138, 182, 218, 262, 298].map(function (x) { return '<circle cx="' + x + '" cy="' + (y + 12) + '" r="3.400"/>'; }).join("") + "</g>"; };

  var S = {};
  S.movie = wrap("Friends and Pip laughing at a film with popcorn",
    '<rect width="320" height="232" fill="url(#gNight)"/><path class="flicker" d="M160 12L-40 232h400z" fill="url(#gBeam)" opacity=".55"/><rect x="144" y="4" width="32" height="14" rx="4" fill="#211930"/><circle cx="160" cy="14" r="5" fill="#fff3d6"/>' +
    '<g fill="#4a2f4e"><path d="M20 120q0-18 22-18t22 18v30H20zM84 120q0-18 22-18t22 18v30H84zM192 120q0-18 22-18t22 18v30h-44zM256 120q0-18 22-18t22 18v30h-44z"/></g>' +
    '<g fill="url(#gCurtain)"><path d="M14 168q0-22 44-22t44 22v64H14zM116 168q0-22 44-22t44 22v64h-88zM218 168q0-22 44-22t44 22v64h-88z"/></g>' +
    P(58, 174, .86, mix(A, { laugh: 1 })) + PIP.head(163, 178, .36) + '<path d="M128 232q2-46 34-48 34 2 36 48z" fill="url(#pSuit)"/><path d="M152 186l11 22 12-22z" fill="#fffaf3"/>' + P(262, 174, .86, mix(D, { laugh: 1 })) +
    '<g><path d="M92 196h46l-6 36H98z" fill="#fffaf3"/><path d="M100 196h8l2 36h-8zM118 196h8l-2 36h-8z" fill="#c4606a"/><path d="M90 197q-3-9 6-10 1-9 10-7 6-8 13-1 9-3 11 5 10 2 8 13z" fill="#ffe6b3"/><circle class="pop1" cx="112" cy="172" r="4" fill="#ffe6b3"/><circle class="pop1" cx="126" cy="166" r="3" fill="#fff3d6"/></g>');
  S.home = wrap("Pip and a friend under a blanket on the sofa with hot drinks",
    '<rect width="320" height="232" fill="url(#gRoom)"/><rect x="110" y="20" width="100" height="84" rx="10" fill="#fffaf3"/><rect x="117" y="27" width="86" height="70" rx="6" fill="url(#gNight)"/><g stroke="#e9ddec" stroke-width="1.600" stroke-linecap="round" opacity=".7"><path class="rain" d="M130 38l-4 12M150 34l-4 12M172 42l-4 12M190 36l-4 12M138 62l-4 12M162 66l-4 12M184 64l-4 12"/></g><path d="M160 27v70" stroke="#fffaf3" stroke-width="5"/>' +
    '<circle class="flicker" cx="282" cy="72" r="62" fill="url(#gGlow)"/><path d="M282 84v130" stroke="#6b4f45" stroke-width="4"/><path d="M262 84l9-32h22l9 32z" fill="#f6c893"/>' +
    '<path d="M24 200c-10-46 0-92 10-110M24 160q-22-8-22-34 22 4 22 34zM30 138q-16-18-8-42 16 14 8 42zM28 176q26-4 30-30-28 2-30 30z" fill="#6f9a78" stroke="#5f8f78" stroke-width="2"/>' +
    '<path d="M44 150q0-32 32-32h168q32 0 32 32v82H44z" fill="url(#gSofa)"/>' + PIP.head(112, 158, .38) + '<path d="M72 232q0-70 40-72 40 2 40 72z" fill="url(#pSuit)"/><path d="M100 162l12 26 13-26z" fill="#fffaf3"/>' + P(206, 160, .92, E) +
    '<path d="M30 160q-2-14 12-14t14 14v72H30zM264 160q0-14 14-14t14 14v72h-28z" fill="#796a98"/><path d="M60 214q50-34 102-16 50-18 98 12v22H60z" fill="url(#gBlanket)"/><path d="M64 222q50-30 98-14 50-16 94 10" stroke="#fff1e0" stroke-width="2.200" stroke-dasharray="6 6" fill="none"/>' +
    '<g><path d="M140 178h22v18q0 8-8 8h-6q-8 0-8-8z" fill="#33283d"/><path d="M140 182q-9 0-9 7t9 7" stroke="#33283d" stroke-width="3.500" fill="none"/><path class="steam" d="M147 172q-5-6 0-11t0-10M156 172q-5-6 0-11t0-10" stroke="#fff" stroke-width="2.200" stroke-linecap="round" fill="none"/></g>');
  S.walk = wrap("Three friends walking together through a park",
    '<rect width="320" height="232" fill="url(#gDay)"/><circle cx="246" cy="50" r="22" fill="url(#gSun)"/><path d="M0 130q70-44 150-12 80-36 170 2v112H0z" fill="url(#gHill)"/><g><path d="M42 168v-50" stroke="#7d5a49" stroke-width="7"/><path d="M42 136c-34 4-38-26-20-34-2-22 24-28 34-14 20-2 26 18 14 28 2 14-12 22-28 20z" fill="url(#gHill2)"/><path d="M286 160v-38" stroke="#7d5a49" stroke-width="6"/><path d="M286 134c-26 3-30-20-16-26-2-17 18-22 26-11 16-2 20 14 11 22 1 11-9 17-21 15z" fill="url(#gHill2)"/></g><path d="M0 178q160-34 320 0v54H0z" fill="url(#gHill2)"/><path d="M0 206q160-26 320 0v26H0z" fill="#f3e4c4"/>' +
    '<path d="M108 42q6-7 12 0 6-7 12 0M150 60q5-6 10 0 5-6 10 0" stroke="#5f8f78" stroke-width="2.200" stroke-linecap="round" fill="none"/>' +
    Walk(98, 1.02, mix(A, { dress: 1, leg: "#33283d", leg2: "#4a3a5e" }), 212) + Walk(164, 1.1, mix(B, { top: "#e0a85f", leg: "#5f6f95", leg2: "#4c5a7d" }), 216) + Walk(226, 1, mix(F, { top: "#c4707d", hair: "bun", hc: "#3b2b40", leg: "#6f5d8a", leg2: "#594c70" }), 211) +
    '<g><path d="M250 212q-2-14 10-15h16l8-10q8-2 9 6l-4 4q0 10-5 15z" fill="#b9805f"/><path d="M256 208v10M276 208v10" stroke="#b9805f" stroke-width="4.500" stroke-linecap="round"/><path class="wag" d="M251 200q-8-6-6-14" stroke="#b9805f" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="286" cy="191" r="1.600" fill="#33283d"/></g>');
  S.games = wrap("Friends playing a board game in a warm café",
    '<rect width="320" height="232" fill="url(#gCafe)"/><path d="M20 40h70v8H20zM230 40h70v8h-70z" fill="#a66a4f"/><g><rect x="28" y="18" width="9" height="22" fill="#c4606a"/><rect x="39" y="14" width="8" height="26" fill="#5d7f98"/><rect x="49" y="20" width="11" height="20" fill="#83ab93"/><rect x="62" y="16" width="8" height="24" fill="#6f5d8a"/><path d="M244 40c-4-12 2-18 8-18s12 6 8 18z" fill="#fffaf3"/><path d="M252 22c-8-12 2-18 0-20 12 6 10 14 4 20z" fill="#6f9a78"/><rect x="272" y="18" width="10" height="22" fill="#d98d80"/></g>' +
    '<path d="M160 0v34" stroke="#4a3a5e" stroke-width="2.500"/><path d="M132 56q4-24 28-24t28 24z" fill="#6f5d8a"/><circle class="flicker" cx="160" cy="86" r="84" fill="url(#gGlow)" opacity=".8"/>' +
    P(54, 150, .84, mix(C, { laugh: 1 })) + P(125, 136, .84, mix(D, {})) + P(198, 136, .84, mix(A, { laugh: 1, top: "#8f7fae" })) + P(268, 150, .84, mix(E, { top: "#83ab93" })) +
    '<ellipse cx="160" cy="204" rx="176" ry="42" fill="#8f5a41"/><ellipse cx="160" cy="198" rx="176" ry="42" fill="url(#gWood)"/><path d="M104 178h112l18 34H86z" fill="#fffaf3"/><g fill="#7ba5a0"><path d="M112 182h18l-2 8h-19zM148 182h18v8h-18zM184 182h18l3 8h-19zM128 190h20v8h-21zM166 190h19l2 8h-21zM106 198h21l-2 9h-23zM147 198h20v9h-20zM187 198h21l4 9h-23z"/></g>' +
    '<g fill="#c4606a" transform="translate(144 160)"><circle cx="9" cy="5" r="5"/><path d="M3 10h12l8 7-7 2 4 10H-2l4-10-7-2z"/></g><g fill="#4f7a80" transform="translate(176 172) scale(.9)"><circle cx="9" cy="5" r="5"/><path d="M3 10h12l8 7-7 2 4 10H-2l4-10-7-2z"/></g><g transform="rotate(14 72 196)"><rect x="62" y="186" width="17" height="17" rx="3.500" fill="#fffaf3"/><g fill="#33283d"><circle cx="66.500" cy="190.500" r="1.700"/><circle cx="74.500" cy="198.500" r="1.700"/><circle cx="70.500" cy="194.500" r="1.700"/></g></g><g><path d="M244 184h18l-2 18h-14z" fill="#fffaf3"/><ellipse cx="253" cy="184" rx="9" ry="2.500" fill="#8d5b4c"/></g>');
  S.cafe = wrap("Two people talking over coffee at a window table in a café",
    '<rect width="320" height="232" fill="url(#gCafe)"/><rect x="72" y="18" width="176" height="122" rx="10" fill="#8f5a41"/><rect x="79" y="25" width="162" height="108" rx="5" fill="url(#gDay)"/><path d="M79 112q44-24 84-6 40-20 78 2v25H79z" fill="url(#gHill)"/><path d="M160 25v108" stroke="#8f5a41" stroke-width="6"/>' +
    '<path d="M66 12h188l8 26q-12 9-25 0-12 9-25 0-12 9-26 0-13 9-26 0-13 9-26 0-12 9-25 0-13 9-25 0-12 9-26 0z" fill="#fffaf3"/><path d="M93 12h27l-3 26q-12 9-24 0zM147 12h26v26q-13 9-26 0zM200 12h27l8 26q-12 9-24 0z" fill="#c4606a" opacity=".85"/>' +
    '<path d="M28 0v46" stroke="#4a3a5e" stroke-width="2.200"/><path d="M10 64q2-20 18-20t18 20z" fill="#5f8f78"/><path d="M292 0v46" stroke="#4a3a5e" stroke-width="2.200"/><path d="M274 64q2-20 18-20t18 20z" fill="#5f8f78"/><circle class="flicker" cx="28" cy="72" r="46" fill="url(#gGlow)" opacity=".7"/><circle class="flicker" cx="292" cy="72" r="46" fill="url(#gGlow)" opacity=".7"/>' +
    P(84, 148, 1, mix(A, { laugh: 1, top: "#5f8f78" })) + P(236, 148, 1, mix(B, { glasses: 1, top: "#8f7fae", flip: 1 })) +
    '<ellipse cx="160" cy="212" rx="150" ry="34" fill="#8f5a41"/><ellipse cx="160" cy="206" rx="150" ry="34" fill="url(#gWood)"/><g transform="translate(88 184)"><ellipse cx="11" cy="22" rx="19" ry="4" fill="#f3e4d2"/><path d="M0 4h22v8q0 9-9 9H9Q0 21 0 12z" fill="#fffaf3"/><path d="M22 7q8 0 7 6t-9 4" stroke="#fffaf3" stroke-width="3" fill="none"/><ellipse cx="11" cy="4" rx="11" ry="3" fill="#8d5b4c"/><path class="steam" d="M7-4q-5-6 0-11t0-9M15-4q-5-6 0-11t0-9" stroke="#fff" stroke-width="2.200" stroke-linecap="round" fill="none"/></g><g transform="translate(204 184)"><ellipse cx="11" cy="22" rx="19" ry="4" fill="#fffaf3"/><path d="M0 4h22v8q0 9-9 9H9Q0 21 0 12z" fill="#c4606a"/><path d="M22 7q8 0 7 6t-9 4" stroke="#c4606a" stroke-width="3" fill="none"/><ellipse cx="11" cy="4" rx="11" ry="3" fill="#8d5b4c"/><path class="steam" d="M7-4q-5-6 0-11t0-9M15-4q-5-6 0-11t0-9" stroke="#fff" stroke-width="2.200" stroke-linecap="round" fill="none"/></g><path d="M151 200l3-26h12l3 26q-9 5-18 0z" fill="#7ba5a0"/><path d="M160 176q-2-14-11-20M160 176q1-18 9-24M160 176v-26" stroke="#5f8f78" stroke-width="2.200" fill="none"/><g fill="#d98d80"><circle cx="148" cy="154" r="5.500"/><circle cx="170" cy="150" r="5.500"/></g><circle cx="160" cy="146" r="6" fill="#e6b25f"/>');
  S.counter = wrap("A café counter with fresh bakes, plants and a steaming cup",
    '<rect width="320" height="232" fill="url(#gRoom)"/><circle class="flicker" cx="160" cy="70" r="110" fill="url(#gGlow)" opacity=".7"/><rect x="22" y="22" width="112" height="76" rx="6" fill="#4a3a5e"/><g stroke="#fff1e0" stroke-width="2.600" stroke-linecap="round" opacity=".85"><path d="M36 40h40M36 54h62M36 68h52M36 82h58"/><path d="M114 40h8M114 54h8M114 68h8M114 82h8" stroke="#e6b25f"/></g>' +
    '<path d="M166 52h134v7H166zM166 98h134v7H166z" fill="#a66a4f"/><g><rect x="176" y="30" width="14" height="22" rx="3" fill="#83ab93"/><rect x="196" y="26" width="14" height="26" rx="3" fill="#d98d80"/><rect x="216" y="32" width="14" height="20" rx="3" fill="#e6b25f"/><path d="M256 52l-3-14h22l-3 14z" fill="#fffaf3"/><path d="M264 38c-14-14-2-24-1-26 12 8 12 16 4 26 10-12 20-8 22-8-2 8-14 12-22 8-10 2-20-2-24-8 10-2 18 2 21 8z" fill="#6f9a78"/><path d="M230 98V84h20v14z" fill="#fffaf3"/><path d="M250 88q6 0 5 4t-6 3" stroke="#fffaf3" stroke-width="2" fill="none"/><path d="M262 98q0-14 13-14t13 14z" fill="#b96f8b"/></g>' +
    '<path d="M0 168h320v64H0z" fill="#8f5a41"/><path d="M0 160h320v16H0z" fill="url(#gWood)"/><g stroke="#7a4a36" stroke-width="2" opacity=".6"><path d="M54 178v54M108 178v54M162 178v54M216 178v54M270 178v54"/></g>' +
    '<g><path d="M34 160v-38q0-12 12-12h92q12 0 12 12v38z" fill="#fffaf3" opacity=".75"/><path d="M34 136h116" stroke="#a66a4f" stroke-width="3"/><g fill="#d99d58" stroke="#b8763c" stroke-width="1.600"><path d="M44 134q2-13 14-13t14 13q-6-5-14-5t-14 5zM80 134q2-13 14-13t14 13q-6-5-14-5t-14 5zM116 134q2-13 14-13t14 13q-6-5-14-5t-14 5z"/></g><g><path d="M46 158v-12h24v12zM82 158v-12h24v12z" fill="#8d5b4c"/><path d="M46 146h24v4H46zM82 146h24v4H82z" fill="#f9dcd6"/><circle cx="58" cy="143" r="3" fill="#c4606a"/><circle cx="94" cy="143" r="3" fill="#c4606a"/><path d="M118 158l3-11h18l3 11z" fill="#e6b25f"/><path d="M117 148q2-9 13-9t13 9z" fill="#8d5b4c"/></g><path d="M34 160v-38q0-12 12-12h92q12 0 12 12v38" stroke="#a66a4f" stroke-width="3" fill="none"/></g>' +
    '<g transform="translate(186 118) scale(1.750)"><g transform="translate(0 0)"><ellipse cx="11" cy="22" rx="19" ry="4" fill="#fffaf3"/><path d="M0 4h22v8q0 9-9 9H9Q0 21 0 12z" fill="#c4606a"/><path d="M22 7q8 0 7 6t-9 4" stroke="#c4606a" stroke-width="3" fill="none"/><ellipse cx="11" cy="4" rx="11" ry="3" fill="#8d5b4c"/><path class="steam" d="M7-4q-5-6 0-11t0-9M15-4q-5-6 0-11t0-9" stroke="#fff" stroke-width="2.200" stroke-linecap="round" fill="none"/></g></g><path d="M262 160l4-26h24l4 26z" fill="#83ab93"/><path d="M278 134c-12-10-8-22-4-28 8 6 10 16 4 28 4-12 14-16 22-14-2 10-10 16-22 14-10 2-18-4-20-12 8-2 16 2 20 12z" fill="#5f8f78"/>');
  S.lake = wrap("Two friends on a bench watching the sun set over a lake",
    '<rect width="320" height="232" fill="url(#gDay)"/><circle cx="206" cy="84" r="30" fill="url(#gSun)"/><path d="M0 112q50-34 104-12 60-32 116-4 50-20 100 6v40H0z" fill="url(#gHill)"/><path d="M0 120h320v66H0z" fill="#9fc0c6"/><g stroke="#fff6e2" stroke-width="3" stroke-linecap="round" opacity=".8"><path d="M182 130h48M190 142h32M176 154h58M196 166h22"/><path d="M40 138h30M86 156h26M262 146h34" opacity=".6"/></g>' +
    '<g class="sway"><path d="M60 146h44l-8 11H70z" fill="#8f5a41"/><path d="M82 146v-34l20 28z" fill="#fffaf3"/><path d="M79 146v-26l-13 22z" fill="#d98d80"/></g><path d="M130 46q6-7 12 0 6-7 12 0M252 40q5-6 10 0 5-6 10 0" stroke="#5f8f78" stroke-width="2.200" stroke-linecap="round" fill="none"/>' +
    '<path d="M0 184q160-18 320 0v48H0z" fill="url(#gHill2)"/><path d="M24 232v-118" stroke="#7d5a49" stroke-width="9"/><path d="M20 134c-30 2-34-28-18-34-4-24 26-32 36-18 20-4 28 18 14 28 4 16-12 26-32 24z" fill="url(#gHill2)"/>' +
    crowd(168, "#4a3a5e", [[144, 13, 0], [190, 14, -2]]) + '<path d="M110 178h116v8H110zM110 192h116v8H110z" fill="#a66a4f"/><path d="M120 174v48M216 174v48" stroke="#7a4a36" stroke-width="6" stroke-linecap="round"/><path d="M104 208h128v7H104z" fill="#b97a56"/>');
  S.gig = wrap("A singer with a guitar on a glowing stage, with the crowd dancing",
    '<rect width="320" height="232" fill="url(#gNight)"/><circle cx="160" cy="96" r="78" fill="url(#gSun)"/><circle cx="160" cy="96" r="100" fill="#f5ae86" opacity=".18"/><g class="flicker"><path d="M40 0l60 180h46z" fill="url(#gBeam)" opacity=".5"/><path d="M280 0l-60 180h-46z" fill="url(#gBeam)" opacity=".5"/></g><g fill="#211930"><rect x="26" y="0" width="28" height="10" rx="3"/><rect x="266" y="0" width="28" height="10" rx="3"/><rect x="18" y="118" width="38" height="56" rx="4"/><rect x="264" y="118" width="38" height="56" rx="4"/></g><g fill="#6f5d8a"><circle cx="37" cy="134" r="9"/><circle cx="37" cy="157" r="11"/><circle cx="283" cy="134" r="9"/><circle cx="283" cy="157" r="11"/></g>' +
    '<path d="M0 172h320v60H0z" fill="#4a2f4e"/><path d="M0 172h320v5H0z" fill="#e9a78a"/>' +
    '<g class="sway"><path d="M152 130l-12 44M166 130l14 44" stroke="#33283d" stroke-width="13" stroke-linecap="round"/><path d="M134 174h14M174 174h14" stroke="#fff4e6" stroke-width="7" stroke-linecap="round"/><path d="M142 78c10-7 26-7 36 0 5 20 5 38 2 56h-40c-3-18-3-36 2-56z" fill="url(#gCoat)"/><path d="M150 76h19l-9 24z" fill="#fffaf3"/>' +
    '<g transform="translate(160 78) scale(.72)"><g fill="#2f2233"><circle cx="0" cy="-44" r="31"/></g><path d="M-8-16H8V4H-8z" fill="#8f5a41"/><path d="M-20-36c0-22 9-25 20-25s20 3 20 25c0 24-9 30-20 30s-20-6-20-30z" fill="#a56a4c"/><path d="M-21-34c-2-38 44-38 42 0-8-9-34-9-42 0z" fill="#2f2233"/><path d="M-17-36h15v8q-7 6-15 0zM2-36h15v8q-8 6-15 0zM-2-34h4" fill="#33283d" stroke="#33283d" stroke-width="2"/><ellipse cx="0" cy="-16" rx="6" ry="6.500" fill="#5f2636"/></g>' +
    '<path d="M144 86l-18 22 24 14" stroke="#8f3f5a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M177 86l20 14 12-8" stroke="#8f3f5a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/><g transform="rotate(-18 164 116)"><path d="M132 116c0-14 14-18 22-11 6 5 10 3 14 0 5 4 5 18 0 22-4-3-8-5-14 0-8 8-22 3-22-11z" fill="#e6b25f"/><circle cx="151" cy="116" r="5.500" fill="#5a3b36"/><path d="M166 113h56v5h-56z" fill="#5a3b36"/><path d="M220 110h12v11h-12z" fill="#33283d"/></g><circle cx="151" cy="121" r="5" fill="#a56a4c"/><circle cx="211" cy="92" r="5" fill="#a56a4c"/></g>' +
    '<path d="M176 64l14 110" stroke="#211930" stroke-width="2.500"/><ellipse cx="174" cy="64" rx="5" ry="6.500" fill="#33283d"/>' +
    crowd(214, "#2a2039", [[18, 14, 0, 1], [62, 13, 6], [108, 14, 2, 1], [154, 13, 8], [200, 14, 2], [246, 13, 4, 1], [296, 14, 0]]) + '<g fill="#fff3d6"><rect x="214" y="172" width="9" height="14" rx="2"/></g><path d="M218 206v-18" stroke="#2a2039" stroke-width="7" stroke-linecap="round"/>');
  S.standup = wrap("A comedian telling jokes at an open mic while the audience laughs",
    '<rect width="320" height="232" fill="url(#gWall)"/><g stroke="#b98570" stroke-width="1.600" stroke-linecap="round" opacity=".55"><path d="M78 34h26M92 34v9M118 62h30M134 54v8M70 92h22M196 30h28M210 30v9M228 74h22M236 66v8M92 124h20M214 112h26M226 112v9"/></g><circle class="flicker" cx="178" cy="96" r="76" fill="#fffaf0" opacity=".85"/>' +
    '<path d="M0 170h320v34H0z" fill="url(#gWood)"/><path d="M0 182h320M40 170v12M120 182v22M196 170v12M262 182v22" stroke="#a66a4f" stroke-width="1.500" opacity=".5"/><ellipse cx="178" cy="184" rx="74" ry="11" fill="#fff6dd" opacity=".85"/>' +
    '<g transform="translate(-4 -6)"><rect x="76" y="46" width="78" height="46" rx="8" transform="rotate(-5 115 69)" fill="#5a3a58"/><g transform="rotate(-5 115 69)" fill="#ffe3a8" font-family="Bricolage, sans-serif" font-weight="800" font-size="17" text-anchor="middle"><text x="115" y="66">OPEN</text><text x="115" y="84">MIC</text></g></g>' +
    /* stool with a glass of water */
    '<path d="M226 138l-6 48M244 138l6 48M222 168h26" stroke="#4f7a80" stroke-width="3.500" stroke-linecap="round"/><ellipse cx="235" cy="137" rx="17" ry="4.500" fill="#33283d"/><path d="M230 120h10l-1.500 15h-7z" fill="#fff" opacity=".85"/><path d="M230.600 126h8.800l-.900 9h-7z" fill="#a9c9d6"/>' +
    /* comic, full figure, mid-joke */
    '<g class="sway"><path d="M170 128l-9 54M184 128l11 54" stroke="#4f6d86" stroke-width="13" stroke-linecap="round"/><path d="M152 184h13M193 184h13" stroke="#33283d" stroke-width="7.500" stroke-linecap="round"/><path d="M160 82c10-7 24-7 34 0 4 18 5 36 3 52h-40c-2-16-1-34 3-52z" fill="#fffaf3"/><path d="M160 82c-5 16-6 34-5 54l12 1 3-58zM194 82c5 16 6 34 5 54l-12 1-3-58z" fill="url(#gCoat)"/>' +
    '<g transform="translate(177 82) scale(.7)"><g fill="#3b2b40">' + HAIR_BACK.bob + '</g><path d="M-8-16H8V4H-8z" fill="#c98d66"/><path d="M-20-36c0-22 9-25 20-25s20 3 20 25c0 24-9 30-20 30s-20-6-20-30z" fill="#d59c78"/><g fill="#3b2b40">' + HAIR.bob + '</g><path d="M-13-31c2-4 7-4 9 0M4-31c2-4 7-4 9 0" stroke="#33283d" stroke-width="2.200" stroke-linecap="round" fill="none"/><path d="M-8-21H8c0 9-4 12-8 12s-8-3-8-12z" fill="#7c3340"/><path d="M-6-21H6v3H-6z" fill="#fff"/></g>' +
    '<path d="M162 88l-18 16 13-29" stroke="#b0546a" stroke-width="9.500" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="158" cy="73" r="5" fill="#d59c78"/><path d="M158 73l7-7" stroke="#33283d" stroke-width="4" stroke-linecap="round"/><circle cx="167" cy="64" r="4.500" fill="#5a4a66"/><path d="M193 88l22 8 14-18" stroke="#b0546a" stroke-width="9.500" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="230" cy="76" r="5" fill="#d59c78"/></g>' +
    /* curtains */
    '<path d="M0 0h66c-2 58-18 88-48 104 16 20 20 50 20 76H0z" fill="url(#gCurtain)"/><path d="M0 0h26c0 60-6 110-12 180H0zM44 0h12c-4 48-18 76-38 90 14-24 24-50 26-90z" fill="url(#gCurtain2)" opacity=".75"/><path d="M320 0h-56c2 58 16 88 42 104-14 20-18 50-18 76h32z" fill="url(#gCurtain)"/><path d="M320 0h-24c0 60 6 110 12 180h12zM278 0h10c4 48 14 70 28 88-20-18-34-46-38-88z" fill="url(#gCurtain2)" opacity=".75"/><path d="M0 0h320v9q-16 11-32 0-16 11-32 0-16 11-32 0-16 11-32 0-16 11-32 0-16 11-32 0-16 11-32 0-16 11-32 0-16 11-32 0-16 11-32 0z" fill="#8a4059"/>' +
    '<path d="M0 204h320v28H0z" fill="#2e2440"/>' + crowd(218, "#2e2440", [[22, 13], [66, 14, 5], [112, 13, 1], [158, 14, 7], [206, 13, 2, 1], [252, 14, 5], [298, 13, 1]]));
  S.surprise = wrap("Pip's hat with cards and tickets bursting out of it",
    '<rect width="320" height="232" fill="url(#gMagic)"/><circle class="flicker" cx="160" cy="112" r="104" fill="url(#gGlow)" opacity=".75"/><ellipse cx="160" cy="214" rx="104" ry="9" fill="#33283d" opacity=".25"/>' +
    '<g class="toss"><g transform="rotate(-22 96 78)"><rect x="76" y="50" width="40" height="56" rx="6" fill="url(#pDeck)" stroke="#fffaf3" stroke-width="3"/><path d="M96 64l9 14-9 14-9-14z" fill="#fffaf3"/></g><g transform="rotate(16 218 66)"><rect x="198" y="38" width="40" height="56" rx="6" fill="#fffaf3"/><text x="218" y="78" font-family="Bricolage, sans-serif" font-weight="800" font-size="34" text-anchor="middle" fill="#b5596a">?</text></g><g transform="rotate(-5 158 48)"><path d="M130 32h56v10a7 7 0 0 0 0 14v10h-56V56a7 7 0 0 0 0-14z" fill="#ffe3a8"/><path d="M170 34v30" stroke="#c9788a" stroke-width="2" stroke-dasharray="4 4"/><path d="M147 41l2.500 5.500 6 .700-4.500 4 1.200 6-5.200-3-5.200 3 1.200-6-4.500-4 6-.700z" fill="#c9788a"/></g></g>' +
    '<g fill="#fffaf3"><path d="M60 128l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM262 116l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM190 92l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM122 112l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>' +
    '<path d="M102 146c2 24 4 44 12 58 10 12 82 12 92 0 8-14 10-34 12-58z" fill="url(#pHat)"/><path d="M102 146l2 20q56 14 112 0l2-20z" fill="#2f3f5a"/><ellipse cx="160" cy="144" rx="92" ry="15" fill="url(#pHat)"/><ellipse cx="160" cy="142" rx="60" ry="8.500" fill="#1c1527"/><path d="M68 144c10-12 50-15 92-15s82 3 92 15c-20-7-50-9-92-9s-72 2-92 9z" fill="#e0c8a4" opacity=".6"/>');

  S.dinner = wrap("Two people sharing a candle-lit dinner by a window at dusk",
    '    <defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b3a63"/><stop offset=".5" stop-color="#a4637f"/><stop offset="1" stop-color="#f0b48f"/></linearGradient><linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6d4a66"/><stop offset="1" stop-color="#3f3050"/></linearGradient><linearGradient id="cloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1e0"/><stop offset="1" stop-color="#e3bfae"/></linearGradient><linearGradient id="dress" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9826b"/><stop offset="1" stop-color="#a94f5f"/></linearGradient><linearGradient id="shirt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fb3ae"/><stop offset="1" stop-color="#4f7a80"/></linearGradient><radialGradient id="candle"><stop offset="0" stop-color="#ffe3a8" stop-opacity=".95"/><stop offset=".45" stop-color="#ffc98a" stop-opacity=".38"/><stop offset="1" stop-color="#ffb787" stop-opacity="0"/></radialGradient></defs><rect width="320" height="232" fill="url(#wall)"/><path d="M74 172V92a86 78 0 0 1 172 0v80z" fill="#8a5f74"/><path d="M82 172V94a78 70 0 0 1 156 0v78z" fill="url(#dusk)"/><path d="M199 55a12 12 0 1 0 11 17 11 11 0 0 1-11-17z" fill="#ffeccb"/><path d="M110 58h1.500v1.500h-1.500zM137 43h2v2h-2zM163 60h1.500v1.500h-1.500zM122 84h1.500v1.500h-1.500zM216 92h1.500v1.500h-1.500z" fill="#fff1d8"/><path d="M82 172v-34h17v-14h16v22h14v-30h19v24h15v-13h20v21h14v-31h17v22h10v33z" fill="#5b4168" opacity=".8"/><path d="M103 130h3v4h-3zM134 124h3v4h-3zM140 132h3v4h-3zM178 134h3v4h-3zM203 126h3v4h-3zM209 136h3v4h-3z" fill="#ffd99a"/><path d="M160 24v148" stroke="#8a5f74" stroke-width="4"/><path d="M0 18q42 30 80 8 40 26 80 0 42 26 82 0 38 20 78-10" stroke="#2f2440" stroke-width="1.600" fill="none"/><g class="bulbs" fill="#ffdf9e"><circle cx="22" cy="31" r="3.600"/><circle cx="55" cy="36" r="3.600"/><circle cx="104" cy="37" r="3.600"/><circle cx="136" cy="36" r="3.600"/><circle cx="186" cy="36" r="3.600"/><circle cx="218" cy="36" r="3.600"/><circle cx="264" cy="33" r="3.600"/><circle cx="296" cy="26" r="3.600"/></g><g class="lean-r"><path d="M58 92q-22 4-25 34-3 34 8 58l42-6q10-24 8-50-2-32-33-36z" fill="#2f2233"/><path d="M34 232q-4-54 24-66 14-5 30 0 27 10 31 66z" fill="url(#dress)"/><path d="M65 148h20v15q-9 11-20 2z" fill="#a9694b"/><path d="M62 163q12 10 27 0l2 5q-15 13-31 1z" fill="#a9694b"/><path d="M54 121q0-25 22-26 23 1 23 26 0 31-22 33-22-1-23-33z" fill="#c07f5c"/><path d="M51 127q-3-34 25-36 24 1 26 30-20-4-29-18-5 15-22 24z" fill="#3b2b40"/><path d="M71 125q4 4 9 0M88 124q4 4 8-1" stroke="#33283d" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M78 138q7 6 14-1" stroke="#7c3340" stroke-width="2.200" stroke-linecap="round" fill="none"/><ellipse cx="69" cy="133" rx="5.500" ry="3.500" fill="#d9745f" opacity=".5"/><circle cx="54" cy="141" r="2.600" fill="#ffd99a"/><path d="M104 190q10 4 22 1" stroke="#c07f5c" stroke-width="11" stroke-linecap="round"/></g><g class="lean-l"><path d="M200 232q3-58 33-67 12-4 28 1 26 9 28 66z" fill="url(#shirt)"/><path d="M235 146h20v18q-11 10-20-1z" fill="#d59c78"/><path d="M232 163l13 11 13-11 5 6-18 16-18-16z" fill="#d9ebe4"/><path d="M220 118q0-26 24-27 24 1 23 28-1 33-24 35-22-2-23-36z" fill="#ecb993"/><path d="M220 128q1 28 23 30 23-2 24-30-5 7-9 8-14-5-28 0-6-2-10-8z" fill="#5a3b36"/><path d="M216 120q-8-14 3-22 2-14 18-13 14-8 24 3 14 2 11 17 4 9-5 17 0-15-9-19-14 5-27-1-11 3-15 18z" fill="#5a3b36"/><path d="M225 122q4-4 8 0M241 122q5-4 9 0" stroke="#33283d" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M229 139q7 7 14 0" stroke="#fff1e0" stroke-width="2.600" stroke-linecap="round" fill="none"/><ellipse cx="253" cy="130" rx="5.500" ry="3.500" fill="#dd8268" opacity=".5"/><path d="M214 190q-10 4-22 1" stroke="#ecb993" stroke-width="11" stroke-linecap="round"/></g><path d="M60 196q100-18 200 0l16 36H44z" fill="url(#cloth)"/><path d="M60 196q100-18 200 0-100 14-200 0z" fill="#fff8ec"/><circle class="flicker" cx="160" cy="160" r="74" fill="url(#candle)"/><path d="M154 166h12v28q-6 3-12 0z" fill="#fff3e2"/><path class="flame" d="M160 146q8 10 4 17-4 4-8 0-4-7 4-17z" fill="#ffb454"/><path d="M160 154q4 5 2 9-2 2-4 0-2-4 2-9z" fill="#fff0c4"/><ellipse cx="160" cy="195" rx="13" ry="3.500" fill="#c98f78"/><g fill="#fff" fill-opacity=".55"><path d="M127 168h15q1 14-6.500 15t-8.500-15zM178 168h15q-1 14-8.500 15t-6.500-15z"/><path d="M133.500 182h2v12h-2zM184.500 182h2v12h-2zM129 193h11v2h-11zM180 193h11v2h-11z"/></g><path d="M127.500 174h14q-1 8-6.500 8.500t-7.500-8.500zM178.500 174h14q-2 8-7.500 8.500t-6.500-8.500z" fill="#9c3f57"/><ellipse cx="104" cy="199" rx="21" ry="5" fill="#fff"/><ellipse cx="104" cy="198" rx="12" ry="2.800" fill="#e8b48c"/><ellipse cx="216" cy="199" rx="21" ry="5" fill="#fff"/><ellipse cx="216" cy="198" rx="12" ry="2.800" fill="#a9bf8f"/>  ');

  S.oops = wrap("Pip holding a plug that came out of the wall",
    '<rect width="320" height="232" fill="url(#gRoom)"/><path d="M0 196h320v36H0z" fill="#b9a3c4"/><rect x="24" y="118" width="40" height="46" rx="8" fill="#fffaf3"/><g fill="#6b5a78"><circle cx="37" cy="141" r="4"/><circle cx="51" cy="141" r="4"/></g><path d="M74 132l10-8M76 144h13M74 156l10 8" stroke="#f0a35c" stroke-width="3.500" stroke-linecap="round"/>' +
    '<g class="sway"><path d="M196 34c4-16 28-20 36-6 16-4 28 8 24 22-2 8-10 12-18 12h-46c-22 0-22-26 4-28z" fill="#8d9cb8"/><path class="rain" d="M200 72l-4 10M218 70l-4 10M236 72l-4 10" stroke="#8d9cb8" stroke-width="3" stroke-linecap="round"/></g>' +
    '<path d="M128 232q-2-52 44-58 48 6 50 58z" fill="url(#pSuit)"/><path d="M158 180l16 26 16-26z" fill="#fffaf3"/>' + PIP.head(172, 182, .52) +
    '<path d="M122 168c26 2 30 52 70 50 30-2 44-10 128-6" stroke="#4a3a5e" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M132 216c-18-6-26-22-24-38l18-4c2 10 8 18 18 24z" fill="url(#pSleeve)"/><rect x="98" y="152" width="28" height="26" rx="7" fill="#4a3a5e"/><path d="M98 158H86M98 171H86" stroke="#4a3a5e" stroke-width="4.500" stroke-linecap="round"/><path d="M106 176c-8-6-6-16 4-17 10 0 16 6 15 13-1 8-12 9-19 4z" fill="#edceb3"/>');

  /* fronts: 200x150, anything important stays near the middle */
  var FRONT = {
  fried: '<path d="M131 15a18 18 0 1 0 16 26 16 16 0 0 1-16-26z" fill="#fff6dd"/><path d="M0 150v-34q30-16 62-4 34-22 72-2 34-12 66 4v36z" fill="#dfeaf0"/><g transform="translate(30 6)"><path d="M42 104q-19 0-19-15 0-14 16-15 4-20 25-20 18 0 24 16 20-3 22 14 0 20-20 20z" fill="#fffaf3"/><path d="M56 84q4 4 9 0M78 84q4 4 9 0M66 93q5 3 10 0" stroke="#33283d" stroke-width="2" stroke-linecap="round" fill="none"/></g><path d="M74 50h9l-9 10h9M60 32h7l-7 8h7" stroke="#57718c" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M0 150v-18q42-16 88-2 54-18 112 2v18z" fill="#fffaf3" opacity=".75"/>',
      cozy: '<path d="M0 150V96q50-20 100-8t100-10v72z" fill="#e6d9ef"/><path d="M0 150v-36q60-16 110-2 46 10 90-8v46z" fill="#b7a5d3"/><path d="M0 128q56-14 108-1 50 10 92-8M0 141q56-14 108-1 50 10 92-8" stroke="#d8cae8" stroke-width="3" stroke-dasharray="7 7" fill="none"/><path d="M71 62h56v34q0 20-19 20H90q-19 0-19-20z" fill="#fffaf3"/><path d="M127 71h8q12 0 12 12t-12 13h-8" stroke="#fffaf3" stroke-width="7" fill="none"/><ellipse cx="99" cy="63" rx="28" ry="6" fill="#8d5b4c"/><path d="M71 86h56v9H71z" fill="#d98d80"/><path d="M89 50q-8-9 0-17t0-16M108 50q-8-9 0-17t0-16" stroke="#fffaf3" stroke-width="3.500" stroke-linecap="round" fill="none" opacity=".9"/>',
      grass: '<circle cx="134" cy="38" r="17" fill="#f9d79b"/><path d="M0 150V92q44-34 92-10 50-32 108-2v70z" fill="#a9c79d"/><path d="M0 150v-34q60-32 116-6 46-14 84 2v38z" fill="#7ba588"/><g transform="translate(17 0)"><path d="M60 118V74" stroke="#8a6450" stroke-width="7" stroke-linecap="round"/><path d="M60 94q-35 2-33-24 2-17 16-18 4-21 22-19 18 2 19 20 15 5 12 22-5 20-36 19z" fill="#5f8f78"/><path d="M60 94q22-2 24-20 1-20-14-30 18 2 20 18 13 5 10 20-5 15-40 12z" fill="#4c7a69" opacity=".7"/></g><path d="M104 150q24-12 16-24t16-20" stroke="#f3ecd2" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M110 22q4-5 8 0 4-5 8 0M134 70q4-5 8 0 4-5 8 0" stroke="#4c7a69" stroke-width="2.200" stroke-linecap="round" fill="none"/>',
      squad: '<ellipse cx="100" cy="122" rx="86" ry="21" fill="#b87a54"/><ellipse cx="100" cy="116" rx="86" ry="21" fill="#e2ae7a"/><g transform="translate(22 20) scale(.8)"><g transform="rotate(-7 88 96)"><rect x="48" y="78" width="66" height="38" rx="5" fill="#fffaf3"/><path d="M55 85h12v11H55zM79 85h12v11H79zM67 96h12v12H67zM91 96h12v12H91z" fill="#7ba5a0"/></g><path d="M127 78q0-9 8-9t8 9q10 2 8 8l-6 2 5 16h-12l-3-8-3 8h-12l5-16-6-2q-2-6 8-8z" fill="#c4606a"/><path d="M76 59q0-8 7-8t7 8q9 2 7 7l-5 2 4 14H85l-2-7-3 7H69l5-14-5-2q-2-5 7-7z" fill="#5d7f98"/><g transform="rotate(12 154 108)"><rect x="145" y="99" width="20" height="20" rx="4" fill="#fffaf3"/><circle cx="151" cy="105" r="2" fill="#33283d"/><circle cx="159" cy="113" r="2" fill="#33283d"/><circle cx="155" cy="109" r="2" fill="#33283d"/></g></g><path d="M30 30q20 16 40 0t40 0 40 0 40 0" stroke="#fffaf3" stroke-width="2" fill="none" opacity=".8"/><path d="M44 35l8 13 7-12zM84 24l8 13 7-12zM124 35l8 13 7-12zM164 24l8 13 7-12z" fill="#d98d6c"/>',
      date: '<circle cx="100" cy="74" r="62" fill="#ffd9a6" opacity=".28"/><circle cx="100" cy="74" r="40" fill="#ffd9a6" opacity=".32"/><path d="M0 150v-24q100-22 200 0v24z" fill="#fff1e2"/><path d="M93 72h14v48q-7 4-14 0z" fill="#fffaf3"/><path d="M100 40q14 17 7 28-7 7-14 0-7-11 7-28z" fill="#f5a65b"/><path d="M100 53q6 8 3 14-3 3-6 0-3-6 3-14z" fill="#fff0c4"/><g transform="rotate(-9 58 90)"><path d="M43 56h30q2 30-15 32T43 56z" fill="#fffaf3" opacity=".6"/><path d="M44 68h28q-2 18-14 19T44 68z" fill="#a8435c"/><path d="M56.500 87h3v27h-3zM48 113h20v3.500H48z" fill="#fffaf3" opacity=".85"/></g><g transform="rotate(9 142 90)"><path d="M127 56h30q2 30-15 32t-15-32z" fill="#fffaf3" opacity=".6"/><path d="M128 68h28q-2 18-14 19t-14-19z" fill="#a8435c"/><path d="M140.500 87h3v27h-3zM132 113h20v3.500h-20z" fill="#fffaf3" opacity=".85"/></g>',
    main: '<rect width="200" height="150" fill="url(#gShow)"/><circle cx="112" cy="70" r="50" fill="url(#gSun)" opacity=".75"/><circle cx="112" cy="70" r="64" fill="#fbe3c4" opacity=".16"/>' +
      '<path d="M0 150V92h13V78h15v20h9V66h4v-8h3v8h10v34h9V84h16v66zM200 150V88h-12V72h-15v22h-9V62h-13v36h-11V86h-14v64z" fill="#8d6583" opacity=".5"/><path d="M0 150v-34h20v-14h16v18h24v30zM200 150v-36h-16v-14h-17v22h-22v28z" fill="#664a6d" opacity=".6"/>' +
      '<g fill="#ffe3b0" opacity=".7"><path d="M8 110h3v4H8zM24 108h3v4h-3zM29 116h3v4h-3zM172 106h3v4h-3zM177 114h3v4h-3zM191 120h3v4h-3z"/></g>' + PIP.hatTip(41, 25, .365)
  };
  return { defs: defs, S: S, FRONT: FRONT };
})();

/* Stages 0 to 2: a tired office, a hammer, and a burst of colour. Three taps on the laptop.
   The scene is drawn in full colour; CSS greys it out until it breaks (see office.css).
   Office(play, onDone) returns { start, stop }. */
function Office(play, onDone) {
  "use strict";
  /* Other headline options, if you fancy a change:
       "Long week? Let's fix that."
       "Tabs open, brain fried. Let's find you a plan." */
  var LINES = ["You look like you need a weekend.", "Ooh. That felt good.", "One more. You've earned it.", "Weekend: unlocked."];
  var NOTES = ["Can't break the real one. This one's free.", "Two more taps.", "Give it everything.", "Now let's find you a plan."];
  var IMPACT = 130, HOLD = 950;          // ms: hammer lands / enjoy the colour before moving on
  var $ = function (id) { return document.getElementById(id); };
  var office = $("office"), laptop = $("laptop"), line = $("office-line"), note = $("office-note"), glow = $("glow");
  var taps = 0, busy = false, timer = null;

  function calm() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

  $("office-back").innerHTML = backdrop();
  $("office-front").innerHTML = hammer();

  function show() {
    office.setAttribute("data-taps", taps);
    office.classList.toggle("is-broken", taps === 3);
    line.textContent = LINES[taps];
    note.textContent = NOTES[taps];
  }

  function tap() {
    if (taps >= 3 || busy) return;
    busy = true;
    office.classList.add("is-awake");
    swing();
    timer = setTimeout(function () {                 // the hammer lands
      busy = false;
      taps += 1;
      show();
      $("office-status").textContent = LINES[taps] + " " + (taps < 3 ? taps + " of 3 taps." : "The laptop is in pieces.");
      play("hit" + taps);
      buzz([15, 25, [40, 30, 60]][taps - 1]);
      if (taps === 3) {
        play("burst");
        timer = setTimeout(grow, calm() ? 700 : HOLD);
      }
    }, calm() ? 0 : IMPACT);
  }
  function swing() {
    var arm = $("swing");
    if (calm() || !arm.animate) return;
    arm.animate([
      { transform: "rotate(-64deg)", easing: "cubic-bezier(.6,0,.9,.5)" },
      { transform: "rotate(0deg)", offset: .36, easing: "ease-out" },
      { transform: "rotate(-5deg)", offset: .5, easing: "ease-in-out" },
      { transform: "rotate(-64deg)" }
    ], { duration: IMPACT / .36 });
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
  /* the glowing screen expands until it is the whole page */
  function grow() {
    var r = $("screen").getBoundingClientRect();
    var from = "inset(" + [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left]
      .map(function (n) { return Math.max(0, Math.round(n)) + "px"; }).join(" ") + " round 8px)";
    glow.hidden = false;
    play("whoosh");
    animateGlow(calm() ? [{ opacity: 0 }, { opacity: 1 }] : [{ clipPath: from }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], calm() ? 150 : 450, function () {
      onDone();
      animateGlow([{ opacity: 1 }, { opacity: 0 }], calm() ? 150 : 300, clearGlow);
    });
  }

  laptop.addEventListener("click", tap);
  laptop.addEventListener("keydown", function (e) { if (e.repeat) e.preventDefault(); });   // holding Enter is one tap

  /* ---------- the drawing: 600 x 500, desk edge at y = 330 ---------- */
  function backdrop() {
    var rain = "", i;
    for (i = 0; i < 16; i++) rain += "M" + (52 + (i * 37) % 130) + " " + (52 + (i * 53) % 130) + "l-5 14";
    return '<svg viewBox="0 0 600 500" aria-hidden="true" focusable="false"><defs>' +
      '<linearGradient id="oSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9db4d6"/><stop offset="1" stop-color="#f6cda6"/></linearGradient>' +
      '<linearGradient id="oDesk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dba77e"/><stop offset="1" stop-color="#c58a66"/></linearGradient>' +
      '<linearGradient id="oLid" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6b7d99"/><stop offset="1" stop-color="#3a4a65"/></linearGradient>' +
      '<linearGradient id="oBase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9c3d3"/><stop offset="1" stop-color="#8290a8"/></linearGradient>' +
      '<linearGradient id="oMug" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9a08a"/><stop offset="1" stop-color="#b8606a"/></linearGradient></defs>' +
      /* window on a wet city */
      '<rect x="36" y="34" width="168" height="190" rx="8" fill="#fffaf3"/><rect x="46" y="44" width="148" height="170" rx="4" fill="url(#oSky)"/><circle class="o-sun" cx="150" cy="96" r="24" fill="#ffe1a6"/>' +
      '<path d="M46 214v-58h20v-18h22v30h14v-46h24v34h12v-22h20v40h14v-20h22v60z" fill="#7f86a8" opacity=".75"/><path d="M74 150h5v6h-5zM74 164h5v6h-5zM110 136h5v6h-5zM110 152h5v6h-5zM148 146h5v6h-5z" fill="#ffe3b0"/>' +
      '<path class="o-rain" d="' + rain + '" stroke="#eef3f8" stroke-width="2" stroke-linecap="round" opacity=".75"/><path d="M120 44v170M46 128h148" stroke="#fffaf3" stroke-width="6"/><rect x="28" y="220" width="184" height="12" rx="4" fill="#f1e2d0"/>' +
      /* clock and shelf */
      '<circle cx="268" cy="84" r="27" fill="#fffaf3" stroke="#4a5a76" stroke-width="5"/><path d="M268 84l-8-14M268 84l-1 12" stroke="#33283d" stroke-width="3.500" stroke-linecap="round"/><path d="M268 63v3M268 102v3M247 84h3M286 84h3" stroke="#a99c96" stroke-width="2" stroke-linecap="round"/>' +
      /* the sign: FRIDAY, and it flips to WEEKEND when the laptop gives up */
      '<g id="sign"><path d="M462 48l38-34 38 34" stroke="#8b7f78" stroke-width="2.500" fill="none"/><circle cx="500" cy="13" r="4" fill="#5a4a66"/><g class="side-a"><rect x="440" y="46" width="120" height="58" rx="8" fill="#c4606a"/><rect x="446" y="52" width="108" height="46" rx="5" fill="none" stroke="#f3c6bf" stroke-width="1.800"/><text x="500" y="82" text-anchor="middle" font-family="Bricolage, sans-serif" font-weight="800" font-size="22" fill="#fff6ee">FRIDAY</text></g><g class="side-b"><rect x="440" y="46" width="120" height="58" rx="8" fill="#3f776f"/><rect x="446" y="52" width="108" height="46" rx="5" fill="none" stroke="#bcdcd2" stroke-width="1.800"/><text x="500" y="82" text-anchor="middle" font-family="Bricolage, sans-serif" font-weight="800" font-size="19" fill="#fff6ee">WEEKEND</text></g></g>' +
      /* Pip: the chair, then tired and awake on top of each other */
      '<path d="M34 340c-4-70 10-112 44-118h110c34 6 46 48 42 118z" fill="#5d7f88"/><path d="M50 340c-2-60 8-94 34-100" stroke="#86a5ab" stroke-width="3" stroke-linecap="round" fill="none"/>' +
      '<g class="o-tired"><g transform="translate(-14 62) scale(.84)">' + PIP.office.tired + '</g></g><g class="o-awake"><g transform="translate(-14 22) scale(.84)">' + PIP.office.awake + "</g></g>" +
      /* desk, then what's on it */
      '<path d="M-2400 330h5400v900h-5400z" fill="url(#oDesk)"/><path d="M-2400 330h5400v7h-5400z" fill="#f0c9a4"/><path d="M-60 372h130M20 444h170M380 470h220M470 410h190" stroke="#a76f4f" stroke-width="2.500" stroke-linecap="round" opacity=".35"/>' +
      '<ellipse cx="404" cy="392" rx="196" ry="13" fill="#5a3226" opacity=".28"/>' +
      '<g class="o-tiredpaw"><ellipse cx="196" cy="346" rx="30" ry="6" fill="#5a3226" opacity=".2"/><path d="M152 322c20-4 40-2 56 6l-2 20h-58z" fill="url(#pShirt)"/><path d="M204 326c14-4 28 2 28 12 0 8-8 12-30 10z" fill="#edceb3"/><path d="M218 332l10 3M216 339l12 2" stroke="#b98878" stroke-width="1.800" stroke-linecap="round"/></g>' +
      /* laptop */
      '<rect x="262" y="150" width="286" height="196" rx="13" fill="url(#oLid)"/><rect x="262" y="150" width="286" height="196" rx="13" fill="none" stroke="#9fb0c9" stroke-width="1.500" opacity=".7"/><rect x="274" y="163" width="262" height="162" rx="5" fill="#20283a"/><circle cx="405" cy="156.500" r="2" fill="#20283a"/>' +
      '<path d="M246 344h318l28 34q4 10-8 10H226q-12 0-8-10z" fill="url(#oBase)"/><path d="M262 349h286l12 16H250z" fill="#4c5b76"/><path d="M256 357h298" stroke="#8290a8" stroke-width="1.600"/><path d="M276 349v16M296 349v16M316 349v16M336 349v16M356 349v16M376 349v16M396 349v16M416 349v16M436 349v16M456 349v16M476 349v16M496 349v16M516 349v16M534 349v16" stroke="#8290a8" stroke-width="1.600"/><rect x="366" y="369" width="78" height="11" rx="3" fill="#9aa7bd"/></svg>';
  }
  /* in front of the laptop: sticky notes, mug, papers, and the hammer arm */
  function hammer() {
    return '<svg viewBox="0 0 600 500" aria-hidden="true" focusable="false">' +
      '<g class="o-fly f1"><g transform="translate(8 -14) rotate(-7 560 180)"><path d="M530 152h56v50l-8 8h-48z" fill="#ffe08a"/><path d="M586 202l-8 8v-8z" fill="#e5bd5c"/><text x="557" y="178" text-anchor="middle" font-family="Bricolage, sans-serif" font-weight="800" font-size="12" fill="#4a3a2c">by EOD</text><path d="M540 188h34M540 196h22" stroke="#b08d3f" stroke-width="2" stroke-linecap="round"/></g></g>' +
      '<g class="o-fly f2"><g transform="rotate(6 250 190)"><path d="M228 226h48v44h-48z" fill="#f3b3a6"/><path d="M236 238h30M236 247h32M236 256h20" stroke="#a5545a" stroke-width="2.400" stroke-linecap="round"/></g></g>' +
      '<ellipse cx="104" cy="446" rx="46" ry="8" fill="#5a3226" opacity=".25"/><g class="o-mug"><path d="M70 384h62v46q0 16-16 16H86q-16 0-16-16z" fill="url(#oMug)"/><path d="M132 396q22-3 22 14t-24 17" stroke="#b8606a" stroke-width="8" fill="none"/><ellipse cx="101" cy="384" rx="31" ry="7.500" fill="#f3c6b5"/><ellipse cx="101" cy="385" rx="26" ry="5.500" fill="#4a2e25"/><path d="M84 410h34M84 420h22" stroke="#fff1e0" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>' +
      '<g class="o-fly f3"><path d="M452 418l96-12 12 52-100 14z" fill="#f4eee4"/></g><g class="o-fly f4"><path d="M440 412l96 4-4 52-98-6z" fill="#fffdf8"/><path d="M452 426h62M451 436h70M450 446h46" stroke="#b9aea4" stroke-width="3" stroke-linecap="round"/></g>' +
      /* arm and hammer. The group turns around his shoulder */
      '<g class="o-awake"><g id="swing"><path d="M178 246c30-10 66-10 98 0l2 30c-34 8-68 12-98 8-16-4-16-32-2-38z" fill="url(#pShirt)"/><path d="M196 278c24 2 50 0 74-6" stroke="#c9bda9" stroke-width="2" stroke-linecap="round" fill="none"/>' +
      '<g transform="rotate(-9 290 262)"><rect x="268" y="253" width="140" height="17" rx="8" fill="#c58a5c"/><path d="M276 258h122" stroke="#ecc095" stroke-width="3" stroke-linecap="round"/><rect x="372" y="206" width="62" height="112" rx="15" fill="#c4606a"/><path d="M372 221q0-15 15-15h32q15 0 15 15v9h-62zM372 294h62v9q0 15-15 15h-32q-15 0-15-15z" fill="#8c3d52"/><rect x="380" y="236" width="9" height="50" rx="4" fill="#e79a94" opacity=".8"/></g>' +
      '<path d="M272 246c16-6 32 2 33 15 1 14-14 22-32 17z" fill="#edceb3"/><path d="M290 250c5 3 7 7 7 12M283 248c5 3 7 8 7 14" stroke="#b98878" stroke-width="1.800" stroke-linecap="round" fill="none"/></g></g></svg>';
  }

  return {
    start: function () {
      taps = 0; busy = false;
      office.classList.remove("is-awake");
      $("office-status").textContent = "";
      show();
      office.hidden = false;
    },
    stop: function () { clearGlow(); busy = false; office.hidden = true; }
  };
}

/* The feedback card and the anonymous visit counter. Both stay off until their public
   values are filled in (GOATCOUNTER_CODE and FEEDBACK_ENDPOINT in config.py).
   Nothing here identifies a visitor: no IDs, no cookies, no IP addresses. */
function Feedback(play) {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var LOCAL = /^(localhost|127\.|192\.168\.|10\.|\[::1\])/.test(location.hostname);
  var WAIT = 30000, GIVE_UP = 15000;        // ms between tries / before we say it failed
  var form = $("feedback-form"), send = $("feedback-send"), say = $("feedback-status");
  var about = {}, busy = false;

  if (CONFIG.counter && !LOCAL) {
    var s = document.createElement("script");
    s.async = true; s.src = "https://gc.zgo.at/count.js";
    s.setAttribute("data-goatcounter", "https://" + CONFIG.counter + ".goatcounter.com/count");
    document.head.appendChild(s);
  }
  if (!CONFIG.endpoint && !LOCAL) { form.hidden = true; $("feedback-link").hidden = false; return api(); }

  function sentBefore() { try { return sessionStorage.getItem("suggester-feedback") === "sent"; } catch (e) { return false; } }
  function answer(name) { var c = form.querySelector('[name="' + name + '"]:checked'); return c ? c.value : ""; }
  function thanks() {
    try { sessionStorage.setItem("suggester-feedback", "sent"); } catch (e) { /* fine: it's only to avoid doubles */ }
    form.hidden = true; $("feedback-thanks").hidden = false;
  }
  if (sentBefore()) thanks();

  form.addEventListener("change", function () { $("feedback-rest").hidden = false; say.textContent = ""; });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) return;
    var data = { city: about.city || "", mood: about.mood || "", activity: about.category || "",
      would_do: answer("would_do"), missing: answer("missing"), again: answer("again"),
      text: $("feedback-text").value.trim().slice(0, 200), name: $("feedback-name").value.trim().slice(0, 200),
      at: new Date().toISOString(), website: $("feedback-website").value };
    if (!data.would_do && !data.missing && !data.again && !data.text) { say.textContent = "Tap an answer first, then send."; return; }
    if (!CONFIG.endpoint) { say.textContent = "Test mode: this would send now, but feedback isn't connected yet."; return; }

    busy = true; send.disabled = true; say.textContent = "Sending…";
    var stop = window.AbortController ? new AbortController() : null;
    var late = setTimeout(function () { if (stop) stop.abort(); }, GIVE_UP);
    /* Google won't let another website read its reply ("no-cors"), so we can't see a "got it".
       What we can see: fetch fails if the message couldn't be delivered. No failure = sent. */
    fetch(CONFIG.endpoint, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(data), signal: stop ? stop.signal : undefined })
      .then(function () {
        thanks(); play("thanks");
        $("feedback-thanks").focus({ preventScroll: true });
      }, function () {
        say.textContent = "That didn't send, sorry. Your answers are still here. Try again in 30 seconds.";
        send.textContent = "Try again";
        setTimeout(function () { busy = false; send.disabled = false; say.textContent = "Ready when you are."; }, WAIT);
      })
      .then(function () { clearTimeout(late); });
  });

  function api() { return { context: function (c) { about = c; } }; }
  return api();
}

/* Suggester UI: one page, four stages. The picking rules live in picker.js.
   Stages follow the address bar (#moods, #plans, #ideas), so the Back button works. */
(function () {
  "use strict";
  if (typeof document === "undefined") return;

  var $ = function (id) { return document.getElementById(id); };
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MOODS = {}, ACTS = {};
  CONFIG.moods.forEach(function (m) { MOODS[m.id] = m; });
  CONFIG.activities.forEach(function (a) { ACTS[a.id] = a; });
  var MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "), DAYS = "Sun Mon Tue Wed Thu Fri Sat".split(" ");
  var LOOK = 1900;                       // ms to enjoy the back of a card before moving on
  var DATA = null, loading = true;
  var mood = null, act = null, seed = newSeed(), seenIds = [];
  var play = Sound.play, feedback = Feedback(play);
  var list = $("cards"), hero = $("hero");

  function newSeed() { var a = new Uint32Array(1); window.crypto.getRandomValues(a); return a[0] || 1; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function art(name) { return SCENES.S[name].replace(/role="img" aria-label="[^"]*"/, 'aria-hidden="true"'); }
  function smooth() { return calm ? "auto" : "smooth"; }

  /* ---------- stages ---------- */
  var stageNow = "office", BARS = { office: "#e0dcd7", moods: "#fff3e6" };
  function go(name) { if (location.hash === "#" + name) show(name); else location.hash = name; }
  function fromAddress() {
    var name = location.hash.slice(1);
    if (["moods", "plans", "ideas"].indexOf(name) < 0) name = "office";
    if (name === "ideas" && !(mood && act && city())) name = mood ? "plans" : "moods";
    if (name === "plans" && !mood) name = "moods";
    if (name !== "office" && "#" + name !== location.hash) history.replaceState(null, "", "#" + name);
    if (name === stageNow && name !== "ideas") return;
    show(name);
  }
  function show(name) {
    stageNow = name;
    dropHero();
    document.body.setAttribute("data-stage", name);
    document.body.setAttribute("data-mood", name === "office" || name === "moods" ? "" : mood.id);
    document.querySelector('meta[name="theme-color"]').content = BARS[name] || mood.a;
    $("skip-intro").hidden = name !== "office";
    $("host").hidden = name !== "moods" && name !== "plans";
    list.hidden = name !== "moods"; $("plans").hidden = name !== "plans"; $("ideas").hidden = name !== "ideas";
    if (name === "office") office.start(); else if (!$("office").hidden) office.stop();
    window.scrollTo(0, 0);
    if (name === "moods") openMoods();
    if (name === "plans") openPlans();
    if (name === "ideas") openIdeas();
  }
  var office = Office(play, function () { $("office").hidden = true; go("moods"); });

  /* ---------- stage 3: the cards ---------- */
  function front(m) {
    return '<svg class="art" viewBox="0 0 200 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + SCENES.FRONT[m.art] + '</svg><span class="txt"><span class="name">' + m.name + '</span><span class="feel">' + m.line + "</span></span>";
  }
  function buildCards() {
    CONFIG.moods.forEach(function (m) {
      var li = el("li", "card"), b = el("button", "face");
      li.setAttribute("data-mood", m.id);
      b.type = "button"; b.setAttribute("aria-label", m.name + ". " + m.line); b.innerHTML = front(m);
      b.addEventListener("click", function () { pick(m, li); });
      li.appendChild(b); list.appendChild(li);
    });
  }
  function openMoods() {
    $("title").textContent = "What's the mood?";
    $("sub").textContent = "Pip's dealing. Pick a card.";
    $("again").textContent = "Deal again";
    list.classList.remove("away");
    [].forEach.call(list.children, function (c) { c.style.visibility = ""; });
    $("title").focus({ preventScroll: true });
    deal();
  }

  /* the deal: off the deck, spin up, drop upright into place */
  var GAP = 260, FLIGHT = 640;
  function spin(sel, frames, o) { var e = $("host").querySelector(sel); if (e.animate) e.animate(frames, o); }
  function deal() {
    if (calm || !list.animate) return;
    var cards = [].slice.call(list.children), r = $("pip").getBoundingClientRect(), k = r.width / 270;
    var hx = r.left + (332 - 40) * k, hy = r.top + (296 + 44) * k;                 // where the hand lets go
    cards.forEach(function (c, i) {
      var b = c.getBoundingClientRect(), dx = hx - (b.left + b.width / 2), dy = hy - (b.top + b.height / 2), side = i % 2 ? 1 : -1;
      c.style.zIndex = 10 - i;
      c.getAnimations().forEach(function (a) { a.cancel(); });
      c.animate([
        { transform: "translate(" + dx + "px," + dy + "px) rotateZ(" + side * -400 + "deg) rotateX(50deg) scale(.14)", opacity: 0 },
        { transform: "translate(" + dx * .94 + "px," + (dy - 24) + "px) rotateZ(" + side * -330 + "deg) rotateX(48deg) scale(.22)", opacity: 1, offset: .1, easing: "cubic-bezier(.2,.6,.5,1)" },
        { transform: "translate(" + dx * .1 + "px,-70px) rotateZ(" + side * -20 + "deg) rotateX(12deg) scale(1.03)", opacity: 1, offset: .66, easing: "cubic-bezier(.6,0,.9,.6)" },
        { transform: "translate(0,7px) rotateZ(" + side * 2 + "deg) scale(1.01,.985)", offset: .88 },
        { transform: "none", opacity: 1 }
      ], { duration: FLIGHT, delay: 200 + i * GAP + GAP * .55, fill: "backwards" });
    });
    play("deal");
    var each = { duration: GAP, delay: 200, iterations: cards.length }, two = { duration: GAP * 2, delay: 200, iterations: cards.length / 2, easing: "ease-in-out" };
    spin(".p-fore", [{ transform: "none", easing: "cubic-bezier(.5,0,.8,.5)" }, { transform: "rotate(-5deg)", offset: .15 }, { transform: "rotate(142deg)", offset: .55, easing: "ease-out" }, { transform: "rotate(150deg)", offset: .65 }, { transform: "none" }], each);
    spin(".p-held", [{ opacity: 1 }, { opacity: 1, offset: .52 }, { opacity: 0, offset: .56 }, { opacity: 0, offset: .97 }, { opacity: 1 }], each);
    spin(".p-head", [{ transform: "none" }, { transform: "rotate(3deg) translateY(2px)", offset: .5 }, { transform: "none" }], two);
    spin(".p-earR", [{ transform: "none" }, { transform: "rotate(5deg)" }, { transform: "none" }], two);
  }

  /* one click: the card flips, zooms up, shows its scene, then moves on by itself */
  var timer = null, next = null;
  function dropHero() {
    clearTimeout(timer); next = null;
    hero.hidden = true; hero.classList.remove("leaving"); hero.textContent = "";
  }
  function pick(m, li) {
    if (!hero.hidden) return;
    mood = m; act = null;
    play("flip"); buzz(10);
    [].forEach.call(list.children, function (c) { c.getAnimations().forEach(function (a) { a.finish(); }); });
    var b = li.getBoundingClientRect();
    hero.setAttribute("data-mood", m.id);
    hero.innerHTML = '<div class="big"><div class="turn"><div class="face side" aria-hidden="true">' + front(m) + '</div><div class="face side rear">' + SCENES.S[m.back] +
      '<div class="txt"><h2>' + m.name + '</h2><span class="label">Good for</span><p>' + m.good_for + "</p></div></div></div></div>";
    hero.hidden = false;
    var big = hero.firstChild, turn = big.firstChild, e = big.getBoundingClientRect();
    li.style.visibility = "hidden";
    list.classList.add("away");
    next = moveOn;
    if (calm || !big.animate) {
      turn.classList.add("rear-up");
      timer = setTimeout(moveOn, LOOK + 400);
    } else {
      var from = "translate(" + (b.left + b.width / 2 - e.left - e.width / 2) + "px," + (b.top + b.height / 2 - e.top - e.height / 2) + "px) scale(" + b.width / e.width + "," + b.height / e.height + ")";
      var both = [big.animate([{ transform: from }, { transform: "none" }], { duration: 560, easing: "cubic-bezier(.3,.9,.3,1)" }),
        turn.animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(180deg)" }], { duration: 500, easing: "ease", fill: "forwards" })];
      /* swap sides exactly when the card is edge-on: same clock as the turn, so it can never show mirrored */
      [["hidden", "visible"], ["visible", "hidden"]].forEach(function (v, i) {
        both.push(turn.children[1 - i].animate([{ visibility: v[0] }, { visibility: v[0], offset: .5 }, { visibility: v[1], offset: .5 }, { visibility: v[1] }], { duration: 500, easing: "ease", fill: "forwards" }));
      });
      setTimeout(function () { turn.classList.add("rear-up"); both.forEach(function (a) { a.cancel(); }); }, 580);   // settle, even on a slow phone
      timer = setTimeout(moveOn, 560 + LOOK);
    }
    hero.setAttribute("aria-label", m.name + ". Good for: " + m.good_for);
    hero.focus({ preventScroll: true });
  }
  function moveOn() {
    if (!next) return;
    next = null; clearTimeout(timer);
    var copy = hero.cloneNode(true);                         // the card fades out over the new screen
    copy.removeAttribute("id"); copy.setAttribute("aria-hidden", "true"); copy.classList.add("leaving");
    document.body.appendChild(copy);
    setTimeout(function () { copy.remove(); }, calm ? 150 : 380);
    if (copy.animate) copy.firstChild.animate(calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: "none", opacity: 1 }, { transform: "scale(1.18)", opacity: 0 }], { duration: calm ? 150 : 380, fill: "forwards", easing: "ease-in" });
    go("plans");
  }

  /* ---------- the plan: Pip's best pick, or tap another ---------- */
  var best = null, shown = null, agreed = false, gone = "";       // Pip's pick / in the frame / said yes / wanted but not here
  function city() { var c = document.querySelector("[name=city]:checked"); return c ? c.value : ""; }
  function cityName() { return city() ? document.querySelector("[name=city]:checked + label").textContent : ""; }
  function intent(a) { return a === "surprise" ? "surprise_" + mood.id : a; }
  function search(a, exclude) {
    return Picker.pick(DATA.cards, { city: city(), mood: mood.id, intent: intent(a), who: "any", day: "any", seed: seed, exclude: exclude || [] }, DATA.settings, Date.now());
  }
  function has(a) { return !DATA || !city() || search(a).status !== "none"; }
  function lower(a) { return ACTS[a].name.toLowerCase(); }
  function mix() { return mood.mix.filter(has).map(lower).join(", "); }

  function openPlans() {
    $("title").textContent = mood.name + "? Nice.";
    $("sub").textContent = "Pip has a pick for you.";
    $("again").textContent = "Change mood";
    agreed = false;
    if (act && has(act)) { shown = act; gone = ""; suggest(true); } else suggest(false);
    $("title").focus({ preventScroll: true });
  }
  function suggest(keep) {
    best = mood.mix.filter(has)[0] || mood.best;              // never recommend something this city has none of
    gone = keep && !has(shown) ? shown : "";
    if (!keep || gone) { shown = best; agreed = false; }
    drawPlan();
  }
  function drawPlan() {
    var none = gone || (best !== mood.best && mood.best);
    $("best-pic").innerHTML = art(ACTS[shown].art);
    $("best-label").textContent = shown === best ? "Best for " + mood.name : "Your pick";
    $("best-name").textContent = ACTS[shown].name;
    $("best-why").textContent = shown === "surprise" ? "Pip mixes a few that suit your mood: " + mix() + "." :
      shown !== best ? ACTS[shown].why : !none ? mood.why : "No " + lower(none) + " listed in " + cityName() + " right now, so Pip suggests this instead.";
    $("acts").textContent = "";
    CONFIG.activities.forEach(function (a) {
      if (a.id === shown || !has(a.id)) return;
      var b = el("button", "act"), name = el("span", null, a.name);
      b.type = "button"; b.setAttribute("data-act", a.id); b.innerHTML = art(a.art);
      if (a.id === best) name.appendChild(el("small", null, "Pip's pick"));
      b.appendChild(name); $("acts").appendChild(b);
    });
    askCity();
  }
  function askCity() {
    var need = agreed && !city();
    $("pick-city").classList.toggle("ask", need);
    $("legend").textContent = need ? "Nice. Which city?" : "Where are you?";
  }
  /* the tapped picture grows out of its little card into the big frame */
  function feature(tile) {
    var from = tile.getBoundingClientRect(), frame = $("best");
    shown = tile.getAttribute("data-act"); agreed = false; gone = ""; drawPlan();
    play("pick"); buzz(10);
    frame.scrollIntoView({ block: "nearest" });
    $("go").focus({ preventScroll: true });
    if (!frame.animate) return;
    var to = frame.getBoundingClientRect();
    frame.getAnimations().forEach(function (a) { a.cancel(); });
    if (calm) { frame.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 }); return; }
    frame.animate([
      { transformOrigin: "0 0", transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + from.width / to.width + "," + from.height / to.height + ")", opacity: .7 },
      { transformOrigin: "0 0", transform: "none", opacity: 1 }
    ], { duration: 460, easing: "cubic-bezier(.25,1,.35,1)" });
  }
  function sayYes() {
    agreed = true; askCity();
    if (!city()) {
      play("pick");
      document.querySelector("[name=city]").focus({ preventScroll: true });
      $("pick-city").scrollIntoView({ block: "center", behavior: smooth() });
      return;
    }
    act = shown; seed = newSeed(); seenIds = [];
    play("yes"); buzz(15);
    go("ideas");
  }
  function wirePlans() {
    $("again").addEventListener("click", function () { if (stageNow === "plans") go("moods"); else if (hero.hidden) deal(); });
    $("go").addEventListener("click", sayYes);
    $("acts").addEventListener("click", function (e) { var t = e.target.closest(".act"); if (t) feature(t); });
    $("pick-city").addEventListener("change", function () {
      var ready = agreed;
      play("pick");
      suggest(true);                                          // a new city can change what's on offer
      if (ready && agreed && !keyed) sayYes();                // they already said yes: carry on
    });
    /* arrow keys move through the cities, so a keyboard visitor confirms with Enter instead */
    var keyed = false;
    $("pick-city").addEventListener("keydown", function (e) {
      keyed = true;
      if (e.key === "Enter" && agreed && city()) { e.preventDefault(); sayYes(); }
    });
    $("pick-city").addEventListener("pointerdown", function () { keyed = false; });
  }

  /* ---------- stage 4: the ideas ---------- */
  function load() {
    loading = true;
    fetch("data/site-data.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { DATA = d; }, function () { DATA = null; })
      .then(function () {
        loading = false;
        if (stageNow === "ideas") render(false);
        if (stageNow === "plans") suggest(true);
      });
  }
  function openIdeas() { render(false); $("ideas-title").focus({ preventScroll: true }); }

  function fmtDate(ms) { var d = new Date(ms + 5.5 * 3600 * 1000); return DAYS[d.getUTCDay()] + " " + d.getUTCDate() + " " + MONTHS[d.getUTCMonth()]; }
  function span(from, to) {                                  // "Fri 11 – Sun 13 Dec"
    var a = fmtDate(from), b = fmtDate(to);
    return (a.slice(-3) === b.slice(-3) ? a.slice(0, -4) : a) + " – " + b;
  }
  function state(scene, title, text, retry) {
    $("state").hidden = !scene; $("results").hidden = scene === "surprise" || scene === "oops";
    if (!scene) return;
    $("state-art").innerHTML = art(scene);
    $("state-title").textContent = title; $("state-text").textContent = text;
    $("retry").hidden = !retry;
    $("state-ideas").hidden = scene === "surprise" || $("results").children.length > 0;
  }
  function render(shuffled) {
    var w = Picker.dayWindow(Date.now(), "any");
    $("ideas-title").textContent = "Your " + mood.weekend + " weekend";
    $("ideas-context").textContent = ACTS[act].name + " · " + cityName() + " · " + span(w[0], w[1]);
    $("results").textContent = ""; $("ideas-status").textContent = "";
    $("reshuffle").hidden = !DATA; $("feedback").hidden = !DATA;
    if (!DATA) {
      if (loading) state("surprise", "Pip's on it.", "Pulling ideas out of the hat…");
      else if (navigator.onLine === false) state("oops", "You're offline.", "Not a bad start to a weekend, honestly. Try again when you're back, or go with one of these:", true);
      else state("oops", "Well, that didn't load.", "It's us, not you. Try again, or go with one of these. No internet needed:", true);
      return;
    }
    var result = search(act, shuffled ? seenIds : []), byId = {};
    DATA.cards.forEach(function (c) { byId[c.id] = c; });
    result.picks.forEach(function (p, i) { $("results").appendChild(idea(byId[p.id], p.label, i)); });
    var now = result.picks.map(function (p) { return p.id; });
    var round = now.some(function (id) { return seenIds.indexOf(id) >= 0; });   // seen everything: start over
    seenIds = round || !shuffled ? now : seenIds.concat(now);
    if (shuffled && !result.picks.some(function (p) { return p.label === "match"; })) {   // none left of what they asked for:
      var cats = DATA.settings.intents[intent(act)];                                      // bring those back next time
      seenIds = seenIds.filter(function (id) { return cats.indexOf(byId[id].category) < 0; });
    }
    var n = result.picks.length, hits = result.picks.filter(function (p) { return p.label === "match"; }).length;
    if (result.status === "none") {
      state("home", "Nothing listed for that", "We have no " + lower(act) + " in " + cityName() + " this weekend. " + (n ? "These come close, though:" : "These never sell out, though:"));
    } else {
      state("");
      var say = result.status === "ok" ? n + " ideas. Pick one and go." :
        hits ? hits + " spot on, and " + (n - hits) + " more that " + (n - hits === 1 ? "comes" : "come") + " close." :
        "That's all the " + lower(act) + " we know in " + cityName() + ". These come close.";
      /* an invisible space makes two equal messages differ, so screen readers announce both */
      $("ideas-status").textContent = (shuffled ? "Shuffled! " : "") + say + (seed % 2 ? "\u00a0" : "");
    }
    feedback.context({ city: cityName(), mood: mood.name, category: ACTS[act].name });
  }

  function link(href, text, cls) {
    var a = el("a", cls, text);
    a.href = href; a.target = "_blank"; a.rel = "noopener";
    a.appendChild(el("span", "sr-only", " (opens in a new tab)"));
    return a;
  }
  var SCENE_FOR = { comedy: ["standup"], play: ["standup"], music: ["gig"], boardgame_cafe: ["games"], cafe: ["cafe", "counter"], anytime: ["walk"], sports: ["walk"], movie: ["movie"] };
  function idea(c, label, i) {
    var li = el("li", "idea"), pic = el("div", "idea-pic"), body = el("div", "idea-body"), film = c.category === "movie", place = DATA.cities[city()];
    li.style.setProperty("--i", i);
    if (c.poster) {
      var img = el("img"); img.alt = ""; img.width = 141; img.height = 212; img.loading = "lazy"; img.src = c.poster;
      img.addEventListener("error", function () { img.remove(); pic.insertAdjacentHTML("afterbegin", art("movie")); });
      pic.appendChild(img);
    } else {
      var water = c.category === "anytime" && /\b(lake|tank|drive|beach|beachfront|carter road|priyadarshini)\b/i.test(c.title + " " + c.venue);
      var scenes = water ? ["lake"] : SCENE_FOR[c.category], scene = scenes[i % scenes.length];
      pic.innerHTML = art(scene);
      if (scene !== "standup" && Math.floor(i / scenes.length) % 2) pic.classList.add("mirror");      // same scene twice? at least face the other way
    }
    pic.appendChild(el("span", "idea-tag", label === "match" ? c.type_label : label === "closest" ? "Closest match" : "Also fits: " + c.type_label));
    if (c.rating) pic.appendChild(el("span", "idea-tag right", "IMDb " + c.rating.toFixed(1)));
    li.appendChild(pic);

    body.appendChild(el("h2", null, c.title));
    body.appendChild(el("p", null, c.reason));
    var facts = el("dl", "facts");
    [["When", c.when_text], ["Where", film ? "Cinemas in " + place.name : c.where_text], ["Price", c.price_text || "Check price on site"]].forEach(function (f) {
      facts.appendChild(el("dt", null, f[0])); facts.appendChild(el("dd", null, f[1]));
    });
    body.appendChild(facts);
    var links = el("div", "links"), href = film ? place.showtimes_url : c.link_url, maps = film ? "cinemas in " + place.name : c.maps_query;
    links.appendChild(link(href, film ? place.showtimes_label : c.link_label, "btn"));
    if (maps && href.indexOf("https://www.google.com/maps") !== 0) links.appendChild(link("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(maps), "Open in Maps", "btn ghost"));
    body.appendChild(links);
    body.appendChild(el("p", "trust" + (c.verified_on ? " ok" : ""), c.trust_text));
    li.appendChild(body);
    return li;
  }
  function wireIdeas() {
    $("reshuffle").addEventListener("click", function () {
      seed = newSeed(); render(true); play("shuffle"); buzz(10);
      var top = $("ideas-status").getBoundingClientRect().top;
      if (top < 0) window.scrollBy({ top: top - 16, behavior: smooth() });
    });
    $("change-plan").addEventListener("click", function () { go("plans"); });
    $("change-mood").addEventListener("click", function () { go("moods"); });
    $("retry").addEventListener("click", function () { load(); render(false); });
  }

  /* ---------- start ---------- */
  $("defs").innerHTML = PIP.defs + SCENES.defs;
  $("host-pip").outerHTML = PIP.full;
  buildCards(); wirePlans(); wireIdeas();
  hero.addEventListener("click", moveOn);                     // in a hurry? tap to carry on
  document.addEventListener("keydown", function (e) { if (next && (e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); moveOn(); } });
  $("skip-intro").addEventListener("click", function () { go("moods"); });
  Sound.button($("sound-toggle"));
  window.addEventListener("hashchange", fromAddress);
  load();
  if (location.hash.length > 1) fromAddress(); else office.start();
})();
