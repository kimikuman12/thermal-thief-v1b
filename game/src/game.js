// THERMAL THIEF — no engine. Altitude is stolen: climb only in thermals, ridge
// lift, bird kettles and the wakes of rival gliders; spend height to reach rings.
// Canvas 2.5D chase view over the patchwork of Vardane Vale. Keyboard + mouse.
import { SORTIES, RIVALS, THERMALS, REFITS, FEATS, PLACES, VALLEY } from "./data.js";

const cv = document.getElementById("game"), ctx = cv.getContext("2d");
const W = 1280, H = 800, HORIZON = 150, FOCAL = 880;
let screen = "menu"; // menu | hangar | feats | fly | grade
const keys = {}, mouse = { x: W / 2, y: H / 2, down: false };
let clickBoxes = [];

// ---------- persistent season ----------
const blankStats = () => ({ bestThermalClimb: 0, bestWakeSteal: 0, bestRings: 0, perfectSortie: false,
  bestSpare: 0, threadbare: false, bestKettleClimb: 0, bestDevilClimb: 0, bestRidgeGain: 0,
  bestBeaten: 0, bestGlide: 0, bestSpeed: 0, bestTurns: 0, sortiesDone: 0, bestGrade: "", bestAlt: 0, allLiftKinds: false });
let save = { unlocked: 1, grades: {}, points: 3, refits: [], feats: [], stats: blankStats(), log: [] };
try { const s = JSON.parse(localStorage.getItem("thermal-thief") || "null"); if (s) save = Object.assign(save, s); } catch (e) { /* private mode */ }
const persist = () => { try { localStorage.setItem("thermal-thief", JSON.stringify(save)); } catch (e) {} };

// ---------- refit totals (numeric effects, applied in the flight model) ----------
function refitTotals() {
  const t = { sink: 0, glide: 0, turn: 0, wake: 0, vario: 0, dive: 0, brake: 0, kettle: 0, ridge: 0 };
  for (const i of save.refits) for (const k in t) if (REFITS[i][k]) t[k] += REFITS[i][k];
  return t;
}

// ---------- deterministic terrain: patchwork fields, river, roads, villages ----------
const FIELD_COLOURS = ["#7ec850", "#a8d94e", "#e8d44d", "#d9a441", "#5cb85c", "#c8e64d", "#8fd14f",
  "#e6c25a", "#6fbf73", "#b5d94e", "#f0d060", "#4da653", "#d4b84a", "#93cc5e", "#c9a86a", "#7ab648"];
function hash2(x, y) { let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635; n = (n ^ (n >> 13)) * 1274126177; return ((n ^ (n >> 16)) >>> 0) / 4294967295; }
const CELL = 320;
function fieldColour(cx, cy) { return FIELD_COLOURS[Math.floor(hash2(cx, cy) * FIELD_COLOURS.length)]; }
// the Vardane river: a sine meander west->east
const riverY = x => 2050 + Math.sin(x / 900) * 420 + Math.sin(x / 310) * 90;
function groundHeight(x, y) { // ridge lines north + east rim
  let h = 0;
  if (y > 3600) h += (y - 3600) * 0.55;
  if (x > 5900) h += (x - 5900) * 0.6;
  if (x < 450) h += (450 - x) * 0.5;
  return Math.min(h, 340);
}

// ---------- flight state ----------
let F = null; // active flight
function startSortie(idx) {
  const s = SORTIES[idx], rt = refitTotals();
  // ring leg: from west start toward the sortie destination, weaving over thermals
  const startX = 500 + (idx % 3) * 150, startY = 2900 - (idx % 4) * 220;
  const rings = [];
  for (let i = 0; i < s.rings; i++) {
    const t = (i + 1) / (s.rings + 0.6);
    rings.push({ x: startX + t * s.leg * 0.92, y: startY + Math.sin(t * 5.2 + idx) * 620 + t * 260,
      alt: 420 + Math.sin(t * 4 + idx * 2) * 130, r: 95, done: false });
  }
  const strip = { x: startX + s.leg * 0.98, y: startY + 320, name: s.to };
  const thermals = THERMALS.map(t => ({ ...t, cx: t.x, cy: t.y, life: t.decay * 60 * (0.5 + hash2(t.x, t.y) * 0.5), phase: hash2(t.y, t.x) * 6.28 }));
  const rivals = RIVALS.slice(0, s.rivals).map((r, i) => {
    const th = thermals[(i * 5 + idx * 3) % thermals.length];
    return { ...r, x: th.cx + 140, y: th.cy, alt: 520 + (i % 6) * 55, heading: i * 0.8, speed: 24,
      mode: "circle", thermal: th, ring: 0, climb: 0, bank: 0.5, finished: false };
  });
  F = { sortie: s, idx, t: 0, x: startX, y: startY, alt: s.startAlt, heading: Math.PI / 2 - 0.25,
    speed: 26, bank: 0, pitch: 0, lift: 0, wake: 0, wakeName: "", thermalName: "", vario: 0,
    rings, ringAt: 0, strip, thermals, rivals, rt, msg: "", msgT: 0, toast: "", toastT: 0,
    run: { thermalClimb: 0, wakeSteal: 0, kettleClimb: 0, devilClimb: 0, ridgeGain: 0, glide: 0,
      turns: 0, kinds: new Set(), curThermal: 0, curWake: 0, curKettle: 0, curDevil: 0, curRidge: 0, headingAcc: 0 } };
  screen = "fly";
  say(`${s.name} — ${s.from} to ${s.to}. Steal lift, thread ${s.rings} rings, land at ${s.to}.`);
}
function say(m) { if (F) { F.msg = m; F.msgT = 6; } }

