// Fig 01 · Always locked. A bench rig: fingerprint sensor → ESP32 → relay → solenoid lock.
// Hold the figure: the sensor ring fills over 1.1 s, the relay closes, the bolt pulls back; 3 s later it shoots home.
// Timings mirror the live site's exhibit 01 (src/components/Play.tsx), not measured ECU numbers.
// Build: node mockups/figures/always-locked/build.mjs  → writes mockups/figures/always-locked.html
import { writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = join(homedir(), ".claude/skills/anatomy");
const k = await import(join(SKILL, "kit/iso-kit.mjs"));
const { kitScript } = await import(join(SKILL, "scripts/inline-kit.mjs"));
const { PAGE_CSS, GATE } = await import("../shell.mjs");

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../../../public/figures", "always-locked.html");
const WIDTH = 600, HEIGHT = 380;

// ── model ──
const HOLD = 1.1, OPEN = 3; // seconds
const BOLT_Y = 21, BOLT_D = 12, BOLT_Z = 5, BOLT_H = 10, BOLT_W = 40;
const TIP_LOCKED = 14, STROKE = 15; // bolt tip x when home, travel when pulled

// ── plan ──
const PLATE = { x: -120, y: -70, w: 232, d: 136, r: 8 };
const PLATE_H = 12, FOOT_H = 5;
const SENSOR = [-82, 26], SENSOR_R = 15;
const BEZEL = { x: -105, y: 3, w: 46, d: 46, r: 7 };
const ESP = { x: -58, y: -60, w: 82, d: 40, r: 2 };
const RELAY = { x: 44, y: -60, w: 46, d: 32, r: 2 };
const POST_H = 6, PCB = 1.6, PCB_TOP = POST_H + PCB;
const HOUSING = { x: 42, y: 12, w: 48, d: 30, r: 2 };
const FLANGE = { x: 36, y: 5, w: 60, d: 44, r: 3 };
const KEEPER = { x: 2, y: 10, w: 28, d: 34, r: 1.5 };
const DUP = 6; // dupont housing height

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [RELAY.x + 10, RELAY.y + 5, 26], [-22, -22, PCB_TOP + 2.5 + DUP + 6]],
  WIDTH, HEIGHT, { pad: 26, azimuth: 40 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const W = (pts, style) => k.wireSvg(at(pts[0]), at(pts[pts.length - 1]), { via: pts.slice(1, -1).map(at), ...style });

function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 22))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // label plate, front-left
  const label = { x: -108, y: 52, w: 40, d: 10, r: 1 };
  out.push(S(k.slabOf(label, 0, 0.8, P, 4), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline(k.insetPlan(label, 1.6), 0.8, P), { tone: "faint" }));
  [[22, 55], [16, 57.4], [26, 59.8]].forEach(([len, y]) => out.push(L(k.lineOnTop([label.x + 4, y], [label.x + 4 + len, y], 0.8, P), { tone: "lo", free: true })));
  out.push(D([at([label.x + 2, label.y + 5, 0.8]), at([label.x + label.w - 2, label.y + 5, 0.8])], { size: 0.4 }));
  // ruler strip along the front edge
  const strip = { x: -45, y: PLATE.y + PLATE.d - 14, w: 150, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const t = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }));
  return out.join("");
}

function board(plan) {
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(plan, 4), 0, 0.1, P)}" style="filter:blur(5px)"/>`];
  for (const [x, y] of byDepth(k.corners(plan, 3.5))) out.push(S(k.cylinder(x, y, 2, 0, POST_H, P, 16), { tone: "mid", crease: "none" }));
  out.push(S(k.slabOf(plan, POST_H, PCB, P, 4, 0.3), { tone: "mid" }));
  out.push(L(k.corners(plan, 3.5).map(([x, y]) => k.ring(x, y, 1.6, PCB_TOP, P, 14)).join(""), { tone: "lo" }));
  out.push(D(k.corners(plan, 3.5).map(([x, y]) => at([x, y, PCB_TOP])), { size: 0.45 }));
  return out.join("");
}

