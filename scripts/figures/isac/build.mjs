// Fig 04 · Sense and talk at once. An intersection with four radio masts. Every mast points a sensing beam
// at the moving car (the target) while two handsets each stay linked to their nearest mast, on the same signal.
// Layout follows the live exhibit: 4 nodes at the corners, 2 users, one target you move.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { k, draw, writePage, LOOP } from "../shell.mjs";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../../public/figures", "isac.html");
const WIDTH = 600, HEIGHT = 380;

const PLATE = { x: -112, y: -84, w: 224, d: 168, r: 8 };
const ROAD_X = { x: -106, y: -16, w: 212, d: 30, r: 1 }, ROAD_Y = { x: -15, y: -78, w: 30, d: 156, r: 1 };
const NODES = [[-64, 44], [64, 44], [-64, -46], [64, -46]];   // exhibit: (.18,.78) (.82,.78) (.18,.22) (.82,.22)
const USERS = [[26, 60], [-86, -30]];                          // beside the roads, near (.5,.86) and (.08,.5)
const MAST_H = 40, HEAD = 8;
const CAR = { w: 28, d: 13 }, LANE_Y = -8, REACH = [-80, 80];
const nearest = (u) => NODES.reduce((b, n, i) => (Math.hypot(n[0] - u[0], n[1] - u[1]) < Math.hypot(NODES[b][0] - u[0], NODES[b][1] - u[1]) ? i : b), 0);
const SERVES = USERS.map(nearest);

const P = k.fitProjection([...k.boxCorners(PLATE, -17, 0), ...NODES.map(([x, y]) => [x, y, MAST_H + HEAD + 2])], WIDTH, HEIGHT, { pad: 22, azimuth: 62, elevation: 36 });
const { at, S, L, D, W, byDepth, plate } = draw(P);

function roads() {
  const out = [];
  out.push(S(k.slabOf(ROAD_X, 0, 0.6, P, 2), { tone: "lo", crease: "none" }));
  out.push(S(k.slabOf(ROAD_Y, 0, 0.6, P, 2), { tone: "lo", crease: "none" }));
  // centre lines run edge to edge of each arm; crossings are closed stripes
  const z = 0.6, cx = ROAD_X.y + ROAD_X.d / 2, cy = ROAD_Y.x + ROAD_Y.w / 2;
  out.push(L(k.lineOnTop([ROAD_X.x, cx], [ROAD_Y.x, cx], z, P) + k.lineOnTop([ROAD_Y.x + ROAD_Y.w, cx], [ROAD_X.x + ROAD_X.w, cx], z, P), { tone: "mid", dashed: true }));
  out.push(L(k.lineOnTop([cy, ROAD_Y.y], [cy, ROAD_X.y], z, P) + k.lineOnTop([cy, ROAD_X.y + ROAD_X.d], [cy, ROAD_Y.y + ROAD_Y.d], z, P), { tone: "mid", dashed: true }));
  const stripes = [];
  for (let i = 0; i < 5; i++) {
    const o = ROAD_Y.x + 2 + i * 5.6;
    stripes.push(k.planOutline({ x: o, y: ROAD_X.y - 10, w: 3, d: 8, r: 0.4 }, z, P, 1), k.planOutline({ x: o, y: ROAD_X.y + ROAD_X.d + 2, w: 3, d: 8, r: 0.4 }, z, P, 1));
    const p = ROAD_X.y + 2 + i * 5.6;
    stripes.push(k.planOutline({ x: ROAD_Y.x - 10, y: p, w: 8, d: 3, r: 0.4 }, z, P, 1), k.planOutline({ x: ROAD_Y.x + ROAD_Y.w + 2, y: p, w: 8, d: 3, r: 0.4 }, z, P, 1));
  }
  out.push(L(stripes.join(""), { tone: "mid" }));
  return out.join("");
}

