// Fig 03 · Name that signal. A signal generator (modulation selector + noise knob) is cabled to an analyzer
// whose screen shows the I/Q constellation. Turn the noise up and the points smear: that is why classifying
// a raw waveform is hard. Noise model and constellations match the live exhibit (σ = √(0.5 / 10^(dB/10))).
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { k, draw, writePage, LOOP } from "../shell.mjs";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../../public/figures", "constellation.html");
const WIDTH = 600, HEIGHT = 380;

const PLATE = { x: -110, y: -72, w: 216, d: 140, r: 8 };
const AN = { x: -34, y: -58, w: 118, d: 62, r: 2 }, AN_Z = 4, AN_TOP = 62;   // analyzer case
const FRONT = AN.y + AN.d;                                                     // front face plane (y)
const SCR = { x: -24, z: AN_TOP - 8, w: 66, h: 40 };                           // screen window on the front face
const GEN = { x: -100, y: 12, w: 62, d: 40, r: 3 }, GEN_H = 20;
const MOD_KNOB = [-86, 34], NOISE_KNOB = [-58, 32], NOISE_R = 9;
const BNC = [70, AN_Z + 18];
const DB_MAX = 20;

const P = k.fitProjection([...k.boxCorners(PLATE, -17, 0), [AN.x, AN.y, AN_TOP + 2], [AN.x + AN.w, AN.y, AN_TOP + 2]], WIDTH, HEIGHT, { pad: 24, azimuth: 40 });
const { at, S, L, D, W, byDepth, halo, plate } = draw(P);
const face = (x, z) => k.sideMatrix([x, FRONT], z, P, "left"); // local (u, v) → world (x + u, FRONT, z − v)

function analyzer() {
  const out = [halo(AN, 0, 6)];
  for (const [x, y] of byDepth(k.corners(AN, 8))) out.push(S(k.slabOf({ x: x - 5, y: y - 3, w: 10, d: 6, r: 1.5 }, 0, AN_Z, P, 3), { tone: "lo" }));
  out.push(S(k.slabOf(AN, AN_Z, AN_TOP - AN_Z, P, 4, 1), { tone: "mid", inner: L(k.sideSeam(AN, AN_Z + 6, P, 4), { tone: "faint" }) }));
  // top: vent slots and two handle bars
  for (let i = 0; i < 7; i++) out.push(L(k.planOutline({ x: AN.x + 30 + i * 9, y: AN.y + 10, w: 4, d: 30, r: 1.5 }, AN_TOP, P, 3), { tone: "lo" }));
  for (const x of [AN.x + 10, AN.x + AN.w - 12]) {
    out.push(S(k.slabOf({ x: x - 2, y: AN.y + 8, w: 4, d: 4, r: 1 }, AN_TOP, 4, P, 2), { tone: "mid" }));
    out.push(S(k.slabOf({ x: x - 2, y: AN.y + AN.d - 12, w: 4, d: 4, r: 1 }, AN_TOP, 4, P, 2), { tone: "mid" }));
    out.push(S(k.slabOf({ x: x - 2, y: AN.y + 8, w: 4, d: AN.d - 16, r: 1.5 }, AN_TOP + 4, 2.5, P, 3), { tone: "mid" }));
  }
  return out.join("");
}

