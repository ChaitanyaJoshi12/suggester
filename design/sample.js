/* Style sample. Pick a card: it flips, zooms up, shows its scene, then moves on by itself. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var MOODS = [
    ["fried", "Brain: fried", "Zero effort, please.", "movie", "A light film, a few easy laughs"],
    ["cozy", "Cozy mode", "Blanket. Snacks. Bliss.", "home", "Staying in, slow cafés, a good film"],
    ["grass", "Touch grass", "Need air. And a tree.", "walk", "Parks, long walks, open skies"],
    ["squad", "Squad up", "People over plans.", "games", "Board games, comedy nights"],
    ["main", "Main character", "The city's your film set.", "gig", "Live gigs, big nights out"],
    ["date", "Date mode", "Just us two. No chaos.", "dinner", "A play, a gig, a long dinner"]
  ];
  var ACTS = { movie: "Movie", standup: "Stand-up or a play", gig: "Live music", games: "Board games", walk: "Out and about", surprise: "Surprise me" };
  /* Every mood has one best activity. "why" is Pip's one-line pitch. "mix" is what Surprise me draws from, best first. */
  var BEST = {
    fried: { act: "movie", why: "Sit back, switch off, let the screen do the work.", mix: ["movie", "standup", "walk"] },
    cozy: { act: "movie", why: "Good film, big blanket, phone on silent.", mix: ["movie", "games", "walk"] },
    grass: { act: "walk", why: "Trees, fresh air and zero notifications.", mix: ["walk", "games", "gig"] },
    squad: { act: "games", why: "One table, big laughs, mild betrayal.", mix: ["games", "standup", "gig"] },
    main: { act: "gig", why: "Lights, music, and you in the middle of it.", mix: ["gig", "standup", "walk"] },
    date: { act: "standup", why: "Laugh together first. Dinner after.", mix: ["standup", "walk", "gig"] }
  };
  /* What each city has listed right now. The real site works this out from the data. */
  var EMPTY = { Gurugram: ["gig"] };
  var LOOK = 1900;                                    // ms to enjoy the back before moving on
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var list = $("cards"), hero = $("hero"), busy = false, timer = null, picked = null, next = null;

  $("defs").innerHTML = PIP.defs + SCENES.defs;
  $("host-pip").outerHTML = PIP.full;

  function front(m) {
    return '<svg class="art" viewBox="0 0 200 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + SCENES.FRONT[m[0]] + '</svg><span class="txt"><span class="name">' + m[1] + '</span><span class="feel">' + m[2] + "</span></span>";
  }
  MOODS.forEach(function (m) {
    var li = document.createElement("li");
    li.className = "card"; li.dataset.mood = m[0];
    li.innerHTML = '<button type="button" class="face" aria-label="' + m[1] + ". " + m[2] + '">' + front(m) + "</button>";
    li.firstChild.addEventListener("click", function () { pick(m, li); });
    list.appendChild(li);
  });
  /* ---------- the deal: off the deck, spin up, drop upright into place ---------- */
  var GAP = 260, FLIGHT = 640;
  function spin(sel, frames, o) { var e = document.querySelector(sel); if (e.animate) e.animate(frames, o); }
  function deal() {
    if (calm) return;
    var cards = [].slice.call(list.children), r = $("pip").getBoundingClientRect(), k = r.width / 270;
    var hx = r.left + (332 - 40) * k, hy = r.top + (296 + 44) * k;                 // where the hand lets go
    cards.forEach(function (c, i) {
      var b = c.getBoundingClientRect(), dx = hx - (b.left + b.width / 2), dy = hy - (b.top + b.height / 2), side = i % 2 ? 1 : -1;
      c.style.zIndex = 10 - i;
      c.animate([
        { transform: "translate(" + dx + "px," + dy + "px) rotateZ(" + side * -400 + "deg) rotateX(50deg) scale(.14)", opacity: 0 },
        { transform: "translate(" + dx * .94 + "px," + (dy - 24) + "px) rotateZ(" + side * -330 + "deg) rotateX(48deg) scale(.22)", opacity: 1, offset: .1, easing: "cubic-bezier(.2,.6,.5,1)" },
        { transform: "translate(" + dx * .1 + "px,-70px) rotateZ(" + side * -20 + "deg) rotateX(12deg) scale(1.03)", opacity: 1, offset: .66, easing: "cubic-bezier(.6,0,.9,.6)" },
        { transform: "translate(0,7px) rotateZ(" + side * 2 + "deg) scale(1.01,.985)", offset: .88 },
        { transform: "none", opacity: 1 }
      ], { duration: FLIGHT, delay: 200 + i * GAP + GAP * .55, fill: "backwards" });
    });
    var each = { duration: GAP, delay: 200, iterations: cards.length };
    /* hand rests on the deck, draws a card, flicks out, comes back for the next */
    spin(".p-fore", [{ transform: "none", easing: "cubic-bezier(.5,0,.8,.5)" }, { transform: "rotate(-5deg)", offset: .15 }, { transform: "rotate(142deg)", offset: .55, easing: "ease-out" }, { transform: "rotate(150deg)", offset: .65 }, { transform: "none" }], each);
    spin(".p-held", [{ opacity: 1 }, { opacity: 1, offset: .52 }, { opacity: 0, offset: .56 }, { opacity: 0, offset: .97 }, { opacity: 1 }], each);
    spin(".p-head", [{ transform: "none" }, { transform: "rotate(3deg) translateY(2px)", offset: .5 }, { transform: "none" }], { duration: GAP * 2, delay: 200, iterations: cards.length / 2, easing: "ease-in-out" });
    spin(".p-earR", [{ transform: "none" }, { transform: "rotate(5deg)" }, { transform: "none" }], { duration: GAP * 2, delay: 200, iterations: cards.length / 2 });
  }

  /* ---------- pick a card ---------- */
  function pick(m, li) {
    if (busy) return;
    busy = true; picked = m;
    document.getAnimations().forEach(function (a) { if (a.effect.target && a.effect.target.parentNode === list) a.finish(); });
    var b = li.getBoundingClientRect();
    hero.dataset.mood = m[0];
    hero.innerHTML = '<div class="big"><div class="turn"><div class="face side" aria-hidden="true">' + front(m) + '</div><div class="face side rear">' + SCENES.S[m[3]] +
      '<div class="txt"><h2 tabindex="-1" id="hero-name">' + m[1] + '</h2><span class="label">Good for</span><p>' + m[4] + "</p></div></div></div></div>";
    hero.hidden = false;
    var big = hero.firstChild, turn = big.firstChild, e = big.getBoundingClientRect();
    li.style.visibility = "hidden";
    list.classList.add("away");
    next = moveOn;
    if (calm) {
      turn.classList.add("rear-up");
      hero.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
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
    hero.setAttribute("aria-label", m[1] + ". Good for: " + m[4]);
    hero.focus({ preventScroll: true });                                // screen readers hear the mood
  }

  function moveOn() {
    if (!next) return;
    next = null; clearTimeout(timer);
    stage("plans");
    var ms = calm ? 150 : 380;
    hero.firstChild.animate(calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: "none", opacity: 1 }, { transform: "scale(1.18)", opacity: 0 }], { duration: ms, fill: "forwards", easing: "ease-in" });
    hero.classList.add("leaving");
    setTimeout(function () { hero.hidden = true; hero.classList.remove("leaving"); hero.innerHTML = ""; busy = false; }, ms);
  }
  hero.addEventListener("click", function () { if (next) moveOn(); });             // in a hurry? tap to carry on
  document.addEventListener("keydown", function (e) { if (next && (e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); moveOn(); } });

  /* ---------- stages ---------- */
  function stage(name) {
    var plans = name === "plans";
    $("main").dataset.stage = name;
    document.body.dataset.mood = plans ? picked[0] : "";
    list.hidden = plans; $("plans").hidden = !plans;
    $("title").textContent = plans ? picked[1] + "? Nice." : "What's the mood?";
    $("sub").textContent = plans ? "Pip has a pick for you." : "Pip's dealing. Pick a card.";
    $("again").textContent = plans ? "Change mood" : "Deal again";
    scrollTo(0, 0);
    if (plans) { chosen = null; suggest(); $("title").focus({ preventScroll: true }); return; }
    list.classList.remove("away");
    [].forEach.call(list.children, function (c) { c.style.visibility = ""; });
    deal();
  }
  $("again").addEventListener("click", function () { if (!busy) stage("moods"); });

  /* ---------- best pick for this mood, or choose another ---------- */
  var chosen = null, best = null;
  function city() { var c = document.querySelector("[name=city]:checked"); return c ? c.value : ""; }
  function has(act) { return (EMPTY[city()] || []).indexOf(act) < 0; }
  function art(act) { return SCENES.S[act].replace(/role="img" aria-label="[^"]*"/, 'aria-hidden="true"'); }

  function suggest() {
    var b = BEST[picked[0]], first = b.act;
    best = b.mix.filter(has)[0];                                    // never recommend something this city has none of
    $("best-pic").innerHTML = art(best);
    $("best-label").textContent = "Best for " + picked[1];
    $("best-name").textContent = ACTS[best];
    $("best-why").textContent = best === first ? b.why : "No " + ACTS[first].toLowerCase() + " listed in " + city() + " right now, so this is the next best thing.";
    $("acts").innerHTML = Object.keys(ACTS).filter(function (a) { return a !== best && has(a); }).map(function (a) {
      return '<button type="button" class="act" data-act="' + a + '" aria-pressed="false">' + art(a) + "<span>" + ACTS[a] + "</span></button>";
    }).join("");
    show();
  }
  function choose(act) {
    chosen = act; show();
    if (!city()) { $("c1").focus({ preventScroll: true }); document.querySelector(".cities").scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); }
  }
  function show() {
    $("go").setAttribute("aria-pressed", chosen === best);
    [].forEach.call($("acts").children, function (b) { b.setAttribute("aria-pressed", b.dataset.act === chosen); });
    document.querySelector(".cities").classList.toggle("ask", !!chosen && !city());
    $("legend").textContent = chosen && !city() ? "Nice. Which city?" : "Where are you?";
    var what = chosen === "surprise" ? "a " + picked[1] + " mix of " + BEST[picked[0]].mix.filter(has).map(function (a) { return ACTS[a].toLowerCase(); }).join(", ") : chosen && ACTS[chosen].toLowerCase();
    $("note").textContent = chosen && city() ? "Next up: " + what + " in " + city() + ". (The ideas screen isn't in this sample yet.)" : "";
    if (chosen && city()) $("note").scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  }
  $("go").addEventListener("click", function () { choose(best); });
  $("acts").addEventListener("click", function (e) { var b = e.target.closest(".act"); if (b) choose(b.dataset.act); });
  $("plans").addEventListener("change", function () {
    var wasBest = chosen === best;
    suggest();                                                      // a new city can change what's on offer
    if (chosen && wasBest) chosen = best; else if (chosen && !has(chosen)) chosen = null;
    show();
  });

  document.fonts.ready.then(function () { setTimeout(deal, 250); });
})();
