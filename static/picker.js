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
