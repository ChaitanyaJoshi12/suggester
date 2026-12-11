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
