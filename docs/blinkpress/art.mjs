// Original procedurally drawn block print. No imported imagery, fonts or remote assets.
import { palettes, titleFor } from './press.mjs';

const W = 1240, H = 900;
const TAU = Math.PI * 2;
function stream(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function brush(c, p) {
  function line(x1, y1, x2, y2, col, w = 1) {
    c.strokeStyle = col; c.lineWidth = w;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  function shape(d, col, edge, weight = 1) {
    const path = new Path2D(d);
    if (col) { c.fillStyle = col; c.fill(path); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = weight; c.stroke(path); }
  }
  function rect(x, y, w, h, col) {
    c.fillStyle = col; c.fillRect(x, y, w, h);
  }
  function oval(x, y, rx, ry, col) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fillStyle = col; c.fill();
  }
  function within(d, draw) {
    c.save(); c.clip(new Path2D(d)); draw(); c.restore();
  }
  function at(x, y, factor, draw, angle = 0) {
    c.save(); c.translate(x, y); c.rotate(angle); c.scale(factor, factor); draw(); c.restore();
  }
  function scatter(d, x, y, w, h, count, color, seed = 4) {
    const r = stream(seed);
    within(d, () => {
      for (let i = 0; i < count; i++) {
        const u = x + w * r(), v = y + h * r();
        const l = 4 + 23 * r();
        line(u, v, u + l, v - l * (0.2 + r() * 0.7), color, 0.7 + r() * 2.5);
      }
    });
  }
  return { c, p, line, shape, rect, oval, within, at, scatter };
}

function daylight(b, variant) {
  const { c, p, rect, oval, shape, line, at } = b;
  const r = stream(413);
  rect(0, 0, W, H, p.sky);
  // Coarse two-color screen, kept faint behind the ink.
  c.save();
  for (let row = 0; row < 52; row++) {
    const y = 9 * row;
    c.globalAlpha = 0.105 * (1 - row / 55);
    for (let x = 9 * (row % 2) / 2; x < W; x += 9) oval(x, y, 1.55, 1.25, p.deep);
  }
  c.restore();
  const x = 415, y = 262;
  if (variant === 2) {
    at(x, y, 1, () => {
      for (let i = 0; i < 28; i++) {
        c.rotate(TAU / 28);
        shape('M-8 -86 L-32 -1050 L38 -1050 L8 -86Z', p.paper);
      }
      for (let i = 0; i < 28; i++) {
        c.rotate(TAU / 28);
        line(0, -105, 0, -340, p.warm, 2.4);
      }
      oval(0, 0, 113, 113, p.sky);
      oval(0, 0, 100, 100, p.sun);
    });
  } else if (variant === 1) {
    at(x, y, 1, () => {
      shape('M-6 -168 A168 168 0 1 0 166 26 A145 145 0 0 1 -6 -168Z', p.sun);
      for (let i = 0; i < 24; i++) {
        const sx = -345 + r() * 905, sy = -235 + r() * 285;
        if (sx * sx + sy * sy < 29000) continue;
        at(sx, sy, 0.35 + r() * 0.78, () => {
          shape('M0 -16 Q2 -2 12 0 Q2 2 0 16 Q-2 2 -12 0 Q-2 -2 0 -16', p.deep);
        });
      }
      shape('M79 -117 Q82 -81 111 -77 Q82 -74 79 -37 Q76 -73 47 -77 Q76 -81 79 -117', p.paper);
    }, -0.19);
  } else {
    oval(x, y, 169, 169, p.sun);
    c.save(); c.beginPath(); c.arc(x, y, 168, 0, TAU); c.clip();
    for (let j = 0; j < 26; j++) {
      const yy = y + 12 + j * 7.6;
      line(x - 170, yy, x + 170, yy, p.warm, 0.55 + j * 0.13);
    }
    c.restore();
  }
  // Long, carved cloud edges leave gaps around the sky's focal point.
  const wisps = [
    [-57, 167, 0.73], [765, 132, 0.55], [1095, 88, 0.49],
    [539, 281, 0.72], [-56, 327, 0.9], [987, 292, 0.92]
  ];
  for (const [u, v, k] of wisps) at(u, v, k, () => {
    shape('M-40 0 C18 -3 47 -5 88 -6 Q105 -16 131 -16 Q159 -28 182 -23 Q202 -31 241 -27 Q277 -23 291 -14 Q319 -16 334 -8 L446 -3 L504 -1 L369 1 L140 2Z', p.paper);
    line(1, 11, 285, 9, p.paper, 3.4);
    line(223, 16, 403, 15, p.paper, 2);
    line(130, -37, 258, -38, p.paper, 2);
  });
  for (let j = 0; j < 37; j++) {
    const u = r() * W, v = 342 + r() * 115;
    rect(u, v, 10 + 210 * r(), 1.1 + 5 * r(), r() < 0.7 ? p.paper : p.warm);
  }
}

function distantHills(b) {
  const { p, shape, line, scatter, at, rect } = b;
  const r = stream(93);
  const ridge = 'M-30 314 L27 294 L72 323 L130 307 L189 343 L244 355 L286 384 L311 382 L373 411 L406 415 L450 436 L500 442 L562 421 L610 405 L660 412 L749 370 L822 354 L864 372 L938 344 L991 354 L1038 323 L1072 324 L1168 268 L1262 260 V540 H-30Z';
  shape(ridge, p.fog);
  scatter(ridge, -20, 285, 1280, 215, 440, p.paper);
  const cliff = 'M-10 347 L24 338 L42 349 L104 355 L143 397 L184 413 L214 411 L251 426 L283 444 L341 455 L386 467 L425 479 L519 483 L546 478 L620 452 L682 449 L755 415 L810 412 L880 396 L1054 360 L1095 368 L1244 314 L1250 535 L-10 535Z';
  shape(cliff, p.far);
  scatter(cliff, -20, 322, 1280, 205, 540, p.fog, 9);
  shape('M-7 402 L61 395 L110 411 L157 450 L226 472 L263 475 L322 492 L379 498 L394 509 L426 518 L-7 527Z', p.teal);
  for (let j = 0; j < 17; j++) {
    const x = r() * 758, y = 468 + r() * 53;
    line(x, y, x + 12 + r() * 124, y, p.sky, 0.6 + 2 * r());
  }
  rect(0, 515, W, H - 515, p.sea);
  rect(0, 515, W, 7, p.paper);
  rect(0, 523, W, 5, p.fog);
  for (let j = 0; j < 8; j++) {
    const x = 35 + r() * 616, y = 528 + r() * 15;
    at(x, y, 0.26 + 0.36 * r(), () => {
      shape('M-64 3 L-57 -3 L-29 -6 L-13 -15 L15 -13 L39 -4 L72 2Z', p.deep);
      line(-50, 5, 52, 5, p.foam, 2);
    });
  }
}

function sea(b) {
  const { c, p, line, shape, oval } = b;
  const r = stream(380);
  for (let j = 0; j < 330; j++) {
    const x = r() * W, y = 530 + r() * 228;
    const l = 23 + r() * 159;
    const col = [p.teal, p.foam, p.teal, p.deep][j % 4];
    line(x, y, x + l, y - 1 - (y - 530) * 0.021, col, 0.7 + r() * (y - 455) * 0.027);
  }
  for (let j = 0; j < 59; j++) {
    const y = 522 + 220 * r(), w = (y - 505) * 1.22;
    const x = 434 + (r() - 0.5) * w;
    line(x, y, x + 12 + 99 * r(), y - 1.4, j % 4 === 0 ? p.warm : p.paper, 0.5 + 5 * r());
  }
  c.save();
  for (let i = 0; i < 18; i++) {
    const y = 621 + i * 23;
    for (let j = 0; j < 10; j++) {
      const x = (j * 184) - 220 + r() * 120;
      const h = 12 + r() * 41;
      c.save(); c.translate(x, y); c.scale(0.6 + r() * 1.28, h / 46);
      shape('M-20 22 Q65 19 112 -16 Q146 -41 207 10 Q173 -1 135 -2 Q89 23 -20 22Z', i % 2 ? p.teal : p.deep);
      shape('M15 20 Q64 19 121 -22 Q136 -32 168 -15 Q132 -26 117 -9 Q84 16 15 20Z', i % 4 ? p.foam : p.paper);
      c.restore();
    }
  }
  c.restore();
  for (let j = 0; j < 36; j++) {
    const x = r() * W, y = 592 + r() * 260;
    oval(x, y, 4 + r() * 18, r() * 2, p.foam);
  }
}

function pine(b, x, y, h, color, lean = 0) {
  const { line, shape, at } = b;
  const r = stream(Math.floor(h * 34 + x));
  at(x, y, h / 100, () => {
    line(0, 2, 0, -96, color, 4);
    for (let i = 0; i < 11; i++) {
      const y0 = -99 + i * 6.4, d = 2.3 + r() * 5 + i * 1.42;
      shape('M0 ' + y0 + ' Q' + d * 0.46 + ' ' + (y0 + 12) + ' ' + d + ' ' + (y0 + 17) + ' L1 ' + (y0 + 13) + ' L' + -d * 1.2 + ' ' + (y0 + 16) + 'Z', color);
    }
  }, lean);
}

function beacon(b) {
  const { p, rect, oval, shape, line, at, within } = b;
  const tower = 'M-23 -171 H23 L45 0 H-43Z';
  shape(tower, p.paper, p.ink, 4);
  within(tower, () => {
    rect(-42, -126, 84, 32, p.sun);
    rect(-42, -53, 84, 27, p.sun);
    shape('M9 -172 L19 0 H60 L38 -180Z', p.deep);
    for (let i = 0; i < 16; i++) line(17 + i * 1.2, -148 + 10 * i, 47, -151 + 10 * i, p.ink, 1.4);
  });
  rect(-34, -174, 68, 8, p.ink);
  rect(-25, -165, 50, 6, p.deep);
  rect(-19, -214, 38, 40, p.ink);
  rect(-14, -205, 29, 23, p.warm);
  rect(-11, -203, 13, 19, p.paper);
  rect(-2, -207, 3, 26, p.ink);
  shape('M-26 -210 Q-20 -226 -2 -230 Q15 -228 25 -210 Z', p.sun, p.ink, 3.8);
  line(-1, -248, -1, -230, p.ink, 3);
  oval(-1, -241, 4, 4, p.ink);
  rect(-35, -190, 70, 2.8, p.ink);
  for (let j = -3; j <= 3; j++) rect(11 * j - 1.25, -190, 2.5, 18, p.ink);
  rect(-11, -144, 8, 15, p.deep);
  rect(-14, -83, 10, 17, p.deep);
  shape('M-17 -2 V-23 Q-9 -34 -1 -23 V-2Z', p.ink);
  at(58, -17, 1, () => {
    rect(-13, -34, 76, 53, p.paper);
    rect(35, -36, 28, 55, p.deep);
    shape('M-23 -31 L9 -60 H53 L73 -31Z', p.sun, p.ink, 3.4);
    shape('M8 -58 L36 -31 H-19Z', p.paper, p.ink, 3);
    rect(4, -21, 10, 21, p.ink);
    rect(45, -22, 8, 11, p.warm);
    rect(46, -67, 8, 22, p.ink);
  });
}

function mill(b) {
  const { c, p, rect, shape, line, oval } = b;
  shape('M-25 -154 H31 L57 3 H-54Z', p.paper, p.ink, 4);
  shape('M15 -150 L25 0 H57 L31 -149Z', p.deep);
  shape('M-42 -148 Q-3 -216 43 -148Z', p.sun, p.ink, 5);
  rect(-9, -36, 18, 35, p.ink);
  rect(-11, -88, 13, 19, p.deep);
  rect(-55, -64, 112, 7, p.ink);
  c.save(); c.translate(-8, -141); c.rotate(0.55);
  for (let j = 0; j < 4; j++) {
    c.rotate(TAU / 4);
    line(0, 0, 0, -130, p.ink, 6.3);
    shape('M1 -129 H27 L19 -35 H1Z', p.sun, p.ink, 3);
    for (let i = 0; i < 7; i++) line(2, -120 + i * 12, 26 - i, -120 + i * 12, p.paper, 1.9);
  }
  oval(0, 0, 12, 12, p.ink); oval(0, 0, 5, 5, p.paper);
  c.restore();
}

function coast(b, variant) {
  const { p, shape, scatter, at, line, within } = b;
  const r = stream(222);
  for (let j = 0; j < 40; j++) {
    const x = 1058 + r() * 192;
    pine(b, x, 417 - (x - 1058) * 0.26, 42 + r() * 69, p.deep, -0.07);
  }
  if (variant === 0) at(943, 395, 1.14, () => beacon(b));
  if (variant === 1) at(939, 399, 1.04, () => mill(b));
  if (variant === 2) {
    for (const [x, h, k] of [[1003, 227, 0.08], [901, 205, -0.065], [856, 134, -0.05], [943, 282, -0.12], [1053, 161, 0.08]]) {
      pine(b, x, 419, h, p.ink, k);
    }
  }
  for (let i = 0; i < 8; i++) pine(b, 805 + 17 * i, 429 - 3.4 * i, 39 + r() * 68, p.deep, -0.04);
  const grass = 'M592 562 L644 498 L706 470 L747 461 L794 415 L834 412 L884 385 L1025 386 L1091 371 L1164 363 L1243 366 V582Z';
  shape(grass, p.teal);
  scatter(grass, 621, 360, 640, 165, 342, p.foam, 11);
  const head = 'M504 574 L544 553 L598 551 L638 515 L671 515 L684 494 L727 478 L787 478 L809 452 L866 439 L882 419 L962 403 L1056 421 L1109 405 L1170 423 L1252 389 L1252 645 L1174 633 L1129 611 L1054 615 L993 593 L953 600 L921 575 L808 581 L758 563 L709 582 L632 572Z';
  shape(head, p.deep);
  within(head, () => {
    for (let i = 0; i < 33; i++) {
      const x = 545 + 22 * i + 8 * r(), y = 430 + 121 * r();
      at(x, y, 0.6 + r(), () => {
        shape('M0 -109 L59 -130 L48 -73 L12 -31 L5 6 L-24 47 L-28 105 L-39 97 L-45 52 L-30 -12 Z', i % 2 ? p.sea : p.ink);
        line(0, -105, -42, 40, p.far, 2.3);
        line(4, -105, -37, 28, p.teal, 1.6);
      }, 0.09 * r());
    }
  });
  shape('M596 565 L682 539 L706 517 L735 521 L793 485 L824 483 L854 459 L948 449 L898 495 L859 522 L802 524 L758 555 L708 552 L697 571Z', p.ink);
  scatter(head, 656, 403, 588, 239, 177, p.sea, 14);
  for (const [x, y, w] of [[748, 581, 97], [1133, 622, 143], [904, 597, 98], [566, 575, 80]]) {
    at(x, y, w / 120, () => {
      shape('M-97 3 Q-53 -3 -35 -17 L-9 -11 L24 -26 L30 -7 L60 -10 L100 1Z', p.ink);
      line(-114, 5, 101, 3, p.paper, 4);
      line(-51, 12, 75, 9, p.foam, 3);
    });
  }
}

function sail(b) {
  const { p, shape, line, rect, within } = b;
  line(-23, -255, -23, 0, p.ink, 6);
  line(-20, -232, 110, -14, p.ink, 2.5);
  line(-23, -223, -138, -10, p.ink, 2);
  shape('M-29 -229 Q-72 -141 -146 -35 Q-91 -50 -31 -30 Z', p.paper, p.ink, 2.5);
  shape('M-13 -219 Q95 -111 99 -39 Q52 -59 -12 -32 Z', p.sun, p.ink, 2.6);
  const main = 'M-11 -208 Q24 -119 1 -47 Q48 -59 90 -49 Q79 -111 -11 -208Z';
  shape(main, p.paper);
  within(main, () => {
    for (let j = 0; j < 10; j++) line(-7, -198 + 18 * j, 105, -208 + 17 * j, p.sky, 1.75);
  });
  shape('M-31 -206 Q-55 -133 -112 -56 L-88 -61 Q-62 -93 -31 -206Z', p.warm);
  line(-69, -115, -32, -113, p.warm, 2.2);
  line(-88, -91, -32, -90, p.warm, 2.2);
  shape('M-24 -253 L-24 -228 Q-53 -242 -86 -231 Q-58 -254 -24 -253Z', p.sun, p.ink, 2);
  rect(-43, -25, 71, 19, p.paper);
  rect(-49, -28, 87, 5, p.ink);
  rect(-31, -22, 14, 9, p.ink); rect(-11, -22, 22, 9, p.ink);
  shape('M-165 -25 Q-57 -8 126 -22 L101 7 H-111Z', p.ink);
  shape('M-133 -16 Q-56 -6 100 -14 L91 -7 Q-12 -3 -125 -13Z', p.sun);
  line(-162, 8, 125, 7, p.paper, 4);
}

function whale(b) {
  const { p, shape, line, oval, at } = b;
  const tail = 'M-27 23 Q-32 -77 -81 -93 Q-149 -117 -163 -184 Q-131 -163 -90 -166 Q-48 -174 -5 -129 Q30 -180 96 -187 Q132 -190 159 -217 Q148 -132 88 -111 Q38 -87 34 14Z';
  shape(tail, p.ink);
  shape('M-149 -169 Q-135 -150 -89 -153 Q-42 -158 -7 -116 Q-46 -147 -86 -143 Q-120 -132 -149 -169Z', p.teal);
  shape('M9 -116 Q49 -172 100 -172 Q134 -175 150 -196 Q132 -152 97 -149 Q58 -150 9 -116Z', p.sea);
  shape('M-90 -106 Q-53 -105 -40 -84 Q-12 -55 -16 2 H-33 Q-36 -79 -90 -106Z', p.foam);
  for (let j = 0; j < 7; j++) {
    line(-17 + 4 * j, -35 - 11 * j, -10 + 6 * j, -4, p.deep, 2.8);
  }
  const r = stream(545);
  for (let i = 0; i < 66; i++) {
    const x = (r() < 0.5 ? 1 : -1) * (32 + 112 * r());
    const y = -119 * r() * Math.min(1, Math.abs(x) / 100);
    oval(x, y, 1 + r() * 2.8, 3 + r() * 5.5, p.paper);
  }
  at(2, 5, 1.13, () => shape('M-108 4 Q-72 -4 -54 -22 Q-49 -11 -42 -31 Q-22 -2 -14 -22 Q6 -1 22 -32 Q29 -14 51 -27 Q65 -8 122 0Z', p.paper));
}

function trawler(b) {
  const { p, rect, line, shape, oval } = b;
  line(-95, -22, 49, -159, p.ink, 3);
  line(47, -176, 47, -17, p.ink, 7);
  line(48, -144, 130, -55, p.ink, 3);
  line(-63, -70, -155, -125, p.ink, 7);
  line(-151, -124, -134, -36, p.ink, 3);
  line(-119, -111, -110, -40, p.ink, 2);
  line(-151, -127, 47, -157, p.ink, 2.3);
  rect(26, -131, 44, 5, p.ink); rect(29, -119, 38, 4, p.ink);
  shape('M47 -178 Q16 -191 -14 -168 L47 -154Z', p.sun);
  rect(-38, -103, 24, 58, p.sun); rect(-40, -106, 28, 13, p.ink);
  rect(-50, -56, 116, 32, p.paper); rect(-8, -92, 74, 43, p.paper);
  rect(-14, -97, 90, 8, p.ink);
  for (let j = 0; j < 3; j++) rect(1 + 22 * j, -84, 17, 23, p.deep);
  rect(-49, -59, 115, 5, p.ink);
  for (let j = 0; j < 5; j++) line(-137 + 25 * j, -48, -137 + 25 * j, -24, p.ink, 3);
  rect(-145, -50, 110, 4, p.ink);
  shape('M-166 -38 Q14 -21 177 -57 L141 -4 L104 13 H-114Z', p.sun, p.ink, 5);
  shape('M-141 -18 Q14 -3 159 -34 L130 0 L111 15 H-114Z', p.ink);
  for (let j = 0; j < 4; j++) oval(-94 + 62 * j, -14 - j * 4, 6, 6, p.paper);
}

function waterMark(b, variant) {
  const { p, line, at } = b;
  const r = stream(99);
  at(360, 668, 1, () => {
    [sail, whale, trawler][variant](b);
    for (let j = 0; j < 28; j++) {
      const y = 9 + r() * 82, x = -147 + r() * 219;
      line(x, y, x + 9 + 126 * r(), y - 4 * r(), [p.foam, p.ink, p.paper, p.deep][j % 4], 1 + 4 * r());
    }
  }, -0.035);
}

function airMark(b, variant) {
  const { p, line, shape, at, rect, oval } = b;
  if (variant === 0) {
    const gulls = [[610, 136, 0.83, -0.1], [704, 119, 0.49, -0.16], [697, 192, 1.08, 0.21],
      [780, 170, 0.45, -0.25], [548, 194, 0.49, -0.14], [606, 215, 0.31, 0.12], [767, 89, 0.32, -0.24]];
    for (const [x, y, k, a] of gulls) at(x, y, k, () => {
      shape('M-47 -10 Q-20 -18 0 2 Q16 -19 52 -17 Q13 -8 6 11 L-2 15 Q-13 -5 -47 -10Z', p.ink);
    }, a);
  } else if (variant === 1) {
    at(702, 148, 1, () => {
      shape('M0 77 C20 142 -128 146 -74 213 C-31 265 -102 267 -146 297', null, p.ink, 2.55);
      shape('M0 -84 L-70 -21 L0 78 L70 -21Z', p.sun, p.ink, 3);
      shape('M0 -83 V-21 H-69Z M0 -21 H69 L0 77Z', p.paper);
      line(0, -84, 0, 78, p.ink, 2.5); line(-70, -21, 70, -21, p.ink, 2.5);
      for (const [x, y, angle] of [[-10, 110, 0.85], [-52, 138, 0.92], [-86, 183, 0.04], [-62, 234, -0.23]]) {
        at(x, y, 0.88, () => shape('M-19 -10 L19 10 V-10 L-19 10Z', p.sun, p.ink, 1.5), angle);
      }
    }, -0.15);
  } else {
    at(699, 155, 0.96, () => {
      shape('M-16 92 C-100 -6 -76 -86 0 -86 C76 -86 100 -6 16 92Z', p.sun, p.ink, 3);
      shape('M-11 92 C-59 11 -54 -72 -4 -85 C-23 -49 -19 21 -3 92Z M11 92 C59 11 54 -72 4 -85 C23 -49 19 21 3 92Z', p.paper);
      line(-12, 88, -9, 111, p.ink, 3); line(12, 88, 9, 111, p.ink, 3);
      rect(-13, 108, 26, 17, p.ink); rect(-17, 87, 34, 7, p.ink);
      oval(0, -86, 12, 3.5, p.ink);
    });
  }
}

function breakers(b) {
  const { p, shape, within, line, at, oval } = b;
  const r = stream(1411);
  // Vary each curl and its hatch direction. No texture depends on sensor timing.
  function curl(x, y, size, flip, fg, bg) {
    at(x, y, size, () => {
      const d = 'M-462 167 C-340 11 -264 53 -122 -68 Q-9 -167 69 -77 Q-14 -98 13 -57 Q32 -20 108 -6 Q221 6 329 116 L398 288 H-463Z';
      shape(d, bg);
      within(d, () => {
        for (let j = 0; j < 28; j++) {
          const k = j * 9;
          shape('M-479 ' + (200 + k) + ' C-368 ' + (49 + k) + ' -226 ' + (97 + k) + ' -131 ' + (1 + k) + ' Q-36 ' + (-99 + k) + ' 80 ' + (-47 + k), null, j % 5 === 1 ? fg : p.sea, 2.3 + r() * 4);
        }
      });
      shape('M-421 141 Q-372 79 -279 50 Q-167 11 -125 -67 Q-4 -172 71 -77 Q57 -78 46 -65 Q50 -84 30 -80 Q13 -74 22 -59 Q-4 -69 -9 -49 Q-21 -79 -43 -55 Q-15 -73 -21 -86 Q-53 -91 -83 -67 Q-143 -42 -158 12 Q-156 -13 -183 -5 Q-228 26 -293 45 Q-374 72 -421 141Z', p.paper);
      shape('M-215 39 Q-160 13 -118 -41 Q-83 -91 -49 -79 Q-94 -75 -128 -12 Q-177 1 -215 39Z', fg);
      for (let j = 0; j < 38; j++) {
        const u = -103 + r() * 196, v = -107 - r() * 39 + 0.0038 * u * u;
        oval(u, v, 1.3 + r() * 4, 1 + r() * 5, p.paper);
      }
    }, flip);
  }
  curl(980, 769, 1.43, -0.095, p.teal, p.deep);
  curl(105, 830, 1.26, 0.03, p.teal, p.deep);
  curl(598, 914, 1.25, 0.09, p.foam, p.ink);
  const edge = 'M-10 938 Q111 788 263 859 T640 896 Q799 772 965 815 Q1106 837 1260 695 L1260 924Z';
  shape(edge, p.ink);
  within(edge, () => {
    for (let j = 0; j < 9; j++) {
      const s = 19 * j;
      shape('M-10 ' + (939 + s) + ' Q111 ' + (795 + s) + ' 263 ' + (862 + s) + ' T640 ' + (910 + s) + ' Q823 ' + (769 + s) + ' 965 ' + (833 + s) + ' Q1106 ' + (869 + s) + ' 1260 ' + (704 + s), null, j % 2 ? p.teal : p.sea, 4);
    }
  });
  for (let j = 0; j < 220; j++) {
    const x = r() * W, y = 697 + r() * 221;
    line(x, y, x + 4 + 64 * r(), y - 2 - 10 * r(), j % 3 === 0 ? p.foam : p.teal, 1 + 2 * r());
  }
}

let grain;
function paperGrain(c) {
  if (!grain) {
    grain = document.createElement('canvas');
    grain.width = W; grain.height = H;
    const g = grain.getContext('2d'), dots = g.createImageData(W, H);
    const r = stream(9012);
    for (let i = 0; i < dots.data.length; i += 4) {
      const beige = r() > 0.47;
      dots.data[i] = beige ? 255 : 47;
      dots.data[i + 1] = beige ? 242 : 39;
      dots.data[i + 2] = beige ? 219 : 48;
      dots.data[i + 3] = r() * (r() > 0.985 ? 100 : 27);
    }
    g.putImageData(dots, 0, 0);
    for (let k = 0; k < 4800; k++) {
      const x = r() * W, y = r() * H;
      g.fillStyle = k % 3 ? '#fff4ca51' : '#3b37372e';
      g.fillRect(x, y, 0.35 + r() * 3.1, 0.5 + r() * 1.85);
    }
  }
  c.drawImage(grain, 0, 0);
}

export function paint(canvas, state) {
  const context = canvas.getContext('2d', { alpha: false });
  context.save();
  context.scale(canvas.width / W, canvas.height / H);
  const b = brush(context, palettes[state.ink]);
  daylight(b, state.choices[0]);
  distantHills(b);
  sea(b);
  coast(b, state.choices[1]);
  waterMark(b, state.choices[2]);
  airMark(b, state.choices[3]);
  breakers(b);
  paperGrain(context);
  context.restore();
}

// Local, explicit PNG export. Repaint only the art and its caption, never UI data.
export function printable(state) {
  const canvas = document.createElement('canvas');
  canvas.width = 2480; canvas.height = 1800;
  paint(canvas, state);
  const card = document.createElement('canvas');
  card.width = 2640; card.height = 2060;
  const ctx = card.getContext('2d', { alpha: false });
  ctx.fillStyle = '#fffaeb'; ctx.fillRect(0, 0, card.width, card.height);
  ctx.drawImage(canvas, 80, 80);
  ctx.fillStyle = palettes[state.ink].ink;
  ctx.font = 'italic 64px Georgia, serif'; ctx.fillText(titleFor(state), 84, 1994);
  ctx.textAlign = 'right';
  ctx.font = 'bold 29px monospace'; ctx.fillText('BLINKPRESS    /    COAST SERIES', 2548, 1985);
  return card;
}
