// Fig 02 · Ten minutes to one. Two trays hold the same 24 test records; one is a failure.
// Back tray: one reader walks card by card (before, 10 min). Front tray: a comb of 4 readers works the
// 4 lanes in parallel, in batches (after, under 1 min). Clocks run at 30× like the live exhibit.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { k, draw, writePage, LOOP } from "../shell.mjs";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../../public/figures", "test-records.html");
const WIDTH = 600, HEIGHT = 380;

// ── model (seconds): the failure is record 22 of 24 ──
const N = 24, FAIL = 21, LANES = 4, PER_LANE = N / LANES;
const BEFORE = 600, AFTER = 55, SPEED = 30;
const BEFORE_PER = BEFORE / (FAIL + 1);                 // one head, card by card
const AFTER_PER = AFTER / ((FAIL % PER_LANE) + 1);      // four heads, each down its own lane

// ── plan ──
const PITCH = 6, X0 = -70, CARD = { w: 1.4, d: 20, h: 16 };
const cardX = (i) => X0 + i * PITCH;
const TRAYS = { before: { x: -78, y: -64, w: 156, d: 28, r: 1.5 }, after: { x: -78, y: 4, w: 156, d: 28, r: 1.5 } };
const FLOOR = 2, BACK_H = 12, FRONT_H = 7;
const RAIL_GAP = 13, BEAM_Z = 34, HEAD_Z = 28, LIFT = 6;
const PLATE = { x: -100, y: -94, w: 200, d: 150, r: 8 };

const P = k.fitProjection([...k.boxCorners(PLATE, -17, 0), [X0, TRAYS.before.y - RAIL_GAP, BEAM_Z + 4]], WIDTH, HEIGHT, { pad: 22, azimuth: 40 });
const { at, S, L, D, byDepth, halo, plate } = draw(P);

function trayBack(t) {
  const out = [halo(t, 0, 4)];
  out.push(S(k.slabOf(t, 0, FLOOR, P, 3, 0.4), { tone: "mid" }));
  out.push(S(k.slabOf({ x: t.x, y: t.y, w: t.w, d: 3, r: 0.6 }, FLOOR, BACK_H, P, 2, 0.4), { tone: "mid" }));              // back wall
  out.push(S(k.slabOf({ x: t.x, y: t.y + 3, w: 3, d: t.d - 6, r: 0.6 }, FLOOR, BACK_H, P, 2, 0.4), { tone: "mid" }));        // far end
  out.push(L(Array.from({ length: LANES - 1 }, (_, i) => k.lineOnTop([cardX((i + 1) * PER_LANE) - PITCH / 2, t.y + 3], [cardX((i + 1) * PER_LANE) - PITCH / 2, t.y + t.d - 3], FLOOR, P)).join(""), { tone: "faint" })); // lane marks
  return out.join("");
}
function trayFront(t) {
  const out = [];
  out.push(S(k.slabOf({ x: t.x + t.w - 3, y: t.y + 3, w: 3, d: t.d - 6, r: 0.6 }, FLOOR, BACK_H, P, 2, 0.4), { tone: "mid" })); // near end
  const wall = { x: t.x, y: t.y + t.d - 3, w: t.w, d: 3, r: 0.6 };
  out.push(S(k.slabOf(wall, FLOOR, FRONT_H, P, 2, 0.4), { tone: "mid" }));
  // card-holder label slots on the front wall, one per lane
  const z = FLOOR + FRONT_H;
  for (let i = 0; i < LANES; i++) {
    const x = cardX(i * PER_LANE) + 4, slot = { x, y: wall.y + 0.6, w: 22, d: 1.8, r: 0.4 };
    out.push(L(k.planOutline(slot, z, P, 2), { tone: "lo" }));
  }
  out.push(D([at([t.x + 3, wall.y + 1.5, z]), at([t.x + t.w - 3, wall.y + 1.5, z])], { size: 0.45 }));
  return out.join("");
}
function card(t, i) {
  const plan = { x: cardX(i) - CARD.w / 2, y: t.y + (t.d - CARD.d) / 2, w: CARD.w, d: CARD.d, r: 0.3 };
  const fail = i === FAIL;
  const tab = { x: plan.x, y: plan.y + 2 + (i % 3) * 5, w: CARD.w, d: 4, r: 0.3 }; // index tab, staggered like a real card file
  const body = S(k.slabOf(plan, FLOOR, CARD.h, P, 2), { tone: fail ? "hi" : "mid", lit: fail, crease: "none" }) +
    S(k.slabOf(tab, FLOOR + CARD.h, 2, P, 2), { tone: fail ? "hi" : "mid", lit: fail, crease: "none" });
  return fail ? `<g data-fail>${body}</g>` : body;
}

