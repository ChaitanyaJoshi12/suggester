/* Sounds, made in code with the Web Audio API. No audio files.
   The idea: crunchy glass mixed with cheerful old-school video-game bleeps.
   Every tune here is original. Off until the visitor turns it on. */
var Sound = (function () {
  "use strict";
  var ctx = null, on = false, out = null;

  function envelope(c, to, t, peak, length) {
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    g.connect(to);
    return g;
  }
  function tone(c, to, t, type, from, end, length, peak) {
    var o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    if (end !== from) o.frequency.exponentialRampToValueAtTime(end, t + length);
    o.connect(envelope(c, to, t, peak, length));
    o.start(t); o.stop(t + length + 0.02);
  }
  function noise(c, to, t, filter, from, end, length, peak) {
    var buffer = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate), d = buffer.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var s = c.createBufferSource(), f = c.createBiquadFilter();
    s.buffer = buffer;
    f.type = filter; f.Q.value = 0.8;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(end, t + length);
    s.connect(f); f.connect(envelope(c, to, t, peak, length));
    s.start(t);
  }
  /* a run of retro bleeps: notes in Hz, one every `gap` seconds */
  function bleeps(c, to, t, notes, gap, peak) {
    notes.forEach(function (hz, i) {
      var last = i === notes.length - 1;
      tone(c, to, t + i * gap, "square", hz, hz, last ? 0.34 : gap * 1.3, peak);
      if (last) tone(c, to, t + i * gap, "triangle", hz / 2, hz / 2, 0.4, peak * 1.6);
    });
  }
  function crack(c, to, t, size) {
    for (var i = 0; i < 2 + size * 2; i++) noise(c, to, t + i * 0.028 + Math.random() * 0.015, "highpass", 2400, 1500, 0.05 + size * 0.02, 0.35);
    tone(c, to, t, "sine", 170, 60, 0.12, 0.6);
  }

  var sounds = {
    blip: function (c, to, t) { tone(c, to, t, "square", 520, 780, 0.1, 0.3); },
    crack1: function (c, to, t) { crack(c, to, t, 1); tone(c, to, t + 0.08, "square", 392, 392, 0.09, 0.1); },
    crack2: function (c, to, t) { crack(c, to, t, 2); bleeps(c, to, t + 0.1, [392, 523], 0.08, 0.1); },
    crack3: function (c, to, t) {
      tone(c, to, t, "sine", 190, 42, 0.3, 0.8);
      noise(c, to, t, "highpass", 1400, 3200, 0.4, 0.5);
      for (var i = 0; i < 14; i++) {              // glass tinkling down
        var hz = 2200 + Math.random() * 3800;
        tone(c, to, t + 0.05 + Math.random() * 0.45, "sine", hz, hz * 0.97, 0.12 + Math.random() * 0.2, 0.07);
      }
      bleeps(c, to, t + 0.16, [523, 659, 784, 1047, 1319], 0.07, 0.11);     // level up!
    },
    whoosh: function (c, to, t) { noise(c, to, t, "bandpass", 300, 2600, 0.5, 1.6); },
    win: function (c, to, t) { bleeps(c, to, t, [784, 659, 784, 1047], 0.09, 0.1); }
  };

  function play(name) {
    if (!on || !ctx) return;
    if (ctx.state === "suspended") ctx.resume();
    sounds[name](ctx, out, ctx.currentTime + 0.01);
  }
  /* a soft low-pass takes the harsh edge off the bleeps; the compressor stops loud overlaps */
  function chain(c) {
    var soft = c.createBiquadFilter(), limit = c.createDynamicsCompressor(), volume = c.createGain();
    soft.type = "lowpass"; soft.frequency.value = 7000; volume.gain.value = 0.95;
    soft.connect(limit); limit.connect(volume); volume.connect(c.destination);
    return soft;
  }
  function toggle() {
    on = !on;
    if (on && !ctx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) { ctx = new Ctx(); out = chain(ctx); }
    }
    play("win");
    return on;
  }
  return { play: play, toggle: toggle, sounds: sounds, chain: chain };
})();