function header(x0, y, count, z) {
  const strip = { x: x0 - 1.3, y: y - 1.3, w: count * 2.6, d: 2.6, r: 0.3 };
  return S(k.slabOf(strip, z, 2.5, P, 2), { tone: "lo" }) + D(Array.from({ length: count }, (_, i) => at([x0 + i * 2.6, y, z + 2.5])), { size: 0.4, tone: "mid" });
}

function dupont(x, y, z) {
  return S(k.slabOf({ x: x - 1.3, y: y - 1.3, w: 2.6, d: 2.6, r: 0.3 }, z, DUP, P, 2), { tone: "lo", crease: "lo" });
}

function esp32() {
  const out = [board(ESP)];
  // antenna keep-out on the far end, then the WROOM module can
  const ant = { x: ESP.x + 3, y: ESP.y + 9, w: 8, d: 22, r: 0.5 };
  out.push(S(k.slabOf(ant, PCB_TOP, 0.8, P, 2), { tone: "mid", crease: "none" }));
  const zig = []; for (let i = 0; i <= 9; i++) zig.push([ant.x + (i % 2 ? ant.w : 1.5), ant.y + i * ant.d / 9]);
  out.push(L(k.onTop(zig, PCB_TOP + 0.8, P), { tone: "faint" }));
  const can = { x: ESP.x + 11, y: ESP.y + 8, w: 24, d: 24, r: 1 };
  out.push(S(k.slabOf(can, PCB_TOP, 3.2, P, 3, 0.4), { tone: "hi", crease: "lo" }));
  out.push(L(k.planOutline(k.insetPlan(can, 1.6), PCB_TOP + 3.2, P, 3), { tone: "faint" }));
  out.push(k.faceTextSvg(k.topMatrix([can.x + 12, can.y + 13.5], PCB_TOP + 3.2, P, "x"), "ESP32", { size: 3, tone: "lo", anchor: "middle" }));
  // USB-UART chip, buttons, power LED, micro-USB
  out.push(S(k.slabOf({ x: ESP.x + 46, y: ESP.y + 15, w: 8, d: 8, r: 0.4 }, PCB_TOP, 1.2, P, 2), { tone: "lo" }));
  for (const [x, y] of byDepth([[ESP.x + 64, ESP.y + 9], [ESP.x + 64, ESP.y + 31]])) {
    out.push(S(k.slabOf({ x: x - 2.4, y: y - 2, w: 4.8, d: 4, r: 0.4 }, PCB_TOP, 1.2, P, 2), { tone: "mid" }));
    out.push(S(k.cylinder(x, y, 1.2, PCB_TOP + 1.2, 1, P, 14), { tone: "hi" }));
  }
  out.push(D([at([ESP.x + 56, ESP.y + 20, PCB_TOP])], { size: 0.7, tone: "mid" }));
  out.push(S(k.slabOf({ x: ESP.x + ESP.w - 5, y: ESP.y + 16, w: 6.5, d: 8, r: 0.6 }, PCB_TOP, 3, P, 2, 0.3), { tone: "mid" }));
  // two pin headers along the long edges
  out.push(header(ESP.x + 14, ESP.y + 3.5, 25, PCB_TOP));
  out.push(header(ESP.x + 14, ESP.y + ESP.d - 3.5, 25, PCB_TOP));
  return out.join("");
}