function mast([x, y]) {
  const out = [];
  const pad = { x: x - 7, y: y - 7, w: 14, d: 14, r: 1.5 };
  out.push(`<path class="iso-halo" d="${k.haloOf(pad, 0, 0.1, P)}" style="filter:blur(4px)"/>`);
  out.push(S(k.slabOf(pad, 0, 2, P, 3, 0.4), { tone: "mid" }));
  out.push(D(k.corners(pad, 2.2).map(([a, b]) => at([a, b, 2])), { size: 0.45 }));
  const cab = { x: x + 3, y: y - 5, w: 6, d: 10, r: 0.8 };                           // equipment cabinet
  out.push(S(k.slabOf(cab, 2, 14, P, 2, 0.4), { tone: "mid", inner: L(k.sideSeam(cab, 13, P, 2), { tone: "faint" }) }));
  out.push(S(k.cylinder(x - 1, y, 2, 2, MAST_H - 2, P, 20), { tone: "mid", crease: "none" }));
  out.push(L([18, 34].map((z) => k.sideArc(x - 1, y, 2, z, P, 12)).join(""), { tone: "faint" }));
  // antenna panel on a short arm, facing the intersection
  const arm = { x: x - 4, y: y - 1.5, w: 6, d: 3, r: 0.6 };
  out.push(S(k.slabOf(arm, MAST_H - 4, 2.5, P, 2), { tone: "mid" }));
  const head = { x: x - 5, y: y - 5, w: 8, d: 10, r: 1 };
  out.push(S(k.slabOf(head, MAST_H, HEAD, P, 3, 0.5), { tone: "hi", crease: "lo" }));
  out.push(L(k.planOutline(k.insetPlan(head, 1.6), MAST_H + HEAD, P, 3), { tone: "faint" }));
  out.push(k.dotsSvg([at([x - 1, y, MAST_H + HEAD])], { size: 0.6, tone: "mid", pulse: true }));
  return out.join("");
}

function handset([x, y]) {
  const out = [];
  const post = { x: x - 3, y: y - 3, w: 6, d: 6, r: 1 };
  out.push(`<path class="iso-halo" d="${k.haloOf(post, 0, 0.1, P)}" style="filter:blur(3px)"/>`);
  out.push(S(k.cylinder(x, y, 4, 0, 1.4, P, 20), { tone: "mid" }));
  out.push(S(k.cylinder(x, y, 1, 1.4, 9, P, 12), { tone: "mid", crease: "none" }));
  const phone = { x: x - 2.2, y: y - 4, w: 4.4, d: 8, r: 1 };
  out.push(S(k.slabOf(phone, 10.4, 1.2, P, 3), { tone: "hi", crease: "lo" }));
  out.push(L(k.planOutline(k.insetPlan(phone, 0.7), 11.6, P, 3), { tone: "lo" }));
  return out.join("");
}

function car() {
  const out = [];
  const body = { x: -CAR.w / 2, y: LANE_Y - CAR.d / 2, w: CAR.w, d: CAR.d, r: 2.5 };
  out.push(`<path class="iso-halo" d="${k.haloOf(body, 0, 0.1, P)}" style="filter:blur(4px)"/>`);
  for (const [x, y] of byDepth([[-8.5, body.y - 0.6], [8.5, body.y - 0.6], [-8.5, body.y + body.d - 1.6], [8.5, body.y + body.d - 1.6]]))
    out.push(S(k.slabOf({ x: x - 2.4, y, w: 4.8, d: 2.2, r: 1 }, 0.6, 4.4, P, 3), { tone: "lo" }));
  out.push(S(k.slabOf(body, 2.4, 5, P, 4, 0.8), { tone: "hi", lit: true, inner: L(k.sideSeam(body, 4.4, P, 4), { tone: "faint" }) }));
  const cabin = { x: -7, y: body.y + 1.2, w: 14, d: body.d - 2.4, r: 2 };
  out.push(S(k.slabOf(cabin, 7.4, 4.2, P, 3, 0.6), { tone: "hi", lit: true }));
  out.push(L(k.planOutline(k.insetPlan(cabin, 1.4), 11.6, P, 3), { tone: "faint" }));
  return out.join("");
}

