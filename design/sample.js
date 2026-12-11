/* Style sample: draws six cards and deals them from Pip's hand. */
(function () {
  "use strict";
  var ART = {
    fried: '<path d="M131 15a18 18 0 1 0 16 26 16 16 0 0 1-16-26z" fill="#fff6dd"/><path d="M0 150v-34q30-16 62-4 34-22 72-2 34-12 66 4v36z" fill="#dfeaf0"/><g transform="translate(30 6)"><path d="M42 104q-19 0-19-15 0-14 16-15 4-20 25-20 18 0 24 16 20-3 22 14 0 20-20 20z" fill="#fffaf3"/><path d="M56 84q4 4 9 0M78 84q4 4 9 0M66 93q5 3 10 0" stroke="#33283d" stroke-width="2" stroke-linecap="round" fill="none"/></g><path d="M74 50h9l-9 10h9M60 32h7l-7 8h7" stroke="#57718c" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M0 150v-18q42-16 88-2 54-18 112 2v18z" fill="#fffaf3" opacity=".75"/>',
    cozy: '<path d="M0 150V96q50-20 100-8t100-10v72z" fill="#e6d9ef"/><path d="M0 150v-36q60-16 110-2 46 10 90-8v46z" fill="#b7a5d3"/><path d="M0 128q56-14 108-1 50 10 92-8M0 141q56-14 108-1 50 10 92-8" stroke="#d8cae8" stroke-width="3" stroke-dasharray="7 7" fill="none"/><path d="M71 62h56v34q0 20-19 20H90q-19 0-19-20z" fill="#fffaf3"/><path d="M127 71h8q12 0 12 12t-12 13h-8" stroke="#fffaf3" stroke-width="7" fill="none"/><ellipse cx="99" cy="63" rx="28" ry="6" fill="#8d5b4c"/><path d="M71 86h56v9H71z" fill="#d98d80"/><path d="M89 50q-8-9 0-17t0-16M108 50q-8-9 0-17t0-16" stroke="#fffaf3" stroke-width="3.500" stroke-linecap="round" fill="none" opacity=".9"/>',
    grass: '<circle cx="134" cy="38" r="17" fill="#f9d79b"/><path d="M0 150V92q44-34 92-10 50-32 108-2v70z" fill="#a9c79d"/><path d="M0 150v-34q60-32 116-6 46-14 84 2v38z" fill="#7ba588"/><g transform="translate(17 0)"><path d="M60 118V74" stroke="#8a6450" stroke-width="7" stroke-linecap="round"/><path d="M60 94q-35 2-33-24 2-17 16-18 4-21 22-19 18 2 19 20 15 5 12 22-5 20-36 19z" fill="#5f8f78"/><path d="M60 94q22-2 24-20 1-20-14-30 18 2 20 18 13 5 10 20-5 15-40 12z" fill="#4c7a69" opacity=".7"/></g><path d="M104 150q24-12 16-24t16-20" stroke="#f3ecd2" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M110 22q4-5 8 0 4-5 8 0M134 70q4-5 8 0 4-5 8 0" stroke="#4c7a69" stroke-width="2.200" stroke-linecap="round" fill="none"/>',
    squad: '<ellipse cx="100" cy="122" rx="86" ry="21" fill="#b87a54"/><ellipse cx="100" cy="116" rx="86" ry="21" fill="#e2ae7a"/><g transform="translate(22 20) scale(.8)"><g transform="rotate(-7 88 96)"><rect x="48" y="78" width="66" height="38" rx="5" fill="#fffaf3"/><path d="M55 85h12v11H55zM79 85h12v11H79zM67 96h12v12H67zM91 96h12v12H91z" fill="#7ba5a0"/></g><path d="M127 78q0-9 8-9t8 9q10 2 8 8l-6 2 5 16h-12l-3-8-3 8h-12l5-16-6-2q-2-6 8-8z" fill="#c4606a"/><path d="M76 59q0-8 7-8t7 8q9 2 7 7l-5 2 4 14H85l-2-7-3 7H69l5-14-5-2q-2-5 7-7z" fill="#5d7f98"/><g transform="rotate(12 154 108)"><rect x="145" y="99" width="20" height="20" rx="4" fill="#fffaf3"/><circle cx="151" cy="105" r="2" fill="#33283d"/><circle cx="159" cy="113" r="2" fill="#33283d"/><circle cx="155" cy="109" r="2" fill="#33283d"/></g></g><path d="M30 30q20 16 40 0t40 0 40 0 40 0" stroke="#fffaf3" stroke-width="2" fill="none" opacity=".8"/><path d="M44 35l8 13 7-12zM84 24l8 13 7-12zM124 35l8 13 7-12zM164 24l8 13 7-12z" fill="#d98d6c"/>',
    main: '<path d="M100 0L12 150h62zM100 0l88 150h-62z" fill="#fff3dc" opacity=".35"/><path d="M100 0v28" stroke="#fffaf3" stroke-width="2.500"/><circle cx="100" cy="62" r="34" fill="#c9809a"/><path d="M100 28a34 34 0 0 1 0 68q22-34 0-68z" fill="#a8607f"/><path d="M76 38a34 34 0 0 1 24-10q-18 34 0 68a34 34 0 0 1-24-58z" fill="#e9b3ab"/><path d="M66 62h68M68 51h64M74 40h52M68 73h64M74 84h52M100 28q-24 34 0 68M100 28q24 34 0 68M100 28q-46 34 0 68M100 28q46 34 0 68M100 28v68" stroke="#fbe3d0" stroke-width="1.300" fill="none" opacity=".75"/><path d="M82 41h9l-3 9h-9zM78 52h8l-1 9h-9zM101 63h9l-1 9h-8zM113 52h10l1 9h-10z" fill="#fff6ea"/><path d="M0 150v-20q12-14 22 0 4-18 18-16 14 0 15 17 12-16 24 1 8-20 22-19 13 1 16 18 12-14 23 1 5-18 19-16 12 1 14 16 14-12 27 2v16z" fill="#6b4566"/><path d="M42 122l-12-30M102 120l14-28M152 122l12-32" stroke="#6b4566" stroke-width="7" stroke-linecap="round"/><path d="M50 24l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM150 32l2.500 7 7 2.500-7 2.500-2.500 7-2.500-7-7-2.500 7-2.500z" fill="#fffaf3"/>',
    date: '<circle cx="100" cy="74" r="62" fill="#ffd9a6" opacity=".28"/><circle cx="100" cy="74" r="40" fill="#ffd9a6" opacity=".32"/><path d="M0 150v-24q100-22 200 0v24z" fill="#fff1e2"/><path d="M93 72h14v48q-7 4-14 0z" fill="#fffaf3"/><path d="M100 40q14 17 7 28-7 7-14 0-7-11 7-28z" fill="#f5a65b"/><path d="M100 53q6 8 3 14-3 3-6 0-3-6 3-14z" fill="#fff0c4"/><g transform="rotate(-9 58 90)"><path d="M43 56h30q2 30-15 32T43 56z" fill="#fffaf3" opacity=".6"/><path d="M44 68h28q-2 18-14 19T44 68z" fill="#a8435c"/><path d="M56.500 87h3v27h-3zM48 113h20v3.500H48z" fill="#fffaf3" opacity=".85"/></g><g transform="rotate(9 142 90)"><path d="M127 56h30q2 30-15 32t-15-32z" fill="#fffaf3" opacity=".6"/><path d="M128 68h28q-2 18-14 19t-14-19z" fill="#a8435c"/><path d="M140.500 87h3v27h-3zM132 113h20v3.500h-20z" fill="#fffaf3" opacity=".85"/></g>'
  };
  var MOODS = [
    ["fried", "Brain: fried", "Zero effort, please."], ["cozy", "Cozy mode", "Blanket. Snacks. Bliss."],
    ["grass", "Touch grass", "Need air. And a tree."], ["squad", "Squad up", "People over plans."],
    ["main", "Main character", "Hyped. Let's go out."], ["date", "Date mode", "Just us two. No chaos."]
  ];
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var list = document.getElementById("cards");
  var tapWord = matchMedia("(hover: none)").matches ? "Tap" : "Click";

  MOODS.forEach(function (m) {
    var li = document.createElement("li");
    li.className = "card"; li.dataset.mood = m[0];
    li.innerHTML = '<div class="inner"><button type="button" class="face front" aria-label="' + m[1] + ". " + m[2] + '">' +
      '<svg class="art" viewBox="0 0 200 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + ART[m[0]] + "</svg>" +
      '<span class="txt"><span class="name">' + m[1] + '</span><span class="feel">' + m[2] + "</span>" +
      (m[0] === "date" ? '<span class="hint">' + tapWord + " to flip</span>" : "") + "</span></button></div>";
    if (m[0] === "date") {
      var back = document.createElement("div");
      back.className = "face backface"; back.inert = true;
      back.appendChild(document.getElementById("dinner").content.cloneNode(true));
      back.insertAdjacentHTML("beforeend", '<div class="txt"><span class="label">Good for</span><p>A play, a gig, or a long dinner.</p><button type="button" class="btn">This one!</button><button type="button" class="flipback">' + tapWord + " to flip back</button></div>");
      back.querySelector("svg").setAttribute("preserveAspectRatio", "xMidYMid slice");
      li.firstChild.appendChild(back);
      var front = li.querySelector(".front");
      var flip = function (open) { li.classList.toggle("flipped", open); back.inert = !open; front.inert = open; setTimeout(function () { (open ? back.querySelector(".btn") : front).focus({ preventScroll: true }); }, calm ? 20 : 260);   /* once that side is showing */ };
      front.addEventListener("click", function () { flip(true); });
      back.querySelector(".flipback").addEventListener("click", function () { flip(false); });
    }
    list.appendChild(li);
  });

  /* The deal: each card leaves the hand small and spinning, sails up, then drops upright into its place. */
  var GAP = 190, FLIGHT = 620;
  function deal() {
    var cards = [].slice.call(list.children), hand = document.getElementById("arm").getBoundingClientRect();
    cards.forEach(function (c) { c.classList.remove("flipped"); });
    if (calm) return;
    var hx = hand.right - 10, hy = hand.bottom - 10;
    cards.forEach(function (c, i) {
      var r = c.getBoundingClientRect();
      var dx = hx - (r.left + r.width / 2), dy = hy - (r.top + r.height / 2), side = i % 2 ? 1 : -1;
      c.style.zIndex = 10 - i;
      c.animate([
        { transform: "translate(" + dx + "px," + dy + "px) rotateZ(" + side * -420 + "deg) rotateX(55deg) scale(.16)", opacity: 0 },
        { transform: "translate(" + dx * .92 + "px," + (dy - 30) + "px) rotateZ(" + side * -330 + "deg) rotateX(50deg) scale(.26)", opacity: 1, offset: .12, easing: "cubic-bezier(.2,.6,.5,1)" },
        { transform: "translate(" + dx * .12 + "px,-70px) rotateZ(" + side * -24 + "deg) rotateX(14deg) scale(1.04)", opacity: 1, offset: .66, easing: "cubic-bezier(.6,0,.9,.6)" },
        { transform: "translate(0,7px) rotateZ(" + side * 2.5 + "deg) scale(1.01,.985)", offset: .88 },
        { transform: "none", opacity: 1 }
      ], { duration: FLIGHT, delay: 260 + i * GAP, fill: "backwards" });
    });
    var total = cards.length * GAP;
    document.getElementById("arm").animate([{ transform: "none" }, { transform: "rotate(22deg)", offset: .3 }, { transform: "rotate(-58deg)", offset: .6 }, { transform: "none" }], { duration: GAP, delay: 170, iterations: cards.length, easing: "ease-out" });
    document.getElementById("earL").animate([{ transform: "none" }, { transform: "rotate(-7deg)" }, { transform: "none" }], { duration: GAP * 2, delay: 170, iterations: cards.length / 2 });
    document.getElementById("earR").animate([{ transform: "none" }, { transform: "rotate(6deg)" }, { transform: "none" }], { duration: GAP * 2, delay: 170, iterations: cards.length / 2 });
    document.getElementById("head").animate([{ transform: "none" }, { transform: "rotate(4deg)", offset: .5 }, { transform: "none" }], { duration: total, delay: 170, easing: "ease-in-out" });
  }
  document.getElementById("deal").addEventListener("click", deal);
  document.fonts.ready.then(function () { setTimeout(deal, 250); });
})();
