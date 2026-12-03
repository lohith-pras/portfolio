// Fig 05 · Frames into spikes. A paddle slides past a Nicla Vision camera. A 12 × 8 pin board shows what
// gets sent: in frame mode every pin carries the whole picture, every frame; in spike mode a pin only pops
// where its pixel changed (ON brighter, OFF darker) and settles again. The cable runs to the Brainboard,
// whose AKD1500 only has to react to the pins that moved. Same idea as the live exhibit's frame/spikes toggle.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { k, draw, writePage, LOOP } from "../shell.mjs";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../../public/figures", "spikes.html");
const WIDTH = 600, HEIGHT = 380;

const PLATE = { x: -122, y: -72, w: 244, d: 142, r: 8 };
const CAM = [-84, -36], NICLA = { x: -96, y: -34, w: 24, d: 2, r: 0.6 }, NICLA_Z = 20, NICLA_H = 24;
const LENS = { x: -87, y: NICLA.y + NICLA.d, w: 6, d: 3, r: 0.8 }, LENS_Z = 31;
const RAIL = { x: -116, y: 4, w: 64, d: 6, r: 1 }, SWEEP = [-104, -64];
const PADDLE = { x: -7, y: 6, w: 14, d: 2, r: 0.5 }, PADDLE_Z = 7, PADDLE_H = 20;
const COLS = 12, ROWS = 8, PITCH = 7, PIN = 4, BOARD = { x: -38, y: -46, w: 92, d: 66, r: 2 }, BOARD_H = 5;
const PIN_X0 = BOARD.x + 8, PIN_Y0 = BOARD.y + 8, REST = 1, UP = 9;
const BRAIN = { x: 76, y: -66, w: 40, d: 42, r: 2 };

const P = k.fitProjection([...k.boxCorners(PLATE, -17, 0), [CAM[0], CAM[1], NICLA_Z + NICLA_H + 2]], WIDTH, HEIGHT, { pad: 22, azimuth: 40 });
const { at, S, L, D, W, byDepth, halo, plate, board } = draw(P);

function camera() {
  const [x, y] = CAM, out = [];
  const base = { x: x - 7, y: y - 7, w: 14, d: 14, r: 1.5 };
  out.push(halo(base, 0, 4));
  out.push(S(k.slabOf(base, 0, 2.5, P, 3, 0.5), { tone: "mid" }));
  out.push(D(k.corners(base, 2.4).map(([a, b]) => at([a, b, 2.5])), { size: 0.45 }));
  out.push(S(k.cylinder(x, y, 2.4, 2.5, NICLA_Z - 2.5 + 4, P, 20), { tone: "mid", crease: "none" }));
  out.push(S(k.slabOf({ x: x - 4, y: y - 3, w: 8, d: 5, r: 0.8 }, NICLA_Z - 2, 6, P, 2, 0.4), { tone: "mid" })); // clamp
  // Nicla Vision: a small board standing up, camera facing the paddle (+y)
  out.push(S(k.slabOf(NICLA, NICLA_Z, NICLA_H, P, 2, 0.3), { tone: "mid" }));
  out.push(S(k.slabOf(LENS, LENS_Z, 6, P, 3, 0.4), { tone: "hi", crease: "lo" }));
  const lensFace = k.sideMatrix([LENS.x + LENS.w / 2, LENS.y + LENS.d], LENS_Z + 3, P, "left");
  out.push(`<g transform="${lensFace}"><circle r="2.1" fill="var(--anatomy-shade-0)" stroke="var(--anatomy-hi)" stroke-width=".6" vector-effect="non-scaling-stroke"/><circle r=".7" fill="var(--anatomy-lit)"/></g>`);
  const face = k.sideMatrix([NICLA.x, NICLA.y + NICLA.d], NICLA_Z + NICLA_H, P, "left");
  out.push(`<g transform="${face}">` +
    [[3, 3], [21, 3], [3, 21], [21, 21]].map(([u, v]) => `<circle cx="${u}" cy="${v}" r=".9" fill="none" stroke="var(--anatomy-lo)" stroke-width=".6" vector-effect="non-scaling-stroke"/>`).join("") +
    `<rect x="14" y="14" width="6" height="5" rx=".5" fill="var(--anatomy-shade-2)" stroke="var(--anatomy-lo)" stroke-width=".6" vector-effect="non-scaling-stroke"/></g>`);
  return out.join("");
}

