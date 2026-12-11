/* Scene 2: break the laptop in three taps. Looks live in desk.css; this only counts taps
   and moves the story along. Desk(play, onDone) returns { start, stop }. */
function Desk(play, onDone) {
  "use strict";
  var LINES = ["Tap to break it", "Ooh, that felt good.", "Again. You've earned it.", "YES. Look at that."];
  var HOLD = 550;                        // ms between the smash and moving on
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
    play("crack" + taps);
    if (taps === 3) timer = setTimeout(grow, HOLD);
  }

  /* The glowing screen expands until it is the whole page. */
  function grow() {
    var r = $("screen").getBoundingClientRect();
    var from = "inset(" + [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left]
      .map(function (n) { return Math.max(0, Math.round(n)) + "px"; }).join(" ") + " round 8px)";
    glow.hidden = false;
    play("whoosh");
    growing = calm()
      ? glow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 })
      : glow.animate([{ clipPath: from }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { duration: 450, easing: "cubic-bezier(.6, 0, .3, 1)" });
    growing.onfinish = function () {
      onDone();
      growing = glow.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm() ? 150 : 250 });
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