// lift at a point: thermals (gaussian core, drift, decay), ridge, kettle bonus
function liftAt(x, y, alt, rt) {
  let lift = 0, name = "", kind = "";
  for (const th of F.thermals) {
    const dx = x - th.cx, dy = y - th.cy, d2 = dx * dx + dy * dy, R = th.radius;
    if (d2 > R * R * 2.6) continue;
    const core = Math.exp(-d2 / (R * R * 0.55));
    const ageFade = Math.min(1, th.life / 90);
    let v = th.strength * F.sortie.lift * core * ageFade;
    if (th.kind === "kettle") v += rt.kettle * core;
    if (v > lift) { name = th.name; kind = th.kind; }
    lift += v;
  }
  const gh = groundHeight(x, y);
  if (gh > 40 && alt < gh + 260) { // ridge lift on the windward rim
    const v = (0.9 + rt.ridge) * Math.min(1, gh / 200);
    if (v > 0.4) { lift += v; if (!name) { name = "ridge lift"; kind = "ridge"; } }
  }
  return { lift, name, kind };
}
// wake steal: tailgate a rival — sit in the cone behind+below it and rob its climb
function wakeAt() {
  let best = 0, who = "";
  for (const r of F.rivals) {
    const dx = r.x - F.x, dy = r.y - F.y, d = Math.hypot(dx, dy);
    if (d > 130 || d < 12) continue;
    const bearing = Math.atan2(dx, dy); // heading convention: 0=north, clockwise
    let diff = Math.abs(((bearing - F.heading) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
    const altGap = r.alt - F.alt;
    if (diff < 0.55 && altGap > -25 && altGap < 85) {
      const v = 2.1 * (1 - d / 150) * (1 + F.rt.wake) * (0.7 + r.skill * 0.5);
      if (v > best) { best = v; who = r.name; }
    }
  }
  return { lift: best, who };
}

function stepFlight(dt) {
  const s = F.sortie, rt = F.rt;
  F.t += dt;
  // controls: bank with arrows/AD or mouse offset, pitch with up/down or mouse Y
  let bankIn = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  let pitchIn = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  if (mouse.down || Math.abs(mouse.x - W / 2) > 240) bankIn += Math.max(-1, Math.min(1, (mouse.x - W / 2) / 420));
  if (mouse.down) pitchIn += Math.max(-1, Math.min(1, (mouse.y - H / 2) / 300));
  F.bank += (Math.max(-1, Math.min(1, bankIn)) * 0.95 - F.bank) * Math.min(1, dt * 4);
  F.pitch += (Math.max(-1, Math.min(1, pitchIn)) - F.pitch) * Math.min(1, dt * 3.5);
  const turnRate = F.bank * 0.55 * (1 + rt.turn) * (24 / Math.max(16, F.speed));
  F.heading += turnRate * dt;
  F.run.headingAcc += Math.abs(turnRate * dt);
  // energy model: pitch trades altitude for speed; sink polar punishes both extremes
  const brake = keys.Space ? 1 : 0;
  F.speed += (F.pitch * 9 - (F.speed - 25) * 0.22 - brake * 7) * dt;
  F.speed = Math.max(15, Math.min(58 + rt.dive, F.speed));
  const polarSink = 0.72 + Math.pow(F.speed - 23, 2) * 0.0045 + Math.abs(F.bank) * 0.55 + rt.sink + brake * (0.8 + rt.brake);
  const L = liftAt(F.x, F.y, F.alt, rt), WK = wakeAt();
  F.lift = L.lift; F.thermalName = L.name; F.wake = WK.lift; F.wakeName = WK.who;
  const climb = L.lift + WK.lift - polarSink - F.pitch * 3.2;
  F.vario += (climb - F.vario) * Math.min(1, dt * 2.5);
  F.alt += climb * dt;
  const vx = Math.sin(F.heading) * F.speed + s.wind[0], vy = Math.cos(F.heading) * F.speed + s.wind[1];
  F.x = Math.max(60, Math.min(VALLEY.w - 60, F.x + vx * dt));
  F.y = Math.max(60, Math.min(VALLEY.h - 60, F.y + vy * dt));
  // run stats for feats
  const r = F.run;
  if (L.lift > 0.4) { r.kinds.add(L.kind === "kettle" ? "kettle" : L.kind === "ridge" ? "ridge" : "thermal");
    if (L.kind === "kettle") { r.curKettle += L.lift * dt; r.kettleClimb = Math.max(r.kettleClimb, r.curKettle); }
    else if (L.kind === "devil") { r.curDevil += L.lift * dt; r.devilClimb = Math.max(r.devilClimb, r.curDevil); }
    else if (L.kind === "ridge") { r.curRidge += L.lift * dt; r.ridgeGain = Math.max(r.ridgeGain, r.curRidge); }
    else { r.curThermal += L.lift * dt; r.thermalClimb = Math.max(r.thermalClimb, r.curThermal); }
    r.glide = 0;
  } else { r.curThermal = r.curKettle = r.curDevil = r.curRidge = 0; r.glide += F.speed * dt; }
  if (WK.lift > 0.25) { r.kinds.add("wake"); r.curWake += WK.lift * dt; r.wakeSteal = Math.max(r.wakeSteal, r.curWake); }
  else r.curWake = 0;
  r.turns = Math.max(r.turns, Math.floor(r.headingAcc / (Math.PI * 2)));
  // thermals drift with wind, decay, re-form
  for (const th of F.thermals) {
    th.cx += s.wind[0] * 0.55 * dt; th.cy += s.wind[1] * 0.55 * dt; th.life -= dt;
    if (th.life <= 0) { th.cx = th.x + (hash2(th.x, F.t | 0) - 0.5) * 700; th.cy = th.y + (hash2(th.y, F.t | 0) - 0.5) * 700; th.life = th.decay * 60; }
    th.cx = Math.max(150, Math.min(VALLEY.w - 150, th.cx)); th.cy = Math.max(150, Math.min(VALLEY.h - 150, th.cy));
  }
  // rings
  const ring = F.rings[F.ringAt];
  if (ring && Math.hypot(ring.x - F.x, ring.y - F.y) < ring.r && Math.abs(ring.alt - F.alt) < 150) {
    ring.done = true; F.ringAt++; chime(880 + F.ringAt * 60);
    say(F.ringAt >= F.rings.length ? `All rings threaded — glide home to ${F.strip.name}!` : `Ring ${F.ringAt}/${F.rings.length} threaded. Next ring ahead.`);
  }
  // rivals: circle a thermal to climb, then race the ring line
  for (const rv of F.rivals) stepRival(rv, dt);
  if (F.msgT > 0) F.msgT -= dt;
  if (F.toastT > 0) F.toastT -= dt;
  varioBeep(F.vario);
  // landing / forced landing
  const gh = groundHeight(F.x, F.y);
  if (F.alt <= gh + 2) finishSortie(gh);
}
function stepRival(rv, dt) {
  if (rv.finished) return;
  const target = F.rings[Math.min(rv.ring, F.rings.length - 1)];
  const distRing = Math.hypot(target.x - rv.x, target.y - rv.y);
  if (rv.mode === "circle" && rv.alt > target.alt + 190) rv.mode = "race";
  if (rv.mode === "race" && rv.alt < target.alt - 60) { // go steal more lift
    let best = null, bd = 1e9;
    for (const th of F.thermals) { const d = Math.hypot(th.cx - rv.x, th.cy - rv.y); if (d < bd) { bd = d; best = th; } }
    rv.thermal = best; rv.mode = "circle";
  }
  let want;
  if (rv.mode === "circle") {
    const th = rv.thermal, dx = th.cx - rv.x, dy = th.cy - rv.y, d = Math.hypot(dx, dy) || 1;
    const orbit = 120 + (1 - rv.skill) * 130;
    // tangent around the thermal, pulled toward orbit radius by skill
    const tx = -dy / d, ty = dx / d, pull = (d - orbit) / orbit;
    want = Math.atan2(tx + dx / d * pull * 1.6, ty + dy / d * pull * 1.6);
    rv.speed += (23 - rv.speed) * dt;
  } else {
    want = Math.atan2(target.x - rv.x, target.y - rv.y);
    rv.speed += (31 * rv.pace - rv.speed) * dt * 0.6;
  }
  let dh = ((want - rv.heading) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  rv.bank = Math.max(-0.9, Math.min(0.9, dh * 1.4));
  rv.heading += Math.max(-0.6, Math.min(0.6, dh)) * dt * (0.8 + rv.skill * 0.5);
  const L = liftAt(rv.x, rv.y, rv.alt, { kettle: 0, ridge: 0 });
  rv.climb = L.lift - (0.75 + Math.pow(rv.speed - 23, 2) * 0.0045);
  rv.alt = Math.max(groundHeight(rv.x, rv.y) + 25, Math.min(1350, rv.alt + rv.climb * dt));
  rv.x += (Math.sin(rv.heading) * rv.speed + F.sortie.wind[0]) * dt;
  rv.y += (Math.cos(rv.heading) * rv.speed + F.sortie.wind[1]) * dt;
  if (distRing < 110 && Math.abs(target.alt - rv.alt) < 190) {
    rv.ring++;
    if (rv.ring >= F.rings.length) rv.finished = true;
  }
}
function finishSortie(gh) {
  const s = F.sortie, r = F.run;
  const distStrip = Math.hypot(F.strip.x - F.x, F.strip.y - F.y);
  const spare = Math.max(0, Math.round(F.alt - gh + (distStrip < 260 ? s.par : 0) - distStrip / 28));
  const ringsDone = F.ringAt, all = ringsDone >= F.rings.length;
  const beaten = F.rivals.filter(rv => rv.ring < ringsDone || (all && !rv.finished)).length;
  let grade = "D";
  if (all && distStrip < 300) grade = spare >= s.par ? "S" : spare >= s.par * 0.6 ? "A" : "B";
  else if (all) grade = "C"; else if (ringsDone >= F.rings.length * 0.6) grade = "C";
  F.result = { grade, spare, distStrip: Math.round(distStrip), ringsDone, beaten, time: Math.round(F.t) };
  // season stats + feats + points
  const st = save.stats;
  st.bestThermalClimb = Math.max(st.bestThermalClimb, r.thermalClimb);
  st.bestWakeSteal = Math.max(st.bestWakeSteal, r.wakeSteal);
  st.bestRings = Math.max(st.bestRings, ringsDone);
  st.perfectSortie = st.perfectSortie || all;
  st.bestSpare = Math.max(st.bestSpare, spare);
  st.threadbare = st.threadbare || (all && spare < 10 && spare >= 0);
  st.bestKettleClimb = Math.max(st.bestKettleClimb, r.kettleClimb);
  st.bestDevilClimb = Math.max(st.bestDevilClimb, r.devilClimb);
  st.bestRidgeGain = Math.max(st.bestRidgeGain, r.ridgeGain);
  st.bestBeaten = Math.max(st.bestBeaten, beaten);
  st.bestGlide = Math.max(st.bestGlide, r.glide);
  st.bestSpeed = Math.max(st.bestSpeed, F.speed);
  st.bestTurns = Math.max(st.bestTurns, r.turns);
  st.bestAlt = Math.max(st.bestAlt, F.alt);
  st.allLiftKinds = st.allLiftKinds || r.kinds.size >= 4;
  if (grade !== "D") { st.sortiesDone = Math.max(st.sortiesDone, Object.keys(save.grades).length + (save.grades[s.id] ? 0 : 1)); }
  if (!save.grades[s.id] || grade < save.grades[s.id]) save.grades[s.id] = grade;
  if (grade !== "D") save.unlocked = Math.max(save.unlocked, Math.min(12, s.id + 1));
  if (grade === "S" || st.bestGrade === "") st.bestGrade = grade === "S" ? "S" : st.bestGrade;
  save.points += grade === "S" ? 3 : grade === "A" ? 2 : grade === "B" || grade === "C" ? 1 : 0;
  F.newFeats = [];
  FEATS.forEach((f, i) => { if (!save.feats.includes(i) && f.check(st)) { save.feats.push(i); save.points += f.points; F.newFeats.push(f); } });
  save.log.unshift(`${s.name}: grade ${grade}, ${ringsDone}/${F.rings.length} rings, beat ${beaten} rivals`);
  save.log = save.log.slice(0, 14);
  persist();
  screen = "grade";
}

// ---------- sound: vario bleeps + ring chime (guarded) ----------
let AC = null, lastBeep = 0;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } return AC; }
function tone(freq, dur, gain) {
  const ac = audio(); if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.value = freq; o.type = "sine";
  g.gain.setValueAtTime(gain, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}
function chime(f) { tone(f, 0.35, 0.12); setTimeout(() => tone(f * 1.5, 0.3, 0.08), 90); }
function varioBeep(v) {
  if (v < 0.3) return;
  const now = performance.now(), interval = Math.max(140, 620 - v * 130);
  if (now - lastBeep > interval) { lastBeep = now; tone(620 + v * 160, 0.09, 0.05); }
}

// ---------- projection: chase camera pitched down over the vale ----------
function project(x, y, z) {
  const dx = x - F.x, dy = y - F.y;
  const sin = Math.sin(-F.heading), cos = Math.cos(-F.heading);
  const right = dx * cos - dy * sin, fwd = dx * sin + dy * cos; // heading 0=north(+y)
  if (fwd < 14) return null;
  const camAlt = F.alt + 26;
  return { x: W / 2 + (right / fwd) * FOCAL, y: HORIZON + ((camAlt - z) / fwd) * FOCAL, fwd, scale: FOCAL / fwd };
}
function poly(pts, fill, stroke) {
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}

function drawFlight() {
  // sky band + distant ridge silhouette
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  sky.addColorStop(0, "#5db9f5"); sky.addColorStop(1, "#cdeffb");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 9; i++) { const cx = (hash2(i, 7) * W + F.t * (4 + i)) % (W + 220) - 110, cy = 26 + hash2(i, 3) * 95;
    ellipse(cx, cy, 66 + hash2(i, 5) * 70, 15 + hash2(i, 9) * 10); ellipse(cx + 44, cy + 6, 48, 12); }
  // patchwork fields, far to near
  const R = 3000, cx0 = Math.floor((F.x - R) / CELL), cx1 = Math.floor((F.x + R) / CELL);
  const cy0 = Math.floor((F.y - R) / CELL), cy1 = Math.floor((F.y + R) / CELL);
  const cells = [];
  for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
    const wx = cx * CELL, wy = cy * CELL;
    if (wx < -CELL || wy < -CELL || wx > VALLEY.w || wy > VALLEY.h) continue;
    const d = Math.hypot(wx + CELL / 2 - F.x, wy + CELL / 2 - F.y);
    if (d < R) cells.push({ cx, cy, wx, wy, d });
  }
  cells.sort((a, b) => b.d - a.d);
  for (const c of cells) {
    const corners = [[c.wx, c.wy], [c.wx + CELL, c.wy], [c.wx + CELL, c.wy + CELL], [c.wx, c.wy + CELL]]
      .map(([x, y]) => project(x, y, groundHeight(x, y)));
    if (corners.some(p => !p)) continue;
    poly(corners, fieldColour(c.cx, c.cy), "rgba(46,90,40,0.55)");
    // crop rows on near fields
    if (c.d < 1300) { ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.beginPath();
      for (let i = 1; i < 5; i++) { const a = project(c.wx + CELL * i / 5, c.wy, 0), b = project(c.wx + CELL * i / 5, c.wy + CELL, 0);
        if (a && b) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); } } ctx.stroke(); }
  }
  drawRiverRoads(); drawPlaces(); drawStrip();
  // entities far->near: thermals, rings, rivals, birds
  const ents = [];
  for (const th of F.thermals) { const d = Math.hypot(th.cx - F.x, th.cy - F.y); if (d < 3400) ents.push({ k: "th", o: th, d }); }
  F.rings.forEach((r, i) => { if (!r.done) ents.push({ k: "ring", o: r, i, d: Math.hypot(r.x - F.x, r.y - F.y) }); });
  for (const rv of F.rivals) ents.push({ k: "rv", o: rv, d: Math.hypot(rv.x - F.x, rv.y - F.y) });
  ents.sort((a, b) => b.d - a.d);
  for (const e of ents) {
    if (e.k === "th") drawThermal(e.o);
    else if (e.k === "ring") drawRing(e.o, e.i === F.ringAt);
    else drawRival(e.o);
  }
  drawOwnGlider();
  drawHUD();
}
function ellipse(x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
function drawRiverRoads() {
  ctx.lineCap = "round";
  for (const [width, colour, off] of [[26, "#3fa7d6", 0], [7, "#f2e3b3", 190], [5, "#e8dcc0", -260]]) {
    ctx.strokeStyle = colour; ctx.lineWidth = width / 6; ctx.beginPath(); let started = false;
    for (let x = Math.max(0, F.x - 3200); x < Math.min(VALLEY.w, F.x + 3200); x += 160) {
      const p = project(x, riverY(x) + off, 0);
      if (!p) { started = false; continue; }
      ctx.lineWidth = Math.max(1, width * p.scale * 0.55);
      if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
}
function drawPlaces() {
  for (const pl of PLACES) {
    const d = Math.hypot(pl.x - F.x, pl.y - F.y); if (d > 2600) continue;
    const base = project(pl.x, pl.y, groundHeight(pl.x, pl.y)); if (!base) continue;
    const n = pl.kind === "town" ? 26 : pl.kind === "village" ? 13 : 7;
    for (let i = 0; i < n; i++) {
      const hx = pl.x + (hash2(pl.x + i, pl.y) - 0.5) * 340, hy = pl.y + (hash2(pl.x, pl.y + i) - 0.5) * 300;
      const p = project(hx, hy, groundHeight(hx, hy)); if (!p) continue;
      const s = Math.max(2, 15 * p.scale);
      ctx.fillStyle = ["#ffffff", "#f7e8c9", "#f3d9b0", "#e8eef2"][i % 4];
      ctx.fillRect(p.x - s / 2, p.y - s * 0.7, s, s * 0.7);
      ctx.fillStyle = ["#c0392b", "#a0522d", "#7d3c2e", "#b5651d"][i % 4];
      ctx.beginPath(); ctx.moveTo(p.x - s * 0.62, p.y - s * 0.7); ctx.lineTo(p.x, p.y - s * 1.15); ctx.lineTo(p.x + s * 0.62, p.y - s * 0.7); ctx.closePath(); ctx.fill();
    }
    if (d < 1900) { ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = "rgba(20,40,60,0.85)"; ctx.fillText(pl.name, base.x + 1, base.y - 26);
      ctx.fillStyle = "#ffffff"; ctx.fillText(pl.name, base.x, base.y - 27); }
  }
  // hedgerow trees
  for (let i = 0; i < 130; i++) {
    const tx = F.x + (hash2(i, 31) - 0.5) * 3600, ty = F.y + (hash2(i, 47) - 0.5) * 3600;
    const p = project(tx, ty, groundHeight(tx, ty)); if (!p || p.fwd > 2400) continue;
    const s = Math.max(1.5, 11 * p.scale);
    ctx.fillStyle = i % 3 ? "#2e7d32" : "#43a047"; ellipse(p.x, p.y - s * 0.6, s * 0.55, s * 0.7);
  }
}
function drawStrip() {
  const st = F.strip, a = project(st.x - 190, st.y, 0), b = project(st.x + 190, st.y, 0);
  if (!a || !b) return;
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(2, 15 * a.scale); ctx.setLineDash([16, 12]);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
  ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#123";
  ctx.fillText("LAND: " + st.name, (a.x + b.x) / 2, Math.min(a.y, b.y) - 14);
}
function drawThermal(th) {
  const base = project(th.cx, th.cy, 0); if (!base) return;
  const topZ = 1050, ringsN = 7;
  const colour = th.kind === "kettle" ? "255,170,40" : th.kind === "devil" ? "240,120,60" : th.kind === "ridge" ? "120,220,255" : "255,225,120";
  for (let i = 0; i < ringsN; i++) {
    const z = 60 + (topZ - 60) * i / (ringsN - 1);
    const p = project(th.cx + Math.sin(F.t * 0.9 + i * 1.1 + th.phase) * th.radius * 0.22, th.cy, z);
    if (!p) continue;
    const rx = Math.max(3, th.radius * (1 - i / ringsN * 0.45) * p.scale);
    ctx.strokeStyle = `rgba(${colour},${0.75 - i * 0.07})`; ctx.lineWidth = Math.max(1.5, 5 * p.scale);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, rx * 0.24, 0, Math.PI * 0.08, Math.PI * 1.72); ctx.stroke();
  }
  // rising motes / birds for kettles
  const n = th.kind === "kettle" ? 11 : 6;
  for (let i = 0; i < n; i++) {
    const a = F.t * (0.9 + i * 0.05) + i * 2.4 + th.phase, z = 140 + ((F.t * 46 + i * 130) % 780);
    const p = project(th.cx + Math.cos(a) * th.radius * 0.55, th.cy + Math.sin(a) * th.radius * 0.55, z);
    if (!p) continue;
    if (th.kind === "kettle") { // stork: white body, black wing chevron
      const s = Math.max(3, 15 * p.scale);
      ctx.strokeStyle = "#263238"; ctx.lineWidth = Math.max(1.2, s * 0.16);
      ctx.beginPath(); ctx.moveTo(p.x - s, p.y - s * 0.35); ctx.lineTo(p.x, p.y); ctx.lineTo(p.x + s, p.y - s * 0.35); ctx.stroke();
      ctx.fillStyle = "#ffffff"; ellipse(p.x, p.y, s * 0.32, s * 0.2);
    } else { ctx.fillStyle = `rgba(${colour},0.9)`; ellipse(p.x, p.y, Math.max(1.5, 5 * p.scale), Math.max(1.5, 5 * p.scale)); }
  }
  if (base.fwd < 2400) {
    const label = `${th.name} +${(th.strength * F.sortie.lift).toFixed(1)} m/s`;
    ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center";
    const w = ctx.measureText(label).width + 16, ly = Math.max(70, base.y - 300 * base.scale);
    ctx.fillStyle = "rgba(10,45,70,0.82)"; roundRect(base.x - w / 2, ly - 20, w, 27, 8); ctx.fill();
    ctx.fillStyle = "#ffe082"; ctx.fillText(label, base.x, ly);
  }
}
function drawRing(r, active) {
  const p = project(r.x, r.y, r.alt); if (!p) return;
  const rx = Math.max(6, r.r * p.scale), ry = rx * 0.92;
  ctx.strokeStyle = active ? "#ff7043" : "rgba(255,255,255,0.75)";
  ctx.lineWidth = Math.max(2, 11 * p.scale);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = active ? "#ffe082" : "rgba(255,224,130,0.6)"; ctx.lineWidth = Math.max(1, 4 * p.scale);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2); ctx.stroke();
  if (active) { ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.fillText(`RING ${F.ringAt + 1}`, p.x, p.y - ry - 10); }
}
function gliderShape(x, y, s, bank, wing, body) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(bank * 0.55);
  ctx.fillStyle = wing; // long sailplane wing, slight dihedral
  ctx.beginPath(); ctx.moveTo(-s * 2.6, -s * 0.34); ctx.lineTo(-s * 0.25, s * 0.05); ctx.lineTo(s * 0.25, s * 0.05);
  ctx.lineTo(s * 2.6, -s * 0.34); ctx.lineTo(s * 2.45, -s * 0.05); ctx.lineTo(-s * 2.45, -s * 0.05); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(20,30,50,0.55)"; ctx.lineWidth = Math.max(1, s * 0.05); ctx.stroke();
  ctx.fillStyle = body; // fuselage + canopy + tail
  ctx.beginPath(); ctx.ellipse(0, s * 0.12, s * 0.30, s * 1.05, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#173a5e"; ctx.beginPath(); ctx.ellipse(0, -s * 0.38, s * 0.20, s * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#bfe6ff"; ctx.beginPath(); ctx.ellipse(-s * 0.06, -s * 0.52, s * 0.09, s * 0.2, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = wing;
  ctx.beginPath(); ctx.moveTo(-s * 0.85, s * 1.02); ctx.lineTo(0, s * 0.82); ctx.lineTo(s * 0.85, s * 1.02);
  ctx.lineTo(s * 0.8, s * 1.18); ctx.lineTo(-s * 0.8, s * 1.18); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawRival(rv) {
  const p = project(rv.x, rv.y, rv.alt); if (!p || p.fwd > 3200) return;
  const s = Math.max(2.5, 17 * p.scale);
  gliderShape(p.x, p.y, s, rv.bank, rv.wing, "#f5f7fa");
  if (p.fwd < 850) { ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(10,40,60,0.8)"; const w = ctx.measureText(rv.name).width + 12;
    roundRect(p.x - w / 2, p.y - s * 1.9 - 17, w, 21, 6); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(rv.name, p.x, p.y - s * 1.9 - 2); }
}
function drawOwnGlider() {
  // wake-steal streamlines when robbing a rival
  if (F.wake > 0.25) {
    ctx.strokeStyle = "rgba(255,213,79,0.85)"; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { ctx.beginPath();
      ctx.moveTo(W / 2 + i * 46, 470); ctx.quadraticCurveTo(W / 2 + i * 90, 380, W / 2 + i * 26, 300); ctx.stroke(); }
  }
  gliderShape(W / 2, 585, 62, F.bank, "#ffcf3f", "#ffffff");
  ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#123";
  ctx.fillText("YOU — NO ENGINE", W / 2, 700);
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function panel(x, y, w, h, fill) { ctx.fillStyle = fill || "rgba(8,38,62,0.86)"; roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1.5; ctx.stroke(); }
function dial(x, y, r, label, value, frac, colour) {
  ctx.fillStyle = "#0d2c46"; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffe082"; ctx.lineWidth = 2.5; ctx.stroke();
  for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = "#cfe8ff"; ctx.lineWidth = i % 5 ? 1 : 2.5; ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
    ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); ctx.stroke(); }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#ffe082"; ctx.fillText(label, x, y + r * 0.62);
  ctx.font = "bold 15px sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText(value, x, y + r + 17);
}
function drawHUD() {
  const s = F.sortie, ring = F.rings[F.ringAt];
  const target = ring || F.strip;
  const distT = Math.hypot(target.x - F.x, target.y - F.y);
  const needRatio = distT / Math.max(30, F.alt - (ring ? ring.alt : 0));
  const haveRatio = 26 + F.rt.glide;
  // top bar: sortie, rings, rivals beaten, wind
  panel(14, 12, 560, 58);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffe082"; ctx.font = "bold 21px sans-serif";
  ctx.fillText(`${s.id}. ${s.name} — Vardane Vale`, 28, 38);
  ctx.fillStyle = "#fff"; ctx.font = "bold 16px sans-serif";
  const beaten = F.rivals.filter(rv => rv.ring < F.ringAt).length;
  ctx.fillText(`Rings ${F.ringAt}/${F.rings.length}   Rivals beaten ${beaten}/${F.rivals.length}   Wind ${Math.hypot(s.wind[0], s.wind[1]).toFixed(1)} m/s`, 28, 62);
  // steal readouts: the rule, big
  panel(W - 372, 12, 358, 104);
  ctx.textAlign = "left"; ctx.font = "bold 17px sans-serif"; ctx.fillStyle = "#aee2ff";
  ctx.fillText(F.thermalName ? `THERMAL ${F.thermalName}` : "NO LIFT — SINKING", W - 356, 38);
  ctx.font = "bold 30px sans-serif"; ctx.fillStyle = F.lift > 0.4 ? "#8dff7a" : "#ff9e80";
  ctx.fillText(`${F.lift >= 0 ? "+" : ""}${F.lift.toFixed(1)} m/s`, W - 356, 72);
  ctx.font = "bold 19px sans-serif"; ctx.fillStyle = F.wake > 0.25 ? "#ffd54f" : "#7fa8c9";
  ctx.fillText(F.wake > 0.25 ? `WAKE +${F.wake.toFixed(1)} STEALING ${F.wakeName}` : "WAKE +0.0 — tailgate a rival!", W - 356, 100);
  // glide ratio to ring
  panel(14, 82, 330, 66);
  ctx.fillStyle = "#fff"; ctx.font = "bold 16px sans-serif";
  ctx.fillText(ring ? `To ring ${F.ringAt + 1}: ${Math.round(distT)} m` : `To ${F.strip.name}: ${Math.round(distT)} m`, 28, 106);
  ctx.fillStyle = needRatio <= haveRatio ? "#8dff7a" : "#ff9e80"; ctx.font = "bold 19px sans-serif";
  ctx.fillText(`Glide needed ${needRatio.toFixed(1)} : 1   you have ${haveRatio.toFixed(0)} : 1`, 28, 134);
  // lit instrument strip
  panel(288, H - 118, 704, 106, "rgba(10,34,56,0.92)");
  const hdg = ((F.heading * 180 / Math.PI) % 360 + 360) % 360;
  dial(368, H - 68, 40, "ALT m", `${Math.round(F.alt)}`, F.alt / 1300, "#8dff7a");
  dial(508, H - 68, 40, "VARIO", `${F.vario >= 0 ? "+" : ""}${F.vario.toFixed(1)}`, (F.vario + 4) / 9, "#ffd54f");
  dial(648, H - 68, 40, "SPD m/s", `${Math.round(F.speed)}`, F.speed / 62, "#7fd4ff");
  dial(788, H - 68, 40, "HDG", `${String(Math.round(hdg)).padStart(3, "0")}°`, hdg / 360, "#ff9e80");
  dial(918, H - 68, 40, "HEIGHT BANK", `${Math.round(F.alt - groundHeight(F.x, F.y))} m`, (F.alt - groundHeight(F.x, F.y)) / 900, "#c5e1a5");
  // target arrow
  const bearing = Math.atan2(target.x - F.x, target.y - F.y);
  let rel = ((bearing - F.heading) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  ctx.save(); ctx.translate(W / 2, 108); ctx.rotate(rel);
  ctx.fillStyle = "#ff7043"; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(13, 12); ctx.lineTo(0, 4); ctx.lineTo(-13, 12); ctx.closePath(); ctx.fill(); ctx.restore();
  if (F.msgT > 0) { ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center";
    const w = ctx.measureText(F.msg).width + 36; panel(W / 2 - w / 2, 140, w, 40, "rgba(8,38,62,0.88)");
    ctx.fillStyle = "#fff"; ctx.fillText(F.msg, W / 2, 167); }
  ctx.font = "bold 14px sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.fillText("←→ bank · ↑↓ pitch · SPACE brake · mouse steer · ESC menu", 16, H - 16);
}

// ---------- menu / hangar / feats / grade screens ----------
function backdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#57b6f2"); g.addColorStop(0.32, "#bdeaff"); g.addColorStop(0.34, "#8fd14f"); g.addColorStop(1, "#5da244");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // patchwork strip along the bottom
  for (let i = 0; i < 26; i++) for (let j = 0; j < 7; j++) {
    ctx.fillStyle = fieldColour(i * 3 + j, j * 7 + i);
    ctx.fillRect(i * 50 + (j % 2) * 18, 300 + j * 74, 54, 76);
    ctx.strokeStyle = "rgba(46,90,40,0.5)"; ctx.strokeRect(i * 50 + (j % 2) * 18, 300 + j * 74, 54, 76);
  }
  ctx.fillStyle = "rgba(87,182,242,0.25)"; ctx.fillRect(0, 268, W, 60);
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 8; i++) { ellipse(90 + i * 165, 52 + (i % 3) * 34, 74, 17); ellipse(135 + i * 165, 62 + (i % 3) * 34, 52, 13); }
  gliderShape(1085, 150, 46, -0.45, "#ffcf3f", "#ffffff");
  gliderShape(210, 118, 30, 0.5, "#e33f4e", "#ffffff");
  gliderShape(880, 96, 24, 0.35, "#2f7fe0", "#ffffff");
}
function button(x, y, w, h, label, action, colour) {
  ctx.fillStyle = colour || "#0d4d73"; roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = "#ffe082"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "bold 18px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(label, x + w / 2, y + h / 2 + 6);
  clickBoxes.push({ x, y, w, h, action });
}
function titleBlock(sub) {
  ctx.textAlign = "center"; ctx.fillStyle = "#0a3552"; ctx.font = "900 64px sans-serif";
  ctx.fillText("THERMAL THIEF", W / 2 + 3, 103);
  ctx.fillStyle = "#ffffff"; ctx.fillText("THERMAL THIEF", W / 2, 100);
  ctx.font = "bold 21px sans-serif"; ctx.fillStyle = "#0a3552";
  ctx.fillText(sub, W / 2, 136);
}
function drawMenu() {
  backdrop(); titleBlock("No engine — steal lift from rival gliders over Vardane Vale");
  ctx.font = "bold 17px sans-serif"; ctx.fillStyle = "#123c5c"; ctx.textAlign = "center";
  ctx.fillText("12 sorties · 24 rivals · 18 refits · 20 feats · 36 named thermals — altitude is currency, rivals are fuel stations", W / 2, 164);
  // sortie cards 4x3
  SORTIES.forEach((s, i) => {
    const x = 52 + (i % 4) * 302, y = 196 + Math.floor(i / 4) * 128, locked = s.id > save.unlocked;
    panel(x, y, 288, 116, locked ? "rgba(60,80,95,0.88)" : "rgba(8,44,70,0.92)");
    ctx.textAlign = "left"; ctx.fillStyle = locked ? "#b0bec5" : "#ffe082"; ctx.font = "bold 19px sans-serif";
    ctx.fillText(`${s.id}. ${s.name}`, x + 14, y + 28);
    ctx.fillStyle = "#fff"; ctx.font = "15px sans-serif";
    ctx.fillText(`${s.from} → ${s.to}`, x + 14, y + 50);
    ctx.fillText(`${s.rings} rings · ${s.rivals} rivals · par ${s.par} m`, x + 14, y + 72);
    ctx.font = "13px sans-serif"; ctx.fillStyle = "#bfe3ff";
    ctx.fillText(locked ? "Locked — finish the previous sortie" : s.note.slice(0, 42), x + 14, y + 94);
    if (save.grades[s.id]) { ctx.fillStyle = "#8dff7a"; ctx.font = "900 30px sans-serif"; ctx.textAlign = "right";
      ctx.fillText(save.grades[s.id], x + 272, y + 36); }
    if (!locked) clickBoxes.push({ x, y, w: 288, h: 116, action: () => startSortie(i) });
  });
  button(252, 600, 230, 52, `HANGAR (${save.points} pts)`, () => screen = "hangar");
  button(525, 600, 230, 52, `FEATS ${save.feats.length}/20`, () => screen = "feats");
  button(798, 600, 230, 52, "FLY SORTIE " + Math.min(save.unlocked, 12), () => startSortie(Math.min(save.unlocked, 12) - 1), "#c75109");
  ctx.fillStyle = "#0d3552"; ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("Click a sortie · ←→/AD bank · ↑↓/WS pitch · SPACE dive brake · mouse steer · tailgate rivals to steal their wake", W / 2, 692);
  if (save.log.length) { ctx.font = "15px sans-serif"; ctx.fillStyle = "#14532d";
    ctx.fillText("Season log: " + save.log.slice(0, 2).join("   ·   "), W / 2, 722); }
}
function drawHangar() {
  backdrop(); titleBlock(`Hangar — 18 wing refits · you have ${save.points} feat points`);
  REFITS.forEach((r, i) => {
    const x = 40 + (i % 6) * 204, y = 190 + Math.floor(i / 6) * 138, owned = save.refits.includes(i);
    panel(x, y, 192, 126, owned ? "rgba(27,94,32,0.94)" : "rgba(8,44,70,0.92)");
    gliderShape(x + 96, y + 34, 17, (i % 5 - 2) * 0.22, ["#ffcf3f", "#e33f4e", "#2f7fe0", "#3fbf5a", "#e04fa8", "#f5821f"][i % 6], "#fff");
    ctx.textAlign = "center"; ctx.fillStyle = "#ffe082"; ctx.font = "bold 16px sans-serif";
    ctx.fillText(r.name, x + 96, y + 76);
    ctx.fillStyle = "#fff"; ctx.font = "14px sans-serif"; ctx.fillText(r.effect, x + 96, y + 96);
    ctx.font = "bold 15px sans-serif"; ctx.fillStyle = owned ? "#8dff7a" : save.points >= r.cost ? "#ffd54f" : "#ff9e80";
    ctx.fillText(owned ? "FITTED ✓" : `${r.cost} pts — click to fit`, x + 96, y + 117);
    if (!owned) clickBoxes.push({ x, y, w: 192, h: 126, action: () => {
      if (save.points >= r.cost) { save.points -= r.cost; save.refits.push(i); persist(); chime(700); } } });
  });
  button(525, 640, 230, 52, "BACK (ESC)", () => screen = "menu");
}
function drawFeats() {
  backdrop(); titleBlock(`Feat wall — ${save.feats.length}/20 earned · points buy refits`);
  FEATS.forEach((f, i) => {
    const x = 40 + (i % 5) * 246, y = 186 + Math.floor(i / 5) * 108, got = save.feats.includes(i);
    panel(x, y, 234, 96, got ? "rgba(27,94,32,0.94)" : "rgba(8,44,70,0.90)");
    ctx.textAlign = "left"; ctx.font = "900 24px sans-serif"; ctx.fillStyle = got ? "#ffd54f" : "#5b7d99";
    ctx.fillText(got ? "★" : "☆", x + 12, y + 34);
    ctx.fillStyle = "#ffe082"; ctx.font = "bold 16px sans-serif"; ctx.fillText(f.name, x + 44, y + 32);
    ctx.fillStyle = "#fff"; ctx.font = "13px sans-serif";
    const words = f.desc.split(" "); let line = "", ly = y + 54;
    for (const w of words) { if ((line + w).length > 30) { ctx.fillText(line, x + 14, ly); ly += 17; line = ""; } line += w + " "; }
    ctx.fillText(line, x + 14, ly);
    ctx.fillStyle = "#ffd54f"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "right";
    ctx.fillText(`+${f.points} pts`, x + 220, y + 86);
  });
  button(525, 648, 230, 52, "BACK (ESC)", () => screen = "menu");
}
function drawGrade() {
  backdrop(); const r = F.result, s = F.sortie;
  titleBlock(`${s.name} — landing grade`);
  panel(340, 200, 600, 330, "rgba(8,44,70,0.95)");
  ctx.textAlign = "center"; ctx.fillStyle = r.grade === "S" ? "#ffd54f" : "#8dff7a";
  ctx.font = "900 130px sans-serif"; ctx.fillText(r.grade, W / 2, 345);
  ctx.fillStyle = "#fff"; ctx.font = "bold 21px sans-serif";
  ctx.fillText(`Rings ${r.ringsDone}/${F.rings.length} · beat ${r.beaten}/${F.rivals.length} rivals · ${r.time}s`, W / 2, 398);
  ctx.font = "18px sans-serif";
  ctx.fillText(r.distStrip < 300 ? `Down at ${F.strip.name} with ${r.spare} m height spare (par ${s.par} m)`
    : `Forced landing ${r.distStrip} m short of ${F.strip.name} — steal more lift next time`, W / 2, 432);
  ctx.fillStyle = "#ffe082";
  ctx.fillText(F.newFeats.length ? "New feats: " + F.newFeats.map(f => f.name).join(", ") : `Feat points: ${save.points} — spend them in the hangar`, W / 2, 466);
  const next = Math.min(11, F.idx + 1);
  button(300, 566, 310, 56, `NEXT: ${SORTIES[next].name}`, () => startSortie(next), "#c75109");
  button(670, 566, 310, 56, "SEASON MAP", () => screen = "menu");
}

// ---------- main loop + input ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  clickBoxes = [];
  if (screen === "fly") { stepFlight(dt); if (screen === "fly") drawFlight(); else drawGrade(); }
  else if (screen === "menu") drawMenu();
  else if (screen === "hangar") drawHangar();
  else if (screen === "feats") drawFeats();
  else if (screen === "grade") drawGrade();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
addEventListener("keydown", e => {
  keys[e.code] = true; audio();
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (e.code === "Escape") screen = "menu";
  if (e.code === "Digit1") screen = "menu";
  if (e.code === "Digit2") screen = "hangar";
  if (e.code === "Digit3") screen = "feats";
  if (e.code === "Enter" && screen === "menu") startSortie(Math.min(save.unlocked, 12) - 1);
});
addEventListener("keyup", e => keys[e.code] = false);
function toGame(e) { const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
cv.addEventListener("mousemove", e => Object.assign(mouse, toGame(e)));
cv.addEventListener("mousedown", e => { Object.assign(mouse, toGame(e)); mouse.down = true; audio();
  for (const b of clickBoxes) if (mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h) { b.action(); break; } });
addEventListener("mouseup", () => mouse.down = false);