function rail() {
  const out = [halo(RAIL, 0, 3)];
  out.push(S(k.slabOf(RAIL, 0, 3, P, 3, 0.4), { tone: "mid" }));
  for (const x of [RAIL.x, RAIL.x + RAIL.w - 4]) out.push(S(k.slabOf({ x, y: RAIL.y - 2, w: 4, d: RAIL.d + 4, r: 0.8 }, 0, 8, P, 2, 0.4), { tone: "mid" }));
  const t = k.topTicks(RAIL.x + 6, RAIL.x + RAIL.w - 6, 4, 5, RAIL.y + 0.6, 3, [1.2, 2.2], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  return out.join("");
}
function paddle() {
  const out = [];
  out.push(S(k.slabOf({ x: -6, y: RAIL.y - 1, w: 12, d: RAIL.d + 2, r: 1 }, 3, 4, P, 3, 0.4), { tone: "mid" }));
  out.push(S(k.slabOf(PADDLE, PADDLE_Z, PADDLE_H, P, 2, 0.4), { tone: "hi", crease: "lo" }));
  return out.join("");
}

function pinBoard() {
  const out = [halo(BOARD, 0, 6)];
  out.push(S(k.slabOf(BOARD, 0, BOARD_H, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(BOARD, 2, P, 4), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(BOARD, 3), BOARD_H, P, 4), { tone: "faint" }));
  out.push(D(k.corners(BOARD, 4).map(([x, y]) => at([x, y, BOARD_H])), { size: 0.45 }));
  return out.join("");
}
const pinPlan = (c, r) => ({ x: PIN_X0 + c * PITCH, y: PIN_Y0 + r * PITCH, w: PIN, d: PIN, r: 0.6 });

function brainboard() {
  const out = [board(BRAIN)], top = board.top;
  const chip = { x: BRAIN.x + 12, y: BRAIN.y + 12, w: 16, d: 16, r: 0.8 };
  out.push(S(k.slabOf(chip, top, 1.8, P, 3, 0.4), { tone: "hi", crease: "lo" }));
  out.push(k.faceTextSvg(k.topMatrix([chip.x + 8, chip.y + 9], top + 1.8, P, "x"), "AKD1500", { size: 2.4, tone: "lo", anchor: "middle" }));
  for (let i = 0; i < 4; i++) out.push(S(k.slabOf({ x: BRAIN.x + 6 + i * 8, y: BRAIN.y + 33, w: 4, d: 2.4, r: 0.4 }, top, 1.4, P, 2), { tone: "lo" })); // caps
  out.push(S(k.slabOf({ x: BRAIN.x + 4, y: BRAIN.y + 4, w: 6, d: 30, r: 0.4 }, top, 2.5, P, 2), { tone: "lo" })); // header
  out.push(D(Array.from({ length: 10 }, (_, i) => at([BRAIN.x + 7, BRAIN.y + 6 + i * 2.8, top + 2.5])), { size: 0.4, tone: "mid" }));
  out.push(`<g data-part="busy">${D([at([BRAIN.x + 34, BRAIN.y + 6, top])], { size: 1, tone: "faint" })}</g>`);
  return out.join("");
}

const cable = [[NICLA.x + 20, NICLA.y, NICLA_Z], [NICLA.x + 20, NICLA.y - 4, NICLA_Z], [NICLA.x + 20, NICLA.y - 4, 0.6], [NICLA.x + 20, -60, 0.6], [BRAIN.x - 6, -60, 0.6], [BRAIN.x - 6, BRAIN.y + 12, 0.6], [BRAIN.x - 6, BRAIN.y + 12, board.top + 2.5], [BRAIN.x + 4, BRAIN.y + 12, board.top + 2.5]];

const pins = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) pins.push({ r, c });
pins.sort((a, b) => k.depthOf([PIN_X0 + a.c * PITCH, PIN_Y0 + a.r * PITCH, 0], P) - k.depthOf([PIN_X0 + b.c * PITCH, PIN_Y0 + b.r * PITCH, 0], P));

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "A paddle slides past a small camera board. A 12 by 8 pin board shows what the camera sends. In frame mode every pin carries the picture on every frame; in spike mode only the pins whose pixel changed pop up, so the chip on the board behind only reacts to what moved.",
  body: [
    plate(PLATE, { label: { x: -114, y: 52, w: 36, d: 9, r: 1 } }),
    brainboard(),
    W(cable, { tone: "mid" }),
    camera(),
    rail(),
    `<g data-part="paddle">${paddle()}</g>`,
    pinBoard(),
    `<g data-part="pins">${pins.map(({ r, c }) => `<g data-pin="${r * COLS + c}">${k.solidSvg(k.slabOf(pinPlan(c, r), BOARD_H, REST, P, 2), { tone: "mid", crease: "none" })}</g>`).join("")}</g>`,
  ],
});

