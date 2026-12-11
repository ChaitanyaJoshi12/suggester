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