const RELAY_IN = [RELAY.x + 6, RELAY.y + RELAY.d - 3.5];
const TERM = [RELAY.x + 38, [RELAY.y + 8, RELAY.y + 15, RELAY.y + 22]];
function relay() {
  const out = [board(RELAY)];
  out.push(header(RELAY_IN[0], RELAY_IN[1], 3, PCB_TOP));
  out.push(S(k.slabOf({ x: RELAY.x + 4, y: RELAY.y + 16, w: 5, d: 3, r: 0.3 }, PCB_TOP, 2, P, 2), { tone: "lo" })); // transistor
  const cube = { x: RELAY.x + 5, y: RELAY.y + 3, w: 22, d: 17, r: 1 };
  out.push(S(k.slabOf(cube, PCB_TOP, 15, P, 3, 0.6), { tone: "hi", crease: "lo", inner: L(k.sideSeam(cube, PCB_TOP + 3, P, 3), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(cube, 2.4), PCB_TOP + 15, P, 3), { tone: "faint" }));
  const block = { x: TERM[0] - 5, y: RELAY.y + 3.5, w: 10, d: 23, r: 0.6 };
  out.push(S(k.slabOf(block, PCB_TOP, 9, P, 2, 0.4), { tone: "mid" }));
  for (const y of TERM[1]) {
    out.push(S(k.cylinder(TERM[0], y, 2.4, PCB_TOP + 9, 0.6, P, 18), { tone: "hi" }));
    out.push(L(k.lineOnTop([TERM[0] - 1.8, y], [TERM[0] + 1.8, y], PCB_TOP + 9.6, P), { tone: "lo" }));
  }
  return out.join("");
}

const LED = [RELAY.x + 14, RELAY.y + RELAY.d - 4];
const relayLed = () => `<g data-part="led">${D([at([LED[0], LED[1], PCB_TOP])], { size: 1.1, tone: "faint" })}</g>`;

function sensor() {
  const [x, y] = SENSOR;
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(BEZEL, 3), 0, 0.1, P)}" style="filter:blur(5px)"/>`];
  out.push(S(k.slabOf({ x: x - 5, y: BEZEL.y - 4, w: 10, d: 5, r: 0.6 }, 0.8, 3.6, P, 2), { tone: "lo" })); // JST connector, back face
  out.push(S(k.slabOf(BEZEL, 0, 6, P, 6, 0.8), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(BEZEL, 3), 6, P, 6), { tone: "faint" }));
  out.push(D(k.corners(BEZEL, 5.5).map(([sx, sy]) => at([sx, sy, 6])), { size: 0.5 }));
  out.push(S(k.cylinder(x, y, SENSOR_R, 6, 3, P, 64, 0.6), { tone: "mid" }));            // metal ring
  out.push(L(k.ring(x, y, 12.6, 9, P, 64), { tone: "lo" }));                               // LED ring groove
  out.push(S(k.cylinder(x, y, 11, 9, 0.5, P, 56), { tone: "hi", crease: "none" }));       // sensing window
  out.push(L([3, 5.2, 7.4, 9.4].map((r) => k.ring(x, y, r, 9.5, P, 48)).join(""), { tone: "faint" })); // ridge rings
  return out.join("");
}

// progress arc on the LED ring, rebuilt per frame
const arcAt = (share) => {
  if (share <= 0.002) return "";
  const n = Math.max(2, Math.round(64 * share)), pts = [];
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * share * Math.PI * 2; pts.push([SENSOR[0] + Math.cos(a) * 12.6, SENSOR[1] + Math.sin(a) * 12.6]); }
  return k.onTop(pts, 9.05, P);
};

function keeperBack() {
  const out = [];
  out.push(S(k.slabOf(KEEPER, 0, 3, P, 3, 0.4), { tone: "mid" }));
  out.push(D([at([KEEPER.x + 3, KEEPER.y + 3, 3]), at([KEEPER.x + 3, KEEPER.y + KEEPER.d - 3, 3])], { size: 0.45 }));
  out.push(S(k.slabOf({ x: KEEPER.x + 1, y: BOLT_Y - 1, w: 4, d: BOLT_D + 2, r: 0.6 }, 3, 12, P, 2, 0.4), { tone: "mid" })); // back stop
  out.push(S(k.slabOf({ x: KEEPER.x + 1, y: KEEPER.y + 1, w: 22, d: BOLT_Y - 1 - KEEPER.y - 1, r: 0.8 }, 3, 12, P, 3, 0.5), { tone: "mid" })); // far cheek
  return out.join("");
}
function keeperFront() {
  const cheek = { x: KEEPER.x + 1, y: BOLT_Y + BOLT_D + 1, w: 22, d: KEEPER.y + KEEPER.d - 1 - BOLT_Y - BOLT_D - 1, r: 0.8 };
  return S(k.slabOf(cheek, 3, 12, P, 3, 0.5), { tone: "mid" }) + D([at([cheek.x + 4, cheek.y + cheek.d / 2, 15]), at([cheek.x + 18, cheek.y + cheek.d / 2, 15])], { size: 0.45 });
}

function bolt() {
  const plan = { x: TIP_LOCKED, y: BOLT_Y, w: BOLT_W, d: BOLT_D, r: 3 };
  return S(k.slabOf(plan, BOLT_Z, BOLT_H, P, 4, 0.8), { tone: "hi", lit: true });
}

