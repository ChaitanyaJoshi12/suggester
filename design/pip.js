/* Pip: an original character. A suave bunny card dealer, drawn in code. */
var PIP = (function () {
  "use strict";
  var defs = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<linearGradient id="pFur" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#fae3cb"/><stop offset=".5" stop-color="#ebc8ab"/><stop offset="1" stop-color="#bd8876"/></linearGradient>' +
    '<linearGradient id="pEar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eeb2a3"/><stop offset="1" stop-color="#b96f78"/></linearGradient>' +
    '<linearGradient id="pSuit" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#5b4b73"/><stop offset=".5" stop-color="#3f3353"/><stop offset="1" stop-color="#2a2139"/></linearGradient>' +
    '<linearGradient id="pSleeve" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#66557f"/><stop offset="1" stop-color="#352b48"/></linearGradient>' +
    '<linearGradient id="pTrouser" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4c3f62"/><stop offset="1" stop-color="#2c233b"/></linearGradient>' +
    '<linearGradient id="pVest" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d98d80"/><stop offset="1" stop-color="#a3566d"/></linearGradient>' +
    '<linearGradient id="pLens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f182b"/><stop offset=".6" stop-color="#3b2d4b"/><stop offset="1" stop-color="#8c5e80"/></linearGradient>' +
    '<linearGradient id="pDeck" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9a78a"/><stop offset="1" stop-color="#b66f88"/></linearGradient></defs></svg>';

  /* Head, shades and hat, 3/4 view. Used big on the page and small inside the scenes. */
  var head =
    '<g class="p-earL"><path d="M152 98C118 62 102 12 114-22c6-15 24-9 33 13 13 34 22 70 28 104z" fill="url(#pFur)"/><path d="M149 84C129 50 117 14 123-7c4-10 13-1 18 14 9 28 13 52 17 76z" fill="url(#pEar)"/></g>' +
    '<g class="p-earR"><path d="M182 92c1-42 10-80 31-100 19-17 44-4 55 21 9 22 10 40 2 45-10 6-19-11-29-26-9-11-17-1-21 14-4 17-6 32-8 48z" fill="url(#pFur)"/><path d="M229 1c17-1 31 19 36 40 1 9-4 7-8 1-11-18-19-27-31-25-8-1-5-14 3-16z" fill="url(#pEar)"/></g>' +
    '<path d="M113 112c-12 34-8 69 13 90 16 16 43 23 69 20 28-2 58-12 66-33 7-16 0-31-15-40-8-10-7-22-7-37z" fill="url(#pFur)"/>' +
    '<path d="M113 112c-12 34-8 69 13 90 10 10 24 17 40 19-24-22-32-58-26-104z" fill="#b98878" opacity=".28"/>' +
    '<path d="M118 190l-12 8 14 2-8 9 18-2z" fill="#edceb3"/>' +
    '<path d="M184 173c11-20 42-29 66-22 19 8 20 28 10 43-13 17-54 23-71 11-12-9-11-22-5-32z" fill="#fffaf3"/>' +
    '<path d="M192 205c17 8 48 4 62-9-4 14-24 24-44 24-12 0-18-7-18-15z" fill="#e4c3ae" opacity=".6"/>' +
    '<path d="M237 149c8-7 23-5 29 2 2 7-6 15-13 15-9 0-16-8-16-17z" fill="#b5596a"/><path d="M244 149c4-3 10-3 14 0-3 3-11 3-14 0z" fill="#f3c2bb"/>' +
    '<path d="M253 166c0 9-5 14-13 18-13 6-28 3-36-6M199 175c4 2 6 6 5 11" stroke="#3b2d4b" stroke-width="3.200" stroke-linecap="round" fill="none"/>' +
    '<path d="M214 168l-34-5M214 175l-36 3M242 190l1 0" stroke="#b98878" stroke-width="1.700" stroke-linecap="round" opacity=".8"/>' +
    /* clover */
    '<path d="M240 185c14 8 26 8 40 1" stroke="#6f9a78" stroke-width="3.200" stroke-linecap="round" fill="none"/><g fill="#8dbb8f"><circle cx="286" cy="177" r="7"/><circle cx="294" cy="186" r="7"/><circle cx="284" cy="193" r="7"/></g><g fill="#6f9a78"><circle cx="287" cy="186" r="3"/></g>' +
    /* shades */
    '<path d="M110 130l18 2v7l-18-3z" fill="#2a2139"/><path d="M124 125l64 4c4 0 5 6 3 14-4 18-15 27-31 26-21 0-34-13-36-32z" fill="url(#pLens)"/><path d="M198 129l42-5c5 1 5 8 3 16-4 14-13 20-25 19-13-1-20-11-22-23z" fill="url(#pLens)"/><path d="M186 131q6-5 12 0" stroke="#2a2139" stroke-width="5" fill="none"/>' +
    '<path d="M136 134l20 1-12 21c-5-5-8-12-8-22zM162 136l7 0-14 27-6-3zM206 134l13-2-9 17c-3-4-4-9-4-15z" fill="#fff" opacity=".2"/>' +
    /* fedora */
    '<path d="M117 108c-2-28 8-50 26-55 14-4 20 7 33 7 14-4 29-9 43 2 12 10 15 28 17 46z" fill="url(#pSuit)"/><path d="M143 53c14-4 20 7 33 7-12 8-22 22-25 46l-34 2c-2-28 8-50 26-55z" fill="#7a678f" opacity=".45"/><path d="M176 60c-2 12-1 22 3 32" stroke="#211930" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/>' +
    '<path d="M117 90q59 13 117-2l3 18q-60 15-121 1z" fill="#c9788a"/><path d="M117 90q59 13 117-2l.500 4q-59 15-117.800 2z" fill="#eeb2a3" opacity=".7"/>' +
    '<path d="M78 112c10-13 40-7 98 0 54-7 92-21 112-14 8 5-3 16-25 23-44 13-114 17-158 6-17-4-29-10-27-15z" fill="url(#pSuit)"/><path d="M78 112c10-13 40-7 98 0 54-7 92-21 112-14-30 0-66 13-112 19-46-5-80-9-98-5z" fill="#a08bb5" opacity=".55"/>';

  var body =
    '<ellipse cx="184" cy="627" rx="120" ry="9" fill="#33283d" opacity=".15"/>' +
    '<circle cx="98" cy="424" r="20" fill="url(#pFur)"/><circle cx="86" cy="415" r="11" fill="#fff4e6"/>' +
    /* trousers */
    '<path d="M110 424l70 6-4 92c-2 34-7 60-11 78h-42c-5-46-13-110-13-176z" fill="url(#pTrouser)"/><path d="M176 430l70-6c2 66-1 130-2 176h-42c-10-40-24-110-26-170z" fill="url(#pTrouser)"/><path d="M144 440c2 60 2 110-1 158M214 440c4 60 8 110 9 158" stroke="#6f5e88" stroke-width="2" opacity=".7" fill="none"/>' +
    /* two-tone shoes */
    '<path d="M122 594h44c3 10 3 20 1 28H90c-4-13 8-20 22-22z" fill="#fff4e6"/><path d="M90 622c-4-13 8-20 24-22 6 6 8 14 7 22zM152 596h14c3 9 3 18 1 26h-15z" fill="#3f3353"/><path d="M88 618h80v5c0 3-2 4-5 4H95c-5 0-8-4-7-9z" fill="#211930"/><path d="M126 601l14 4M124 607l15 3" stroke="#b96f78" stroke-width="2.200" stroke-linecap="round"/>' +
    '<path d="M202 594h44l12 6c16 4 28 10 25 22h-82c-2-9-2-18 1-28z" fill="#fff4e6"/><path d="M283 622c3-13-9-19-26-22-6 6-8 14-7 22zM202 594h14v28h-15c-2-9-2-18 1-28z" fill="#3f3353"/><path d="M200 618h84c1 6-2 9-7 9h-72c-3 0-5-1-5-4z" fill="#211930"/><path d="M228 605l14-4M230 610l14-3" stroke="#b96f78" stroke-width="2.200" stroke-linecap="round"/>' +
    /* neck, waistcoat, shirt, tie */
    '<path d="M150 204l56 8 2 60-60-6z" fill="#c4937f"/>' +
    '<path d="M142 250h72l10 176-22 6-22 14-24-14-24-6z" fill="url(#pVest)"/><path d="M180 322v122" stroke="#7d3f56" stroke-width="2"/><g fill="#ffe3b8"><circle cx="184" cy="346" r="3.200"/><circle cx="184" cy="372" r="3.200"/><circle cx="184" cy="398" r="3.200"/></g><path d="M184 372c10 18 26 18 34 4" stroke="#ffdf9e" stroke-width="2.200" fill="none"/>' +
    '<path d="M148 244l30 18 32-18-32 88z" fill="#fffaf3"/><path d="M169 262h18l-4 13h-10zM173 275h10l7 36-12 15-12-15z" fill="#4a3a5e"/><path d="M175 284l9 6M172 296l14 8" stroke="#c9788a" stroke-width="2.200"/>' +
    '<path d="M150 232l28 30-15 16-19-32zM208 234l-30 28 17 16 18-32z" fill="#fff"/><path d="M163 278l15-16 17 16" stroke="#dcc5b8" stroke-width="1.500" fill="none"/>' +
    /* jacket */
    '<path d="M145 243c-28 8-50 14-55 37-6 44 8 106 11 156 18 7 36 9 50 9l-6-84 6-60z" fill="url(#pSuit)"/><path d="M212 243c26 8 44 14 50 37 8 44-4 106-6 156-16 7-32 9-46 9l4-84-4-60z" fill="url(#pSuit)"/>' +
    '<path d="M145 243l-20 29 12 11-9 9 25 58 5-56zM212 243l18 29-11 11 9 9-23 58-5-56z" fill="#6f5e88"/><path d="M145 243l-20 29 12 11M212 243l18 29-11 11" stroke="#a08bb5" stroke-width="1.600" fill="none"/>' +
    '<path d="M228 318l6-15 7 9 7-10 4 16z" fill="#eeb2a3"/><path d="M226 317h28v3h-28z" fill="#211930"/><path d="M108 398h30v4h-30zM222 398h30v4h-30z" fill="#211930" opacity=".7"/>' +
    '<path d="M91 290c-4 44 8 100 11 144" stroke="#a08bb5" stroke-width="2" fill="none" opacity=".5"/>';

  /* left arm cradles the deck; right forearm pulls a card off the top and flicks it */
  var deck = '<g transform="rotate(-10 178 352)"><g fill="#fffaf3" stroke="#d9c3b6" stroke-width="1"><rect x="163" y="327" width="46" height="62" rx="5"/><rect x="160" y="325" width="46" height="62" rx="5"/><rect x="157" y="323" width="46" height="62" rx="5"/><rect x="154" y="321" width="46" height="62" rx="5"/></g><rect x="151" y="318" width="46" height="62" rx="5" fill="url(#pDeck)" stroke="#fffaf3" stroke-width="2.500"/><path d="M174 330l11 19-11 19-11-19z" fill="none" stroke="#fffaf3" stroke-width="2"/><circle cx="174" cy="349" r="3" fill="#fffaf3"/></g>';
  var leftArm = '<path d="M108 258c-28 10-42 54-47 94-2 24 14 36 40 33l48-9-4-30-36 4c2-24 10-44 20-62z" fill="url(#pSleeve)"/><path d="M62 350c0-30 14-74 38-88" stroke="#a08bb5" stroke-width="2" fill="none" opacity=".6"/><path d="M143 345l11-2 5 32-11 2z" fill="#fffaf3"/><circle cx="152" cy="369" r="1.800" fill="#e0a94f"/>';
  var fingers = '<path d="M155 346c10-5 20-3 20 3 0 4-5 5-9 5 7 0 11 2 10 7 0 4-5 5-10 5 5 0 8 3 6 7-2 5-12 5-17-1z" fill="#edceb3"/><path d="M166 354h-6M166 366h-6" stroke="#b98878" stroke-width="1.500" stroke-linecap="round"/>';
  var upper = '<path d="M238 256c28 8 42 44 52 82 3 16-12 26-27 18-12-22-24-40-31-62z" fill="url(#pSleeve)"/>';
  var fore = '<g class="p-fore"><g class="p-held"><g transform="rotate(8 196 346)"><rect x="172" y="318" width="34" height="46" rx="4" fill="url(#pDeck)" stroke="#fffaf3" stroke-width="2.200"/><path d="M189 328l8 13-8 13-8-13z" fill="none" stroke="#fffaf3" stroke-width="1.600"/></g></g><path d="M272 328c20 2 26 26 10 36l-54 4-4-30z" fill="url(#pSleeve)"/><path d="M217 339l11-2 4 31-11 2z" fill="#fffaf3"/><circle cx="226" cy="362" r="1.800" fill="#e0a94f"/><path d="M220 341c-12-6-24-4-30 2-5 5-1 9 6 8-8 2-10 8-4 10-4 4 0 8 8 7l21-1z" fill="#edceb3"/><path d="M196 351h9M193 360h10" stroke="#b98878" stroke-width="1.500" stroke-linecap="round"/></g>';

  return {
    defs: defs,
    full: '<svg class="pip" id="pip" viewBox="0 0 270 676" role="img" aria-label="Pip, a suave bunny in a hat, dark glasses and a three-piece suit, dealing cards"><g transform="translate(-40 44)">' +
      body + leftArm + deck + fingers + '<g class="p-head">' + head + "</g>" + upper + fore + "</g></svg>",
    head: function (x, y, s) { return '<g transform="translate(' + x + " " + y + ") scale(" + s + ') translate(-180 -222)">' + head + "</g>"; }
  };
})();
