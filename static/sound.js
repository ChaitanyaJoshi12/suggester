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
  /* a low-pass filter keeps everything round and gentle; the compressor stops loud overlaps */
  function chain(c) {
    var soft = c.createBiquadFilter(), limit = c.createDynamicsCompressor(), volume = c.createGain();
    soft.type = "lowpass"; soft.frequency.value = 2600; limit.threshold.value = -6; limit.ratio.value = 12; volume.gain.value = LOUDEST;
    soft.connect(limit); limit.connect(volume); volume.connect(c.destination);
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