function housing() {
  const out = [];
  out.push(S(k.slabOf(FLANGE, 0, 2, P, 4, 0.4), { tone: "mid" }));
  out.push(L(k.corners(FLANGE, 4).map(([x, y]) => k.ring(x, y, 1.8, 2, P, 14)).join(""), { tone: "lo" }));
  out.push(D(k.corners(FLANGE, 4).map(([x, y]) => at([x, y, 2])), { size: 0.45 }));
  out.push(S(k.slabOf(HOUSING, 2, 20, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(HOUSING, 16, P, 4), { tone: "faint" }) }));
  const lid = k.insetPlan(HOUSING, 3);
  out.push(L(k.planOutline(lid, 22, P, 4), { tone: "faint" }));
  out.push(D(k.corners(lid, 2.5).map(([x, y]) => at([x, y, 22])), { size: 0.45 }));
  // solenoid coil seen through a top window
  const win = { x: HOUSING.x + 10, y: HOUSING.y + 8, w: 26, d: 14, r: 1.5 };
  out.push(S(k.slabOf(win, 22, 0.4, P, 3), { tone: "lo", crease: "none" }));
  out.push(L(Array.from({ length: 12 }, (_, i) => k.lineOnTop([win.x + 2 + i * 2, win.y], [win.x + 2 + i * 2, win.y + win.d], 22.4, P)).join(""), { tone: "lo" }));
  // cable gland on the +x face
  out.push(S(k.slabOf({ x: HOUSING.x + HOUSING.w, y: HOUSING.y + 11, w: 3, d: 8, r: 0.6 }, 8, 6, P, 2), { tone: "lo" }));
  return out.join("");
}

// ── wires: lie on the plate, rise at the parts, end on a pin, terminal or gland ──
const PIN_Z = PCB_TOP + 2.5, TOP = PIN_Z + DUP;
const ESP_FRONT = ESP.y + ESP.d - 3.5;
const sensorWire = [[SENSOR[0], BEZEL.y - 4, 2.6], [SENSOR[0], -10, 0.6], [-20, -10, 0.6], [-20, -10, TOP + 4], [-20, ESP_FRONT, TOP + 4], [-20, ESP_FRONT, TOP]];
const signalWire = [[ESP.x + 14 + 2.6 * 20, ESP_FRONT, TOP], [ESP.x + 14 + 2.6 * 20, ESP_FRONT, TOP + 6], [RELAY_IN[0], ESP_FRONT, TOP + 6], [RELAY_IN[0], RELAY_IN[1], TOP + 6], [RELAY_IN[0], RELAY_IN[1], TOP]];
const powerWire = [[TERM[0] + 5, TERM[1][2], PCB_TOP + 4.5], [RELAY.x + RELAY.w + 6, TERM[1][2], PCB_TOP + 4.5], [RELAY.x + RELAY.w + 6, TERM[1][2], 0.6], [RELAY.x + RELAY.w + 6, HOUSING.y + 15, 0.6], [RELAY.x + RELAY.w + 6, HOUSING.y + 15, 11], [HOUSING.x + HOUSING.w + 3, HOUSING.y + 15, 11]];

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "A bench rig for a fingerprint-locked scooter. A round fingerprint sensor is wired to an ESP32 board, which drives a relay, which powers a solenoid lock whose bolt sits in a keeper. Hold the figure and the sensor ring fills over 1.1 seconds, the relay closes and the bolt pulls back. Three seconds later it shoots home.",
  body: [
    plate(),
    W(sensorWire.slice(0, 3), { tone: "mid", ends: "from" }),
    esp32(),
    relay(), relayLed(),
    W(signalWire, { tone: "mid" }),
    dupont(signalWire[0][0], ESP_FRONT, PIN_Z), dupont(RELAY_IN[0], RELAY_IN[1], PIN_Z),
    W(sensorWire.slice(2), { tone: "mid", ends: "to" }),
    dupont(-20, ESP_FRONT, PIN_Z),
    keeperBack(),
    `<g data-part="bolt">${bolt()}</g>`,
    keeperFront(),
    W(powerWire.slice(0, 4), { tone: "mid", ends: "from" }),
    housing(),
    W(powerWire.slice(3), { tone: "mid", ends: "to" }),
    sensor(),
    `<path data-part="arc" class="iso-line" data-tone="lit" data-free="both" d="" style="stroke-width:1.4"/>`,
  ],
});