// beams and links are rebuilt live as dotted wires from antenna to target / handset
const headAt = ([x, y]) => [x - 1, y, MAST_H + HEAD / 2];
const items = [
  ...NODES.map((n, i) => ({ y: n[1], svg: mast(n) })),
  ...USERS.map((u) => ({ y: u[1], svg: handset(u) })),
  { y: LANE_Y, svg: `<g data-part="car">${car()}</g>` },
].sort((a, b) => a.y - b.y);

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "A road intersection with four radio masts at the corners. Each mast points a sensing beam at a car moving along the road, and two handsets beside the road each stay linked to their nearest mast, all on the same signal.",
  body: [
    plate(PLATE),
    roads(),
    ...items.map((i) => i.svg),
    ...USERS.map((u, i) => W([headAt(NODES[SERVES[i]]), [u[0], u[1], 11.6]], { tone: "mid", dashed: true })),
    `<g data-part="beams"></g>`,
  ],
});

const live = `${LOOP}
const P = ${JSON.stringify(P)}, NODES = ${JSON.stringify(NODES)}, LANE_Y = ${LANE_Y}, REACH = ${JSON.stringify(REACH)}, MAST_H = ${MAST_H}, HEAD = ${HEAD}, SERVES = ${JSON.stringify(SERVES)};
const carEl = svg.querySelector('[data-part="car"]'), beams = svg.querySelector('[data-part="beams"]');
const heads = NODES.map(([x, y]) => [x - 1, y, MAST_H + HEAD / 2]);
const wire = (a, b) => '<g class="iso-wire" data-tone="lit"><path class="iso-line" data-tone="lit" data-dotted d="M' + iso(a, P).join(" ") + "L" + iso(b, P).join(" ") + '"/><circle class="iso-wire-end" cx="' + iso(b, P)[0].toFixed(1) + '" cy="' + iso(b, P)[1].toFixed(1) + '" r="1.2"/></g>';
let x = 0, target = 0, touring = !still.matches, tour = 0, idle = 0;
const run = loop((dt) => {
  if (touring) { tour += dt; target = REACH[1] * Math.sin(tour * 0.45); }
  x = still.matches ? target : x + (target - x) * (1 - Math.exp(-dt / 0.25));
  carEl.setAttribute("transform", translateAlong(P, [x, 0, 0]));
  const T = [x, LANE_Y, 8];
  beams.innerHTML = heads.map((h) => wire(h, T)).join("");
  const near = NODES.reduce((b, n, i) => (Math.hypot(n[0] - x, n[1] - LANE_Y) < Math.hypot(NODES[b][0] - x, NODES[b][1] - LANE_Y) ? i : b), 0);
  say("4 nodes sensing · closest node " + (near + 1) + " · users served by nodes " + SERVES.map((s) => s + 1).join(" and "));
});
const steer = (v) => { touring = false; target = Math.max(REACH[0], Math.min(REACH[1], v)); clearTimeout(idle); idle = setTimeout(() => { touring = !still.matches; tour = Math.asin(Math.max(-1, Math.min(1, x / REACH[1]))) / 0.45; }, 5000); run(); };
stage.addEventListener("pointermove", (e) => { const b = svg.getBoundingClientRect(); steer(REACH[0] + (REACH[1] - REACH[0]) * Math.min(1, Math.max(0, ((e.clientX - b.left) / b.width - 0.15) / 0.7))); });
stage.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowDown") steer(target - 10);
  else if (e.key === "ArrowRight" || e.key === "ArrowUp") steer(target + 10);
  else return;
  e.preventDefault();
});
`;

writePage(OUT, {
  fig: "Fig 04", title: "Sense and talk at once", hint: "Move to drive the car", readout: "4 nodes sensing · 2 users served",
  stageLabel: "Four masts track a car while serving two handsets; arrow keys move the car", role: "slider",
  stage: svg, live,
});