// everything drawn in the front-face plane: bezel, screen, soft keys, BNC input
function frontPanel() {
  const out = [];
  const g = (x, z, body) => `<g transform="${face(x, z)}">${body}</g>`;
  const line = (d, tone = "lo", extra = "") => `<path class="iso-line" data-tone="${tone}" d="${d}"${extra}/>`;
  // screen recess: bezel outline, dark glass, graticule
  const s = SCR;
  out.push(g(s.x, s.z, [
    `<rect x="-3" y="-3" width="${s.w + 6}" height="${s.h + 6}" rx="2" fill="var(--anatomy-shade-1)" stroke="var(--anatomy-mid)" stroke-width=".6" vector-effect="non-scaling-stroke"/>`,
    `<rect x="0" y="0" width="${s.w}" height="${s.h}" rx="1" fill="#070707" stroke="var(--anatomy-lo)" stroke-width=".6" vector-effect="non-scaling-stroke"/>`,
    `<clipPath id="scr"><rect x="0" y="0" width="${s.w}" height="${s.h}" rx="1"/></clipPath>`,
    `<g clip-path="url(#scr)">`,
    line(Array.from({ length: 9 }, (_, i) => `M${(i + 1) * s.w / 10} 0V${s.h}`).join("") + Array.from({ length: 5 }, (_, i) => `M0 ${(i + 1) * s.h / 6}H${s.w}`).join(""), "faint"),
    line(`M0 ${s.h / 2}H${s.w}M${s.w / 2} 0V${s.h}`, "lo"),
    `<g data-part="dots"></g>`,
    `</g>`,
  ].join("")));
  // soft keys beside the screen, and the RF input
  const keys = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) keys.push(`<rect x="${c * 9}" y="${r * 8}" width="7" height="5" rx="1" fill="var(--anatomy-shade-2)" stroke="var(--anatomy-lo)" stroke-width=".6" vector-effect="non-scaling-stroke"/>`);
  out.push(g(s.x + s.w + 8, s.z, keys.join("")));
  out.push(g(BNC[0], BNC[1], `<circle r="5" fill="var(--anatomy-shade-2)" stroke="var(--anatomy-mid)" stroke-width=".6" vector-effect="non-scaling-stroke"/><circle r="2.6" fill="var(--anatomy-shade-0)" stroke="var(--anatomy-hi)" stroke-width=".6" vector-effect="non-scaling-stroke"/><circle r=".8" fill="var(--anatomy-hi)"/>`));
  out.push(g(AN.x + 6, AN_Z + 8, `<circle r="2.4" fill="var(--anatomy-shade-2)" stroke="var(--anatomy-lo)" stroke-width=".6" vector-effect="non-scaling-stroke"/>`)); // power button
  return out.join("");
}

function generator() {
  const out = [halo(GEN, 0, 5)];
  out.push(S(k.slabOf(GEN, 0, GEN_H, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(GEN, 4, P, 4), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(GEN, 3), GEN_H, P, 4), { tone: "faint" }));
  out.push(D(k.corners(GEN, 3.5).map(([x, y]) => at([x, y, GEN_H])), { size: 0.45 }));
  // small display: reads the noise level in dB
  const lcd = { x: GEN.x + 8, y: GEN.y + 6, w: 22, d: 9, r: 1 };
  out.push(S(k.slabOf(lcd, GEN_H, 0.4, P, 2), { tone: "lo", crease: "none" }));
  out.push(`<g data-part="lcd">${k.faceTextSvg(k.topMatrix([lcd.x + lcd.w - 2, lcd.y + 6.4], GEN_H + 0.4, P, "x"), "20 dB", { size: 4.4, tone: "hi", anchor: "end" })}</g>`);
  // modulation selector: three detents
  const [mx, my] = MOD_KNOB;
  out.push(S(k.cylinder(mx, my, 6.5, GEN_H, 4, P, 32), { tone: "mid" }));
  out.push(L(k.knurl(mx, my, 6.5, GEN_H, GEN_H + 4, 36, P), { tone: "lo" }));
  const det = k.radialTicks(mx, my, 8, 9, 3, GEN_H, [1.4, 2.2], P, -Math.PI * 0.75, Math.PI * 0.5);
  out.push(L(det.major, { tone: "mid" }));
  out.push(L(k.ring(mx, my, 8, GEN_H, P, 40), { tone: "faint" }), L(k.ring(mx, my, 2, GEN_H + 4, P, 16), { tone: "mid" }));
  out.push(`<path data-part="mod" class="iso-line" data-tone="hi" data-free="end" d="" style="stroke-width:1"/>`);
  // noise knob with a 0–20 dB scale
  const [nx, ny] = NOISE_KNOB;
  out.push(L(k.ring(nx, ny, NOISE_R + 4.6, GEN_H, P, 48), { tone: "faint" }));
  const sc = k.radialTicks(nx, ny, NOISE_R + 4.6, 20, 5, GEN_H, [1.4, 2.6], P, -Math.PI * 0.75, Math.PI * 1.5);
  out.push(L(sc.minor, { tone: "lo" }), L(sc.major, { tone: "mid" }));
  out.push(S(k.cylinder(nx, ny, NOISE_R, GEN_H, 5, P, 40, 0.5), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(nx, ny, NOISE_R, GEN_H + 1.5, GEN_H + 5, 48, P), { tone: "lo" }));
  out.push(L(k.ring(nx, ny, 2, GEN_H + 5, P, 16), { tone: "mid" }));
  out.push(`<path data-part="noise" class="iso-line" data-tone="lit" data-free="end" d="" style="stroke-width:1.3"/>`);
  // RF out on the right face
  out.push(S(k.slabOf({ x: GEN.x + GEN.w, y: 26, w: 3, d: 6, r: 1 }, 6, 6, P, 2), { tone: "lo" }));
  return out.join("");
}