const live = `${LOOP}
const P = ${JSON.stringify(P)}, COLS = ${COLS}, ROWS = ${ROWS}, PITCH = ${PITCH}, PIN = ${PIN}, PIN_X0 = ${PIN_X0}, PIN_Y0 = ${PIN_Y0};
const BOARD_H = ${BOARD_H}, REST = ${REST}, UP = ${UP}, SWEEP = ${JSON.stringify(SWEEP)}, PADDLE_W = ${PADDLE.w};
const paddleEl = svg.querySelector('[data-part="paddle"]'), busy = svg.querySelector('[data-part="busy"] .iso-dots');
const pinEl = [...svg.querySelectorAll("[data-pin]")].reduce((m, g) => (m[+g.dataset.pin] = g, m), []);
const N = COLS * ROWS, h = new Float32Array(N).fill(REST), kind = new Int8Array(N), shown = new Float32Array(N).fill(REST);
const level = new Float32Array(N), seen = new Float32Array(N); // pixel brightness now, and at its last event
const span = (SWEEP[1] - SWEEP[0]) + PADDLE_W, colW = span / COLS;
// image: the paddle covers rows 1–6; a column's brightness is how much of it the paddle covers
const image = (x) => { const a = x - PADDLE_W / 2 - (SWEEP[0] - PADDLE_W / 2); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const o = Math.max(0, Math.min(a + PADDLE_W, (c + 1) * colW) - Math.max(a, c * colW)) / colW; level[r * COLS + c] = r >= 1 && r <= 6 ? o : 0; } };
const plan = (i) => ({ x: PIN_X0 + (i % COLS) * PITCH, y: PIN_Y0 + Math.floor(i / COLS) * PITCH, w: PIN, d: PIN, r: 0.6 });
let mode = "spikes", x = SWEEP[0], dir = 1, touring = !still.matches, tour = 0, idle = 0, fired = 0, rate = 0;
const run = loop((dt) => {
  if (touring) { tour += dt; if (tour > 8) { tour = 0; mode = mode === "spikes" ? "frame" : "spikes"; } }
  x += dir * dt * 26; if (x > SWEEP[1]) { x = SWEEP[1]; dir = -1; } if (x < SWEEP[0]) { x = SWEEP[0]; dir = 1; }
  paddleEl.setAttribute("transform", translateAlong(P, [x, 0, 0]));
  image(x);
  fired = 0;
  for (let i = 0; i < N; i++) {
    if (mode === "frame") { h[i] = REST + level[i] * (UP - REST); kind[i] = level[i] > 0.5 ? 2 : 0; fired++; continue; }
    const d = level[i] - seen[i];
    if (Math.abs(d) > 0.25) { seen[i] = level[i]; h[i] = UP; kind[i] = d > 0 ? 1 : -1; }
    h[i] = REST + (h[i] - REST) * Math.exp(-dt / 0.18);
    if (h[i] > REST + 0.6) fired++; else kind[i] = 0;
  }
  rate += (fired - rate) * (1 - Math.exp(-dt / 0.3));
  for (let i = 0; i < N; i++) {
    const next = still.matches ? h[i] : shown[i] + (h[i] - shown[i]) * (1 - Math.exp(-dt / 0.04));
    if (Math.abs(next - shown[i]) < 0.03 && pinEl[i].dataset.k === String(kind[i])) continue;
    shown[i] = next; pinEl[i].dataset.k = String(kind[i]);
    pinEl[i].innerHTML = solidSvg(slabOf(plan(i), BOARD_H, shown[i], P, 2), { tone: kind[i] === -1 ? "mid" : kind[i] ? "hi" : "mid", lit: kind[i] === 1, crease: "none" });
  }
  busy.setAttribute("data-tone", rate > 1 ? "hi" : "faint");
  say(mode === "frame" ? "frame · " + N + " of " + N + " pixels sent, every frame" : "spikes · " + Math.round(rate) + " of " + N + " pins firing");
});
const toggle = () => { mode = mode === "spikes" ? "frame" : "spikes"; seen.set(level); touring = false; clearTimeout(idle); idle = setTimeout(() => { touring = !still.matches; tour = 0; }, 6000); run(); };
stage.addEventListener("click", toggle);
stage.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(); } });
`;

writePage(OUT, {
  fig: "Fig 05", title: "Frames into spikes", hint: "Click: frame / spikes", readout: "spikes · 0 of 96 pins firing",
  stageLabel: "Camera, pin board and neuromorphic chip; press Enter to switch between frames and spikes", role: "button",
  stage: svg, live,
});
