// Shared bits for the project figures: the anatomy kit, small drawing helpers bound to a projection,
// a standard base plate, PCB-on-standoffs, and the iframe page shell (the bento tile is the frame).
import { writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const SKILL = join(homedir(), ".claude/skills/anatomy");
export const k = await import(join(SKILL, "kit/iso-kit.mjs"));
const { kitScript } = await import(join(SKILL, "scripts/inline-kit.mjs"));

export function draw(P) {
  const at = (p) => k.iso(p, P);
  const S = (paths, style) => k.solidSvg(paths, style);
  const L = (d, style) => k.lineSvg(d, style);
  const D = (pts, style) => k.dotsSvg(pts, style);
  const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], a[2] ?? 0], P) - k.depthOf([b[0], b[1], b[2] ?? 0], P));
  const W = (pts, style) => k.wireSvg(at(pts[0]), at(pts[pts.length - 1]), { via: pts.slice(1, -1).map(at), ...style });
  const halo = (plan, z = 0, blur = 5) => `<path class="iso-halo" d="${k.haloOf(k.insetPlan(plan, 3), z, 0.1, P)}" style="filter:blur(${blur}px)"/>`;

  // base plate on four feet, groove, corner screws, optional label plate and front ruler
  function plate(PLATE, { label, strip } = {}) {
    const H = 12, F = 5;
    const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -H - F, H, P)}"/>`];
    for (const [x, y] of byDepth(k.corners(PLATE, 22))) {
      out.push(S(k.cylinder(x, y, 7, -H - F, 1.6, P, 28), { tone: "lo" }));
      out.push(S(k.cylinder(x, y, 5.4, -H - F + 1.6, F - 1.6, P, 28), { tone: "mid" }));
    }
    out.push(S(k.slabOf(PLATE, -H, H, P, 8, 1.6), { tone: "mid" }));
    out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
    const screws = k.corners(PLATE, 10);
    out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
    out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
    if (label) {
      out.push(S(k.slabOf(label, 0, 0.8, P, 4), { tone: "lo", crease: "none" }));
      out.push(L(k.planOutline(k.insetPlan(label, 1.6), 0.8, P), { tone: "faint" }));
      [0.3, 0.55, 0.8].forEach((f, i) => out.push(L(k.lineOnTop([label.x + 4, label.y + label.d * f], [label.x + 4 + (label.w - 12) * [0.6, 0.4, 0.75][i], label.y + label.d * f], 0.8, P), { tone: "lo", free: true })));
      out.push(D([at([label.x + 2, label.y + label.d / 2, 0.8]), at([label.x + label.w - 2, label.y + label.d / 2, 0.8])], { size: 0.4 }));
    }
    if (strip) {
      out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
      const t = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
      out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
      out.push(D([at([strip.x + 2, strip.y + strip.d / 2, 0.6]), at([strip.x + strip.w - 2, strip.y + strip.d / 2, 0.6])], { size: 0.45 }));
    }
    return out.join("");
  }

  // PCB on four standoffs; returns its top z
  const POST_H = 6, PCB = 1.6;
  function board(plan) {
    const out = [halo(plan)];
    for (const [x, y] of byDepth(k.corners(plan, 3.5))) out.push(S(k.cylinder(x, y, 2, 0, POST_H, P, 16), { tone: "mid", crease: "none" }));
    out.push(S(k.slabOf(plan, POST_H, PCB, P, 4, 0.3), { tone: "mid" }));
    out.push(L(k.corners(plan, 3.5).map(([x, y]) => k.ring(x, y, 1.6, POST_H + PCB, P, 14)).join(""), { tone: "lo" }));
    out.push(D(k.corners(plan, 3.5).map(([x, y]) => at([x, y, POST_H + PCB])), { size: 0.45 }));
    return out.join("");
  }
  board.top = POST_H + PCB;

  return { at, S, L, D, W, byDepth, halo, plate, board };
}

// Tile look baked in (was set from the host page at runtime): transparent so the figure sits on the card, accent lit, no duplicate title.
export const PAGE_CSS = `*{box-sizing:border-box}html{color-scheme:dark}html,body{margin:0;background:transparent;overflow:hidden}.iso-figure{margin:0}.iso-plate{box-shadow:none;padding:40px 12px}[data-corner=fig],[data-corner=title]{display:none}.iso-plate .iso-svg{max-height:calc(100vh - 118px)}`; // ponytail: 118 = plate padding 48+70; keeps the drawing inside short/wide frames instead of scrolling +
  `.iso{--anatomy-card:transparent;--anatomy-paper:transparent;--anatomy-lit:#e0604f;--anatomy-hi:#e4e4e4;--anatomy-mid:#808080;--anatomy-lo:#4c4c4c;--anatomy-faint:#323232;--anatomy-top:#222;--anatomy-lit-top:#3a3a3a;--anatomy-lit-shade:#262626}`;

// The host parks figures on cards that are stacked out of sight (they still intersect the viewport), so only one loop runs.
export const GATE = `let parked = false; const gate = []; addEventListener("message", (e) => { if (e.origin !== location.origin || typeof e.data?.parked !== "boolean") return; parked = e.data.parked; gate.forEach((f) => f()); });`;

// Page shell for an iframe inside a bento tile. Tones a little brighter than the kit's dark default so it reads at tile size.
export function writePage(out, { fig, title, hint, readout, label, stage, live, role = "group", stageLabel }) {
  const body = k.plateHtml({
    fig, title, hint, readout,
    body: `<div class="iso-stage" tabindex="0" role="${role}" aria-label="${stageLabel}" style="cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none">${stage}</div>`,
  });
  const css = PAGE_CSS;
  const script = (kitScript() + "\n" + live).replace(/<\/(script)/gi, "<\\/$1");
  writeFileSync(out, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${fig} · ${title}</title><style>${k.ISO_CSS}${css}</style></head><body class="iso" data-theme="dark">${body}<script type="module">${script}</script></body></html>`);
  console.log("wrote", out);
}

// Common live-loop scaffold: runs tick(dt) while visible, idles off-screen. Inlined into each page's script.
export const LOOP = `
const stage = document.querySelector(".iso-stage"), svg = stage.querySelector("svg"), readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const say = (text) => { if (readout.textContent !== text) readout.textContent = text; stage.setAttribute("aria-description", text); };
let frame = 0, last = 0, onScreen = false, visible = false;
${GATE}
const loop = (tick) => {
  const run = () => { visible = onScreen && !parked; if (!frame && visible) { last = 0; frame = requestAnimationFrame(step); } };
  const step = (now) => { const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60; last = now; tick(dt); frame = visible ? requestAnimationFrame(step) : 0; };
  gate.push(run);
  new IntersectionObserver((e) => { onScreen = e[e.length - 1].isIntersecting; run(); }).observe(stage);
  return run;
};
`;