// knob pointers are rebuilt live; angle runs clockwise from the 7:30 position
const pointer = (cx, cy, r, z, a) => k.lineOnTop([cx + Math.cos(a) * 2, cy + Math.sin(a) * 2], [cx + Math.cos(a) * r, cy + Math.sin(a) * r], z, P);

const cable = [[GEN.x + GEN.w + 3, 29, 9], [GEN.x + GEN.w + 10, 29, 9], [GEN.x + GEN.w + 10, 29, 0.6], [GEN.x + GEN.w + 10, FRONT + 6, 0.6], [BNC[0], FRONT + 6, 0.6], [BNC[0], FRONT + 6, BNC[1]], [BNC[0], FRONT, BNC[1]]];

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "A signal generator with a modulation selector and a noise knob is cabled to an analyzer. The analyzer screen shows the signal's constellation: a few clean points for BPSK, QPSK or 16-QAM. Turn the noise up and the points smear into clouds that overlap.",
  body: [
    plate(PLATE, { label: { x: -100, y: 56 - 6, w: 36, d: 9, r: 1 }, strip: { x: -50, y: 54, w: 140, d: 7, r: 1 } }),
    analyzer(), frontPanel(),
    W(cable, { tone: "mid" }),
    generator(),
  ],
});

const live = `${LOOP}
const P = ${JSON.stringify(P)}, SCR = ${JSON.stringify(SCR)}, MOD_KNOB = ${JSON.stringify(MOD_KNOB)}, NOISE_KNOB = ${JSON.stringify(NOISE_KNOB)};
const NOISE_R = ${NOISE_R}, TOP = ${GEN_H + 5}, MOD_TOP = ${GEN_H + 4}, DB_MAX = ${DB_MAX};
const pointer = ${pointer.toString().replace(/k\./g, "")};
const SETS = { BPSK: [[-1, 0], [1, 0]], QPSK: [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([i, q]) => [i / Math.SQRT2, q / Math.SQRT2]), "16-QAM": [] };
for (const i of [-3, -1, 1, 3]) for (const q of [-3, -1, 1, 3]) SETS["16-QAM"].push([i / Math.sqrt(10), q / Math.sqrt(10)]);
const MODS = Object.keys(SETS), N = 240;
const gauss = () => Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random());
const g = Array.from({ length: N }, () => [gauss(), gauss()]);
const dotsEl = svg.querySelector('[data-part="dots"]'), noiseEl = svg.querySelector('[data-part="noise"]'), modEl = svg.querySelector('[data-part="mod"]');
const lcd = svg.querySelector('[data-part="lcd"] text');
const NS = "http://www.w3.org/2000/svg";
const dots = g.map(() => { const c = document.createElementNS(NS, "circle"); c.setAttribute("r", ".55"); c.setAttribute("fill", "var(--anatomy-lit)"); c.setAttribute("opacity", ".8"); dotsEl.appendChild(c); return c; });
const marks = Array.from({ length: 16 }, () => { const r = document.createElementNS(NS, "rect"); r.setAttribute("width", "1.6"); r.setAttribute("height", "1.6"); r.setAttribute("fill", "var(--anatomy-hi)"); dotsEl.appendChild(r); return r; });
let mod = 1, db = 20, target = 20, touring = !still.matches, tour = 0, idle = 0, modShown = 1;
const knobAngle = (v) => -Math.PI * 0.75 + (1 - v / DB_MAX) * Math.PI * 1.5; // more noise = further round
const run = loop((dt) => {
  if (touring) { tour += dt; target = 11 + 9 * Math.cos(tour * 0.7); if (tour > 9) { tour = 0; mod = (mod + 1) % MODS.length; } }
  db = still.matches ? target : db + (target - db) * (1 - Math.exp(-dt / 0.15));
  modShown += (mod - modShown) * (1 - Math.exp(-dt / 0.1));
  for (let k = 0; k < N; k++) if (Math.random() < 0.08) g[k] = [gauss(), gauss()]; // fresh samples keep the cloud alive
  const set = SETS[MODS[mod]], sig = Math.sqrt(0.5 / Math.pow(10, db / 10)), cx = SCR.w / 2, cy = SCR.h / 2, sc = SCR.h * 0.3;
  dots.forEach((c, k) => { const [i, q] = set[k % set.length]; c.setAttribute("cx", (cx + (i + g[k][0] * sig) * sc).toFixed(2)); c.setAttribute("cy", (cy - (q + g[k][1] * sig) * sc).toFixed(2)); });
  marks.forEach((r, k) => { const p = set[k]; r.style.display = p ? "" : "none"; if (p) { r.setAttribute("x", (cx + p[0] * sc - 0.8).toFixed(2)); r.setAttribute("y", (cy - p[1] * sc - 0.8).toFixed(2)); } });
  noiseEl.setAttribute("d", pointer(NOISE_KNOB[0], NOISE_KNOB[1], NOISE_R - 1.5, TOP, knobAngle(db)));
  modEl.setAttribute("d", pointer(MOD_KNOB[0], MOD_KNOB[1], 5.5, MOD_TOP, -Math.PI * 0.75 + modShown * Math.PI * 0.25 + Math.PI * 0.25));
  const text = Math.round(db) + " dB";
  if (lcd.textContent !== text) lcd.textContent = text;
  say(MODS[mod] + " · " + text + " signal-to-noise");
});
const steer = () => { touring = false; clearTimeout(idle); idle = setTimeout(() => { touring = !still.matches; tour = 0; }, 5000); run(); };
stage.addEventListener("pointermove", (e) => { const b = svg.getBoundingClientRect(); target = Math.round(DB_MAX * (1 - Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)))); steer(); });
stage.addEventListener("click", () => { mod = (mod + 1) % MODS.length; steer(); });
stage.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowDown") target = Math.max(0, target - 2);
  else if (e.key === "ArrowRight" || e.key === "ArrowUp") target = Math.min(DB_MAX, target + 2);
  else if (e.key === " " || e.key === "Enter") mod = (mod + 1) % MODS.length;
  else return;
  e.preventDefault(); steer();
});
`;

writePage(OUT, {
  fig: "Fig 03", title: "Name that signal", hint: "Move to add noise · click to switch", readout: "QPSK · 20 dB signal-to-noise",
  stageLabel: "Constellation on an analyzer: arrow keys change the noise, Enter switches modulation",
  stage: svg, live,
});
