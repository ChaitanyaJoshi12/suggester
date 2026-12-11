/* Pip: an original character. A suave bunny card dealer, drawn in code. */
var PIP = (function () {
  "use strict";
  var defs = '<svg class="defs" width="0" height="0" aria-hidden="true"><defs>' +
    '<linearGradient id="pFur" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#fae3cb"/><stop offset=".5" stop-color="#ebc8ab"/><stop offset="1" stop-color="#bd8876"/></linearGradient>' +
    '<linearGradient id="pEar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eeb2a3"/><stop offset="1" stop-color="#b96f78"/></linearGradient>' +
    '<linearGradient id="pSuit" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#465a78"/><stop offset=".5" stop-color="#2f3f5a"/><stop offset="1" stop-color="#1f2a3f"/></linearGradient>' +
    '<linearGradient id="pSleeve" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4c617f"/><stop offset="1" stop-color="#26344d"/></linearGradient>' +
    '<linearGradient id="pTrouser" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dccbad"/><stop offset="1" stop-color="#b59d79"/></linearGradient>' +
    '<linearGradient id="pVest" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8efdd"/><stop offset="1" stop-color="#dfcfb2"/></linearGradient>' +
    '<linearGradient id="pLens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a211f"/><stop offset=".6" stop-color="#4a3830"/><stop offset="1" stop-color="#8a6a54"/></linearGradient>' +
    '<linearGradient id="pDeck" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9b5c60"/><stop offset="1" stop-color="#733f4b"/></linearGradient>' +
    '<linearGradient id="pHat" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#c8ab87"/><stop offset=".5" stop-color="#a88763"/><stop offset="1" stop-color="#836446"/></linearGradient>' +
    '<pattern id="pCable" width="18" height="16" patternUnits="userSpaceOnUse" x="3"><path d="M4 0c0 6 8 5 8 10 0 3-2 4-4 6M12 0c0 3-2 4-4 5M4 16c0-3 1-4 3-6" stroke="#c2ad88" stroke-width="1.500" fill="none" stroke-linecap="round" opacity=".85"/><path d="M0 0v16" stroke="#c2ad88" stroke-width="1" opacity=".55"/></pattern>' +
    '<linearGradient id="pShirt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfaf4"/><stop offset="1" stop-color="#d8dfe6"/></linearGradient><linearGradient id="pGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8c49c"/><stop offset="1" stop-color="#a88b5e"/></linearGradient>' +
    '</defs></svg>';

  /* Head, shades and hat, 3/4 view. Used big on the page and small inside the scenes. */
  var head =
    '<g class="p-earL"><path d="M152 98C118 62 102 12 114-22c6-15 24-9 33 13 13 34 22 70 28 104z" fill="url(#pFur)"/><path d="M149 84C129 50 117 14 123-7c4-10 13-1 18 14 9 28 13 52 17 76z" fill="url(#pEar)"/><path d="M130 2c3 26 9 48 17 68M139 18c2 16 6 34 12 50" stroke="#fff0de" stroke-width="1.600" stroke-linecap="round" fill="none" opacity=".5"/></g>' +
    '<g class="p-earR"><path d="M182 92c1-42 10-80 31-100 19-17 44-4 55 21 9 22 10 40 2 45-10 6-19-11-29-26-9-11-17-1-21 14-4 17-6 32-8 48z" fill="url(#pFur)"/><path d="M229 1c17-1 31 19 36 40 1 9-4 7-8 1-11-18-19-27-31-25-8-1-5-14 3-16z" fill="url(#pEar)"/><path d="M234 9c12 3 20 12 25 24M205 30c-7 14-11 32-13 50" stroke="#fff0de" stroke-width="1.600" stroke-linecap="round" fill="none" opacity=".6"/></g>' +
    '<path d="M113 112c-12 34-8 69 13 90 16 16 43 23 69 20 28-2 58-12 66-33 7-16 0-31-15-40-8-10-7-22-7-37z" fill="url(#pFur)"/>' +
    '<path d="M113 112c-12 34-8 69 13 90 10 10 24 17 40 19-24-22-32-58-26-104z" fill="#b98878" opacity=".28"/>' +
    '<path d="M112 168l-11 5 12 5-13 8 15 4-10 11 17 1-5 11 19-5z" fill="#edceb3"/><path d="M126 176c3 8 8 15 15 20M120 186c4 7 9 12 15 16M142 190c5 5 11 8 18 10" stroke="#b98878" stroke-width="1.700" stroke-linecap="round" fill="none" opacity=".55"/><ellipse cx="176" cy="184" rx="13" ry="8" fill="#d9614f" opacity=".16"/>' +
    '<path d="M184 173c11-20 42-29 66-22 19 8 20 28 10 43-13 17-54 23-71 11-12-9-11-22-5-32z" fill="#fffaf3"/>' +
    '<path d="M192 205c17 8 48 4 62-9-4 14-24 24-44 24-12 0-18-7-18-15z" fill="#e4c3ae" opacity=".6"/>' +
    '<path d="M237 149c8-7 23-5 29 2 2 7-6 15-13 15-9 0-16-8-16-17z" fill="#b5596a"/><path d="M244 149c4-3 10-3 14 0-3 3-11 3-14 0z" fill="#f9d8d2"/><path d="M246 160q4 3 8 1" stroke="#7d3a4d" stroke-width="1.800" stroke-linecap="round" fill="none"/>' +
    '<path d="M253 166c0 9-5 14-13 18-13 6-28 3-36-6M199 175c4 2 6 6 5 11" stroke="#3b2d4b" stroke-width="3.200" stroke-linecap="round" fill="none"/>' +
    '<path d="M214 168q-26-8-50-5M213 173q-26-1-48 6M214 178q-22 4-40 15" stroke="#fff8ef" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M214 168q-26-8-50-5M213 173q-26-1-48 6M214 178q-22 4-40 15" stroke="#8d6a63" stroke-width=".9" stroke-linecap="round" fill="none"/><g fill="#b98878"><circle cx="222" cy="166" r="1.500"/><circle cx="228" cy="171" r="1.500"/><circle cx="221" cy="174" r="1.500"/></g><path d="M226 184l3 8 8-1 1-8z" fill="#fff"/><path d="M226 185l3 7 7-1 1-8M232 184l1 8" stroke="#d9c3b6" stroke-width="1" fill="none"/>' +
    /* shades */
    '<path d="M110 130l18 2v7l-18-3z" fill="#2a2139"/><path d="M124 125l64 4c4 0 5 6 3 14-4 18-15 27-31 26-21 0-34-13-36-32z" fill="url(#pLens)"/><path d="M198 129l42-5c5 1 5 8 3 16-4 14-13 20-25 19-13-1-20-11-22-23z" fill="url(#pLens)"/><path d="M124 125l64 4c4 0 5 6 3 14-4 18-15 27-31 26-21 0-34-13-36-32zM198 129l42-5c5 1 5 8 3 16-4 14-13 20-25 19-13-1-20-11-22-23z" stroke="#6b4630" stroke-width="3" fill="none"/><path d="M188 131q6-5 10 0" stroke="#6b4630" stroke-width="4" fill="none"/>' +
    '<path d="M136 134l20 1-12 21c-5-5-8-12-8-22zM162 136l7 0-14 27-6-3zM206 134l13-2-9 17c-3-4-4-9-4-15z" fill="#fff" opacity=".2"/>' +
    /* fedora */
    '<path d="M117 108c-2-28 8-50 26-55 14-4 20 7 33 7 14-4 29-9 43 2 12 10 15 28 17 46z" fill="url(#pHat)"/><path d="M143 53c14-4 20 7 33 7-12 8-22 22-25 46l-34 2c-2-28 8-50 26-55z" fill="#dcc19b" opacity=".45"/><path d="M176 60c-2 12-1 22 3 32" stroke="#6a4f36" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/>' +
    '<path d="M142 60c-9 10-13 24-13 38M214 62c7 8 10 18 11 28" stroke="#e0c8a4" stroke-width="2" stroke-linecap="round" fill="none" opacity=".55"/><path d="M117 90q59 13 117-2l3 18q-60 15-121 1z" fill="#2f3f5a"/><path d="M117 90q59 13 117-2l.500 4q-59 15-117.800 2z" fill="#5d7190" opacity=".7"/>' +
    '<path d="M78 112c10-13 40-7 98 0 54-7 92-21 112-14 8 5-3 16-25 23-44 13-114 17-158 6-17-4-29-10-27-15z" fill="url(#pHat)"/><path d="M78 112c10-13 40-7 98 0 54-7 92-21 112-14-30 0-66 13-112 19-46-5-80-9-98-5z" fill="#e0c8a4" opacity=".55"/>';

  var body =
    '<ellipse cx="184" cy="627" rx="120" ry="9" fill="#33283d" opacity=".15"/>' +
    '<circle cx="98" cy="424" r="20" fill="url(#pFur)"/><path d="M82 438l-8 2 3-8-9-2 6-7-7-6 9-3-3-9 9 2 3-8 7 6" fill="#f3d5bb"/><circle cx="87" cy="416" r="12" fill="#fff4e6"/><path d="M82 420q4-8 11-8M88 428q6-3 8-9" stroke="#d9b39a" stroke-width="1.500" stroke-linecap="round" fill="none"/>' +
    /* trousers */
    '<path d="M110 424l70 6-4 92c-2 34-7 60-11 78h-42c-5-46-13-110-13-176z" fill="url(#pTrouser)"/><path d="M176 430l70-6c2 66-1 130-2 176h-42c-10-40-24-110-26-170z" fill="url(#pTrouser)"/><path d="M144 440c2 60 2 110-1 158M214 440c4 60 8 110 9 158" stroke="#8f7855" stroke-width="1.800" opacity=".55" fill="none"/><path d="M122 588h44l-1 11h-42zM202 588h43l-1 11h-40z" fill="#cdb993"/><path d="M122 588h44M202 588h43" stroke="#8f7855" stroke-width="1.400" opacity=".7"/><path d="M128 462q12 6 26 2M222 470q12 2 20-4M126 530q10 5 24 1M224 534q10 2 18-3" stroke="#7d6748" stroke-width="1.600" stroke-linecap="round" fill="none" opacity=".22"/>' +
    /* penny loafers */
    '<path d="M122 594h44c3 10 3 20 1 28H90c-4-13 8-20 22-22z" fill="#8a5f43"/><path d="M90 622c-4-13 8-20 22-22 8-1 16 0 24 4-12 2-20 9-22 18z" fill="#a0714f"/><path d="M118 598l26 4-2 12-28-4z" fill="#6f4931"/><path d="M126 605l9 1.500" stroke="#3b271d" stroke-width="2" stroke-linecap="round"/><path d="M88 618h80v5c0 3-2 4-5 4H95c-5 0-8-4-7-9z" fill="#3b271d"/>' +
    '<path d="M202 594h44l12 6c16 4 28 10 25 22h-82c-2-9-2-18 1-28z" fill="#8a5f43"/><path d="M283 622c3-13-9-20-25-22-8-1-16 0-24 4 12 2 20 9 22 18z" fill="#a0714f"/><path d="M250 598l-26 4 2 12 28-4z" fill="#6f4931"/><path d="M242 605l-9 1.500" stroke="#3b271d" stroke-width="2" stroke-linecap="round"/><path d="M200 618h84c1 6-2 9-7 9h-72c-3 0-5-1-5-4z" fill="#3b271d"/>' +
    /* neck, waistcoat, shirt, tie */
    '<path d="M150 204l56 8 2 60-60-6z" fill="#c4937f"/>' +
    '<path d="M142 250h72l8 170q-42 12-86 0z" fill="url(#pVest)"/><path d="M142 250h72l8 170q-42 12-86 0z" fill="url(#pCable)"/><path d="M136 408q44 12 86 0M136 416q44 12 86 0" stroke="#c2ad88" stroke-width="1.600" fill="none"/>' +
    '<path d="M150 238h58l-30 27z" fill="#c4937f"/><path d="M148 244l30 18 32-18-32 88z" fill="#dde8f1"/><path d="M149 246l29 84 31-84" stroke="#fbf4e6" stroke-width="5" stroke-linejoin="round" fill="none"/><path d="M152 246l26 76 28-76" stroke="#c2ad88" stroke-width="1.200" fill="none"/><path d="M169 262h18l-4 13h-10zM173 275h10l7 36-12 15-12-15z" fill="#3f5a4e"/><path d="M175 284l9 6M172 296l14 8M175 306l9 5" stroke="#587567" stroke-width="1.600"/>' +
    '<path d="M150 232l28 30-15 16-19-32zM208 234l-30 28 17 16 18-32z" fill="#eaf1f7"/><path d="M163 278l15-16 17 16" stroke="#dcc5b8" stroke-width="1.500" fill="none"/>' +
    /* jacket */
    '<path d="M145 243c-28 8-50 14-55 37-6 44 8 106 11 156 18 7 36 9 50 9l-6-84 6-60z" fill="url(#pSuit)"/><path d="M212 243c26 8 44 14 50 37 8 44-4 106-6 156-16 7-32 9-46 9l4-84-4-60z" fill="url(#pSuit)"/>' +
    '<path d="M145 243l-20 29 12 11-9 9 25 58 5-56zM212 243l18 29-11 11 9 9-23 58-5-56z" fill="#3a4c69"/><path d="M145 243l-20 29 12 11M212 243l18 29-11 11" stroke="#7f93b0" stroke-width="1.600" fill="none"/>' +
    '<path d="M228 319l1-8 23 1-1 8z" fill="#fffaf3"/><path d="M226 317h28v3h-28z" fill="#1b2436"/><path d="M107 396h32v7h-32zM221 396h32v7h-32z" fill="#33445f" stroke="#1b2436" stroke-width="1.200"/><g fill="url(#pGold)"><circle cx="150" cy="380" r="3.200"/><circle cx="148" cy="406" r="3.200"/></g>' +
    '<path d="M91 290c-4 44 8 100 11 144" stroke="#7f93b0" stroke-width="2" fill="none" opacity=".5"/>';

  /* left arm cradles the deck; right forearm pulls a card off the top and flicks it */
  var deck = '<g transform="rotate(-10 178 352)"><g fill="#fffaf3" stroke="#d9c3b6" stroke-width="1"><rect x="163" y="327" width="46" height="62" rx="5"/><rect x="160" y="325" width="46" height="62" rx="5"/><rect x="157" y="323" width="46" height="62" rx="5"/><rect x="154" y="321" width="46" height="62" rx="5"/></g><rect x="151" y="318" width="46" height="62" rx="5" fill="url(#pDeck)" stroke="#fffaf3" stroke-width="2.500"/><path d="M174 330l11 19-11 19-11-19z" fill="none" stroke="#fffaf3" stroke-width="2"/><circle cx="174" cy="349" r="3" fill="#fffaf3"/></g>';
  var leftArm = '<path d="M108 258c-28 10-42 54-47 94-2 24 14 36 40 33l48-9-4-30-36 4c2-24 10-44 20-62z" fill="url(#pSleeve)"/><path d="M62 350c0-30 14-74 38-88" stroke="#7f93b0" stroke-width="2" fill="none" opacity=".6"/><path d="M143 345l11-2 5 32-11 2z" fill="#fffaf3"/><circle cx="152" cy="369" r="2.400" fill="url(#pGold)"/><g fill="url(#pGold)"><circle cx="130" cy="378" r="2"/><circle cx="123" cy="379" r="2"/><circle cx="116" cy="380" r="2"/></g><path d="M72 330q12 8 30 4M66 350q14 12 34 6" stroke="#1b2436" stroke-width="2" stroke-linecap="round" fill="none" opacity=".35"/>';
  var fingers = '<path d="M155 346c10-5 20-3 20 3 0 4-5 5-9 5 7 0 11 2 10 7 0 4-5 5-10 5 5 0 8 3 6 7-2 5-12 5-17-1z" fill="#edceb3"/><path d="M166 354h-6M166 366h-6" stroke="#b98878" stroke-width="1.500" stroke-linecap="round"/>';
  var upper = '<path d="M238 256c28 8 42 44 52 82 3 16-12 26-27 18-12-22-24-40-31-62z" fill="url(#pSleeve)"/>';
  var fore = '<g class="p-fore"><g class="p-held"><g transform="rotate(8 196 346)"><rect x="172" y="318" width="34" height="46" rx="4" fill="url(#pDeck)" stroke="#fffaf3" stroke-width="2.200"/><path d="M189 328l8 13-8 13-8-13z" fill="none" stroke="#fffaf3" stroke-width="1.600"/></g></g><path d="M272 328c20 2 26 26 10 36l-54 4-4-30z" fill="url(#pSleeve)"/><path d="M217 339l11-2 4 31-11 2z" fill="#fffaf3"/><path d="M214 340l5-1 4 31-5 1z" fill="#8d4a35"/><circle cx="217" cy="354" r="7" fill="url(#pGold)" stroke="#8d4a35" stroke-width="1"/><circle cx="217" cy="354" r="4.500" fill="#fffaf3"/><path d="M217 351v3h2.500" stroke="#33283d" stroke-width="1.100" fill="none"/><g fill="url(#pGold)"><circle cx="240" cy="363" r="2"/><circle cx="247" cy="362.500" r="2"/><circle cx="254" cy="362" r="2"/></g><path d="M220 341c-12-6-24-4-30 2-5 5-1 9 6 8-8 2-10 8-4 10-4 4 0 8 8 7l21-1z" fill="#edceb3"/><path d="M196 351h9M193 360h10" stroke="#b98878" stroke-width="1.500" stroke-linecap="round"/></g>';


  /* ---- the dealer only: no tie, open collar, shades off, slimmer cut. Everyone else keeps the outfit above. ---- */
  var dealer = (function () {
    var s0 = head.indexOf('<path d="M110 130l18 2'), s1 = head.indexOf('<path d="M117 108c-2-28');
    var face = head.slice(0, s0).replace(/<path d="M226 184l3 8[^>]*><path d="M226 185[^>]*>/, "").replace(/<ellipse cx="176" cy="184"[^>]*>/, ""), hat = head.slice(s1), shades = head.slice(s0, s1);
    function eye(x, y, k, look) {
      return '<g transform="translate(' + x + " " + y + ") scale(" + k + ' 1)"><path d="M-17 1C-11-9 8-11 17-3 14 8 6 12-2 12-10 12-15 7-17 1z" fill="#fffdf8"/><circle cx="' + look + '" cy="1.500" r="8.200" fill="#6f8f62"/><circle cx="' + look + '" cy="1.500" r="8.200" fill="none" stroke="#3f5a3c" stroke-width="1.500"/><circle cx="' + (look + .5) + '" cy="1.500" r="4" fill="#231a1c"/><circle cx="' + (look + 3) + '" cy="-.500" r="1.800" fill="#fff"/>' +
        '<path d="M-19 1C-13-14 9-16 19-4 9-5-6-5-19 1z" fill="#d9ae92"/><path d="M-21 2C-10-5 7-6 19-3" stroke="#33231f" stroke-width="3.600" stroke-linecap="round" fill="none"/></g>';
    }
    var dHead = face + '<g class="p-open">' + eye(154, 148, 1.050, 5) + eye(209, 143, .82, 4) + '</g><g class="p-shut" stroke="#33231f" stroke-width="4" stroke-linecap="round" fill="none"><path d="M138 146q15 9 31 1M197 143q12 8 24 0"/></g><g class="p-shades"><g transform="translate(17 43) scale(.9 .88) rotate(1 170 130)">' + shades + '</g></g>' +
      '<g class="p-brow1"><path d="M134 133c10-4 22-3 34 3" stroke="#5a3d33" stroke-width="5.500" stroke-linecap="round" fill="none"/></g><g class="p-brow2"><path d="M197 128c7-8 18-9 26-4" stroke="#5a3d33" stroke-width="5" stroke-linecap="round" fill="none"/></g>' +
      '<g transform="translate(-1 -8) rotate(-4 180 110)">' + hat + "</g>";
    var f0 = body.indexOf('<path d="M122 594h44'), shoes = body.slice(f0, body.indexOf('<path d="M150 204')), cut = shoes.indexOf('<path d="M202 594');
    var dBody = '<ellipse cx="186" cy="627" rx="112" ry="8" fill="#33283d" opacity=".15"/>' +
      '<g transform="translate(22 6)">' + body.slice(body.indexOf('<circle cx="98" cy="424"'), body.indexOf('<path d="M110 424')) + "</g>" +
      /* long, slim trousers; weight on one hip */
      '<path d="M134 408h90c4 16 9 30 10 48 2 50 6 96 13 142h-35c-6-46-16-92-30-134-3 44-6 90-9 134h-35c-6-46-12-92-13-138 0-20 5-36 9-52z" fill="url(#pTrouser)"/><path d="M182 464c-6-14-8-30-6-46" stroke="#8f7855" stroke-width="1.800" stroke-linecap="round" fill="none" opacity=".6"/><path d="M148 428c-3 60 2 116 8 168M214 428c6 60 12 116 16 168" stroke="#8f7855" stroke-width="1.700" opacity=".5" fill="none"/><path d="M138 589h35M211 589h35" stroke="#8f7855" stroke-width="1.400" opacity=".7"/>' +
      '<g transform="translate(7 0)">' + shoes.slice(0, cut) + '</g><g transform="translate(4 0)">' + shoes.slice(cut) + "</g>" +
      /* neck, chest, open white shirt */
      '<path d="M159 200l40 6c0 18 4 30 16 38l-36 96-36-96c12-8 16-22 16-44z" fill="#dcb094"/><path d="M159 214c12 10 28 12 40 6l1 12c-12 10-30 8-41-4z" fill="#8d5a4a" opacity=".35"/><path d="M152 252c8 6 18 8 25 5M207 252c-8 6-16 8-23 5" stroke="#a97a66" stroke-width="2" stroke-linecap="round" fill="none" opacity=".8"/><path d="M180 270v30" stroke="#a97a66" stroke-width="1.600" stroke-linecap="round" fill="none" opacity=".4"/>' +
      '<path d="M146 242c6 30 18 62 33 90 16-28 28-60 34-90l10 6 2 164h-92l2-164z" fill="#fcf9f3"/><path d="M179 332l1 78" stroke="#d8ccbb" stroke-width="1.600"/><g fill="#d8ccbb"><circle cx="184" cy="396" r="1.800"/></g><path d="M140 392c10 6 18 8 26 8M220 390c-8 6-14 8-20 9" stroke="#d8ccbb" stroke-width="1.600" stroke-linecap="round" fill="none"/>' +
      '<path d="M152 228c-8 6-14 14-16 24l24 34c2-8 3-14 2-20-6-12-9-24-10-38zM206 230c8 6 14 13 16 22l-24 34c-2-8-3-14-2-20 6-11 9-23 10-36z" fill="#fff"/><path d="M160 286c2-8 3-14 2-20M198 286c-2-8-3-14-2-20" stroke="#d8ccbb" stroke-width="1.400" fill="none"/>' +
      /* belt */
      '<path d="M133 405h92l1 12h-94z" fill="#6f4931"/><rect x="172" y="403" width="17" height="16" rx="3" fill="none" stroke="url(#pGold)" stroke-width="2.800"/>' +
      /* blazer: wide shoulder, narrow waist */
      '<path d="M146 238c-26 6-48 10-58 30 2 40 18 74 31 106 4 14-3 36-8 60 14 7 28 8 38 5-3-62-6-120-3-201z" fill="url(#pSuit)"/><path d="M212 238c26 6 48 10 58 30-2 40-16 74-29 106-4 14 3 36 8 60-14 7-28 8-38 5 3-62 4-120 1-201z" fill="url(#pSuit)"/>' +
      '<path d="M146 238l-24 30 14 12-10 9 24 74c1-42 0-84-4-125zM212 238l22 30-13 12 10 9-22 74c-1-42 0-84 3-125z" fill="#3a4c69"/><path d="M146 238l-24 30 14 12M212 238l22 30-13 12" stroke="#7f93b0" stroke-width="1.600" fill="none"/><path d="M119 398l26 3M217 401l24-3" stroke="#1b2436" stroke-width="2.600" stroke-linecap="round"/><circle cx="144" cy="386" r="3" fill="url(#pGold)"/>';
    var dLeft = '<path d="M114 246c-26 4-38 26-45 54-7 26-12 46-11 62 2 18 16 25 38 21l49-9-5-31-36 4c3-20 12-38 22-56z" fill="url(#pSleeve)"/><path d="M62 352c2-30 14-72 34-92" stroke="#7f93b0" stroke-width="2" stroke-linecap="round" fill="none" opacity=".65"/><path d="M76 336q12 8 26 8" stroke="#1b2436" stroke-width="2" stroke-linecap="round" fill="none" opacity=".35"/>' + leftArm.slice(leftArm.indexOf('<path d="M143 345'), leftArm.indexOf('<path d="M72 330'));
    var dUpper = '<path d="M236 246c26 4 36 24 43 50 6 20 11 34 11 46 0 18-19 25-31 13-9-20-17-38-29-58z" fill="url(#pSleeve)"/>';
    return dBody + dLeft + deck + fingers + '<g transform="translate(25 31) scale(.86)"><g class="p-head"><g class="p-tilt">' + dHead + "</g></g></g>" + dUpper + fore;
  })();

  /* ---- Pip at work: no hat, shirt and loose tie. `tired` before the first tap, `awake` after. ---- */
  var office = (function () {
    var face = head.slice(0, head.indexOf('<path d="M110 130l18 2')).replace(/<path d="M226 184l3 8[^>]*><path d="M226 185[^>]*>/, "");
    var SKULL = '<path d="M113 112c-12 34-8 69', GRIN = "M253 166c0 9-5 14-13 18-13 6-28 3-36-6M199 175c4 2 6 6 5 11";
    /* no hat here, so the head needs a top: close the same outline with a round crown */
    var OPEN_TOP = "-15-40-8-10-7-22-7-37z", CROWN = "-15-40-8-10-7-22-7-37C239 74 214 52 175 52S113 76 113 112z";
    var SIDE = "-26-104z", SIDE_UP = "-26-104c-2-20 4-38 14-50-24 8-38 24-41 45z";
    var dome = '<path d="M166 58c-8-12-4-24 8-28-2 7 1 11 6 12 1-9 9-14 18-13-6 5-7 11-4 18z" fill="#e2b99b"/>';
    function bare(mouth, earL, earR) {
      return face.replace('<g class="p-earL">', '<g transform="' + earL + '">').replace('<g class="p-earR">', '<g transform="' + earR + '">').replace(SKULL, dome + SKULL).replace(OPEN_TOP, CROWN).replace(SIDE, SIDE_UP).replace(GRIN, mouth);
    }
    var tiredEyes = '<g><path d="M136 146c8-4 22-4 32 1-2 12-9 17-17 17-9 0-14-8-15-18z" fill="#f7f1ea"/><circle cx="155" cy="153" r="7.500" fill="#6f8f62"/><circle cx="156" cy="154" r="3.800" fill="#231a1c"/><path d="M134 147c4-14 30-16 37 0-10 5-27 6-37 0z" fill="#cfa389"/><path d="M134 147c10 6 27 6 37 0" stroke="#33231f" stroke-width="3.400" stroke-linecap="round" fill="none"/><path d="M139 168c7 6 19 6 26 0M143 174c5 3 12 3 17 0" stroke="#a0705f" stroke-width="2.200" stroke-linecap="round" fill="none"/>' +
      '<path d="M196 142c6-4 18-4 25 0-1 11-7 15-13 15-7 0-11-6-12-15z" fill="#f7f1ea"/><circle cx="211" cy="149" r="6.200" fill="#6f8f62"/><circle cx="212" cy="150" r="3.200" fill="#231a1c"/><path d="M195 143c3-12 23-14 28-1-8 5-20 5-28 1z" fill="#cfa389"/><path d="M195 143c8 4 20 4 28-1" stroke="#33231f" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M134 130c9-7 20-9 30-7M200 124c7-2 15 0 21 5" stroke="#7a5647" stroke-width="4.600" stroke-linecap="round" fill="none"/></g>';
    var wideEyes = '<ellipse cx="153" cy="146" rx="16" ry="18" fill="#fffdf8"/><ellipse cx="209" cy="142" rx="12.500" ry="16" fill="#fffdf8"/><circle cx="158" cy="147" r="9" fill="#6f8f62"/><circle cx="213" cy="143" r="7.600" fill="#6f8f62"/><circle cx="159" cy="147" r="5" fill="#231a1c"/><circle cx="214" cy="143" r="4.200" fill="#231a1c"/><circle cx="162" cy="143" r="2.400" fill="#fff"/><circle cx="216" cy="140" r="2" fill="#fff"/><path d="M137 141c5-15 25-18 33-2M196 137c4-13 20-15 27-2" stroke="#33231f" stroke-width="3.600" stroke-linecap="round" fill="none"/><path d="M132 118c9-9 23-11 34-5M198 111c8-7 19-6 26 2" stroke="#5a3d33" stroke-width="5" stroke-linecap="round" fill="none"/>';
    var shirt = '<path d="M150 204l56 8 4 50-66-4z" fill="#c4937f"/><path d="M84 420c-6-76 2-134 60-168l34 22 36-22c52 30 62 92 58 168z" fill="url(#pShirt)"/><path d="M178 290v130M112 300c-4 30-4 60-2 90M246 300c4 30 4 60 3 90" stroke="#c9bda9" stroke-width="2" stroke-linecap="round" fill="none" opacity=".8"/><path d="M146 234l-14 22 28 30 18-18zM210 236l14 20-28 30-18-18z" fill="#fff"/><path d="M160 286l18-18 18 18" stroke="#cbbfae" stroke-width="1.800" fill="none"/>' +
      '<g transform="rotate(7 180 290)"><path d="M168 284h22l-5 15h-13z" fill="#3f5a4e"/><path d="M173 299h11l11 70-16 16-14-16z" fill="#48665a"/><path d="M170 316l18 8M168 336l22 9" stroke="#6b8a7c" stroke-width="2.400"/></g>';
    var tired = '<g class="o-breath">' + shirt + '<path d="M106 262c-24 10-36 34-42 62l26 14c10-20 22-34 34-44z" fill="url(#pShirt)"/></g>' +
      '<g class="o-droop"><g transform="rotate(-9 178 216) translate(2 12)">' + bare("M250 167c0 6-3 9-8 10-13-4-29-1-39 10", "rotate(-58 150 100)", "translate(6 6) rotate(16 196 92)") + tiredEyes + '</g></g>' +
      '<path d="M58 372c-2-50 8-110 30-150l34 12c-12 42-22 92-24 138z" fill="url(#pShirt)"/><path d="M70 350c2-40 12-84 26-118" stroke="#c9bda9" stroke-width="2" fill="none" opacity=".8"/><path d="M84 236c-8-18 2-36 20-38 16-2 28 8 28 22 0 12-8 20-20 24z" fill="#edceb3"/><path d="M112 204c8 3 13 9 13 17M104 212c7 2 11 7 12 13" stroke="#b98878" stroke-width="2" stroke-linecap="round" fill="none"/>';
    var awake = shirt + '<path d="M112 258c-34 10-56 46-58 84 6 26 44 34 68 34l4-34c-14-2-26-8-28-16 4-16 14-28 26-38z" fill="url(#pShirt)"/><path d="M66 340c2-24 14-48 32-62" stroke="#c9bda9" stroke-width="2" fill="none" opacity=".8"/>' +
      '<g class="o-head">' + bare("M256 164c-2 8-8 12-14 13-14 3-30 1-42-5M194 168c3 1 6 3 6 7", "rotate(-6 150 100)", "rotate(-8 196 92)") + '<path d="M202 175c14 6 32 6 44 0 2 14-8 24-21 24-12 0-22-9-23-24z" fill="#7d2440"/><path d="M211 190c6-5 20-5 26 0-4 6-8 9-14 9-5 0-9-3-12-9z" fill="#d9727f"/><path d="M214 178h18l-1 8h-16z" fill="#fff"/><path d="M223 179v7" stroke="#d9c3b6"/>' + wideEyes + '</g>';
    return { tired: tired, awake: awake };
  })();

  /* the hat tip: one hand on the brim, the other in his pocket */
  var pocketArm = '<path d="M238 254c30 8 46 46 54 96 4 30 4 60-2 92h-40c4-50 2-100-18-134z" fill="url(#pSleeve)"/>' + '<path d="M262 276c14 22 22 52 25 90" stroke="#7f93b0" stroke-width="2" stroke-linecap="round" fill="none" opacity=".6"/><path d="M250 330q14 8 30 2" stroke="#1b2436" stroke-width="2" stroke-linecap="round" fill="none" opacity=".35"/>';
  var tipArm = '<path d="M144 243C92 249 44 270 22 300c-10 14-8 30 6 34 26 6 66-2 92-18z" fill="url(#pSleeve)"/><path d="M15 318c3-50 20-104 36-150l36 10c-6 42-12 84-20 124-7 30-53 40-52 16z" fill="url(#pSleeve)"/>' +
    '<path d="M22 312c4-46 18-92 32-134" stroke="#7f93b0" stroke-width="2.200" stroke-linecap="round" fill="none" opacity=".7"/><path d="M66 300q-8 12-24 16M60 284q-6 8-16 10" stroke="#1b2436" stroke-width="2" stroke-linecap="round" fill="none" opacity=".4"/><g fill="url(#pGold)"><circle cx="80" cy="190" r="2.200"/><circle cx="78" cy="199" r="2.200"/><circle cx="76" cy="208" r="2.200"/></g>' +
    '<path d="M49 170l5-17 37 10-4 17z" fill="#fffaf3"/><circle cx="82" cy="170" r="2.400" fill="url(#pGold)"/>';
  var tipHand = '<path d="M55 155c-5-18 0-34 13-41 7-4 13-2 14 4l16-8c8-3 12 5 6 10l-13 8 13-2c8 0 9 9 1 11l-13 4 8 1c6 2 5 9-1 10l-8 1c-2 4-2 8-1 12z" fill="#edceb3"/><path d="M82 119l-8 6M91 129l-11 4M92 141l-10 2" stroke="#b98878" stroke-width="1.700" stroke-linecap="round"/>';

  return {
    defs: defs,
    office: office,
    hatTip: function (x, y, s) { return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + body.slice(body.indexOf('<path d="M110 424')) + pocketArm + tipArm + '<g class="p-nod">' + head + tipHand + "</g></g>"; },
    full: '<svg class="pip" id="pip" viewBox="0 0 270 676" role="img" aria-label="Pip, a suave bunny in a felt hat, a navy blazer and an open-collared white shirt, dealing cards"><g transform="translate(-40 44)">' + dealer + "</g></svg>",
    head: function (x, y, s) { return '<g transform="translate(' + x + " " + y + ") scale(" + s + ') translate(-180 -222)">' + head + "</g>"; }
  };
})();
