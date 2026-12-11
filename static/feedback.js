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