// a cantilever reader carriage: block on a rail behind the tray, post, beam along x, one arm + head per lane it reads
function rail(t) {
  const y = t.y - RAIL_GAP;
  return S(k.slabOf({ x: t.x, y: y - 3, w: t.w, d: 6, r: 1 }, 0, 2.5, P, 3, 0.4), { tone: "mid" }) +
    D([t.x + 4, t.x + t.w - 4].map((x) => at([x, y, 2.5])), { size: 0.45 });
}
function carriageLow(t, arms) {
  const y = t.y - RAIL_GAP, out = [];
  for (const x of byDepth(arms.map((ax) => [ax, y])).map(([ax]) => ax)) {
    out.push(S(k.slabOf({ x: x - 6, y: y - 5, w: 12, d: 10, r: 1.2 }, 2.5, 4, P, 3, 0.5), { tone: "mid" }));
    out.push(D([at([x - 4, y + 3.5, 6.5]), at([x + 4, y + 3.5, 6.5])], { size: 0.4 }));
    out.push(S(k.cylinder(x, y, 2.4, 6.5, BEAM_Z - 6.5, P, 20), { tone: "mid", crease: "none" }));
    out.push(L(k.sideArc(x, y, 2.4, 20, P, 12), { tone: "faint" }));
  }
  return out.join("");
}
function carriageHigh(t, arms) {
  const y = t.y - RAIL_GAP, cy = t.y + t.d / 2, out = [];
  const x0 = Math.min(...arms) - 4, x1 = Math.max(...arms) + 4;
  out.push(S(k.slabOf({ x: x0, y: y - 3, w: x1 - x0, d: 6, r: 1 }, BEAM_Z, 4, P, 3, 0.5), { tone: "mid" }));
  for (const x of arms) {
    out.push(S(k.slabOf({ x: x - 2, y: y + 3, w: 4, d: cy + 4 - y - 3, r: 0.8 }, BEAM_Z + 0.5, 3, P, 2, 0.4), { tone: "mid" }));
    out.push(S(k.slabOf({ x: x - 3.5, y: cy - 4, w: 7, d: 8, r: 1 }, HEAD_Z, BEAM_Z + 0.5 - HEAD_Z, P, 3, 0.5), { tone: "hi", crease: "lo" }));
    out.push(D([at([x, cy, BEAM_Z + 3.5])], { size: 0.45 }));
  }
  return out.join("");
}

function tray(name, arms) {
  const t = TRAYS[name], g = (cls, body) => `<g data-carriage="${name}" data-part="${cls}">${body}</g>`;
  const cards = Array.from({ length: N }, (_, i) => card(t, i)).join("");
  return [rail(t), g("low", carriageLow(t, arms)), trayBack(t), `<g data-tray="${name}">${cards}</g>`, trayFront(t), g("high", carriageHigh(t, arms))].join("");
}

const ARMS = { before: [cardX(0)], after: Array.from({ length: LANES }, (_, i) => cardX(i * PER_LANE)) };
const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "Two trays of the same 24 test records, one of them a failure. In the back tray one reader head checks the records one by one and needs 10 minutes to reach the failure. In the front tray a comb of four heads reads four lanes at once and finds it in under a minute. The failing record lifts when it is found.",
  body: [
    plate(PLATE, { label: { x: -92, y: 40, w: 40, d: 10, r: 1 }, strip: { x: -40, y: 44, w: 130, d: 7, r: 1 } }),
    tray("before", ARMS.before),
    tray("after", ARMS.after),
  ],
});

const live = `${LOOP}
const P = ${JSON.stringify(P)}, PITCH = ${PITCH}, FAIL = ${FAIL}, PER_LANE = ${PER_LANE}, LIFT = ${LIFT};
const BEFORE = ${BEFORE}, AFTER = ${AFTER}, SPEED = ${SPEED}, BEFORE_PER = ${BEFORE_PER}, AFTER_PER = ${AFTER_PER};
const parts = (name) => [...svg.querySelectorAll('[data-carriage="' + name + '"]')];
const fail = (name) => svg.querySelector('[data-tray="' + name + '"] [data-fail]');
const fmt = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
// card the head sits over at time s, and whether it has reached the failure yet
const before = (s) => Math.min(FAIL, Math.floor(s / BEFORE_PER)), after = (s) => Math.min(FAIL % PER_LANE, Math.floor(s / AFTER_PER));
const pos = { before: 0, after: 0 }, lift = { before: 0, after: 0 };
let t = still.matches ? BEFORE : 0, hold = 0;
const run = loop((dt) => {
  if (t < BEFORE) t = Math.min(BEFORE, t + dt * SPEED); else if ((hold += dt) > 4) { t = 0; hold = 0; }
  const want = { before: before(t) * PITCH, after: after(t) * PITCH };
  const found = { before: t >= BEFORE, after: t >= AFTER };
  for (const n of ["before", "after"]) {
    pos[n] = still.matches ? want[n] : pos[n] + (want[n] - pos[n]) * (1 - Math.exp(-dt / 0.08));
    lift[n] = still.matches ? (found[n] ? LIFT : 0) : lift[n] + ((found[n] ? LIFT : 0) - lift[n]) * (1 - Math.exp(-dt / 0.12));
    parts(n).forEach((g) => g.setAttribute("transform", translateAlong(P, [pos[n], 0, 0])));
    fail(n).setAttribute("transform", translateAlong(P, [0, 0, lift[n]]));
  }
  say("before " + (found.before ? "found " : "") + fmt(Math.min(t, BEFORE)) + " · after " + (found.after ? "found < 1:00" : fmt(t)) + " · ×" + SPEED);
});
stage.addEventListener("click", () => { t = 0; hold = 0; run(); });
stage.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); t = 0; hold = 0; run(); } });
`;

writePage(OUT, {
  fig: "Fig 02", title: "Ten minutes to one", hint: "Click to run again", readout: "before 0:00 · after 0:00 · ×30",
  stageLabel: "Two trays race to find the failing record; press Enter to run again", role: "button",
  stage: svg, live,
});
