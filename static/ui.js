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
