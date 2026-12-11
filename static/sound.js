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