const live = `
const P = ${JSON.stringify(P)}, SENSOR = ${JSON.stringify(SENSOR)}, HOLD = ${HOLD}, OPEN = ${OPEN}, STROKE = ${STROKE};
const arcAt = ${arcAt.toString().replace(/k\./g, "")};
const stage = document.querySelector(".iso-stage"), svg = stage.querySelector("svg");
const bolt = svg.querySelector('[data-part="bolt"]'), arc = svg.querySelector('[data-part="arc"]'), led = svg.querySelector('[data-part="led"] .iso-dots');
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
// locked --press--> holding --1.1 s--> open --3 s--> locked; letting go while holding drops back to locked
let state = "locked", held = 0, open = 0, pressed = false, shown = 0, pos = 0, vel = 0;
let frame = 0, last = 0, visible = false, touring = !still.matches, tour = 0, idle = 0;
function step(dt) {
  if (touring) { tour = (tour + dt) % 7; pressed = tour > 0.6 && tour < 2.2; }
  if (state === "locked" && pressed) { state = "holding"; held = 0; }
  if (state === "holding") { if (!pressed) state = "locked"; else if ((held += dt) >= HOLD) { state = "open"; open = 0; } }
  if (state === "open" && (open += dt) >= OPEN) state = "locked";
  const want = state === "holding" ? held / HOLD : state === "open" ? 1 : 0;
  shown = still.matches ? want : shown + (want - shown) * (1 - Math.exp(-dt / (want < shown ? 0.18 : 0.04)));
  // solenoid pulls hard, return spring pushes home: two stiffnesses, light damping
  const goal = state === "open" ? STROKE : 0, stiff = state === "open" ? 900 : 520, drag = 2 * Math.sqrt(stiff) * 0.8;
  if (still.matches) { pos = goal; vel = 0; } else for (let i = 0; i < 4; i++) { vel += ((goal - pos) * stiff - vel * drag) * dt / 4; pos += vel * dt / 4; }
}
function draw() {
  bolt.setAttribute("transform", translateAlong(P, [pos, 0, 0]));
  arc.setAttribute("d", arcAt(shown));
  led.setAttribute("data-tone", state === "open" ? "hi" : "faint");
  const text = state === "open" ? "unlocked · relocks in " + Math.max(0, OPEN - open).toFixed(1) + " s" : state === "holding" ? "reading print · " + held.toFixed(1) + " / " + HOLD + " s" : "locked · bolt home";
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuetext", text);
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60; last = now;
  step(dt); draw();
  frame = visible ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const press = (on) => { touring = false; pressed = on; clearTimeout(idle); if (!on) idle = setTimeout(() => { touring = !still.matches; tour = 2.6; }, 5000); run(); };
let seen = false;
${GATE}
const see = () => { visible = seen && !parked; run(); };
gate.push(see);
new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; see(); }).observe(stage);
stage.addEventListener("pointerdown", (e) => { e.preventDefault(); press(true); });
addEventListener("pointerup", () => pressed && press(false));
addEventListener("pointercancel", () => pressed && press(false));
stage.addEventListener("pointerleave", () => pressed && press(false));
stage.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); press(true); } });
stage.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") press(false); });
draw();
`;

const body = k.plateHtml({
  fig: "Fig 01",
  title: "Always locked",
  hint: "Hold to unlock",
  readout: "locked · bolt home",
  body: `<div class="iso-stage" tabindex="0" role="button" aria-label="Hold to unlock: press and hold, or hold Space" style="cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none">${svg}</div>`,
});

// ponytail: own page shell so the figure can sit in a bento tile via <iframe>; the tile is the frame
const css = PAGE_CSS;
writeFileSync(OUT, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fig 01 · Always locked</title><style>${k.ISO_CSS}${css}</style></head><body class="iso" data-theme="dark">${body}<script type="module">${(kitScript() + "\n" + live).replace(/<\/(script)/gi, "<\\/$1")}</script></body></html>`);
console.log("wrote", OUT);
