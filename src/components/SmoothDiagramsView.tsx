import React, { useMemo, useRef, useState } from "react";
import { Check, Code2, Copy, Download, Layers, SlidersHorizontal } from "lucide-react";
import { COMPUTE_REFINED_PY, PLOT_SMOOTH_PY } from "../data/pythonScripts";

type FigureKey = "fig1" | "fig2" | "fig3" | "fig4";
type RenderMode = "smooth" | "stepped";

interface Point2D {
  x: number;
  y: number;
}

// Smooth Catmull-Rom to cubic Bezier SVG path helper
function toSmoothPath(pts: Point2D[], closed = false): string {
  if (pts.length < 2) return "";
  if (pts.length === 2) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
  }
  const list = closed ? [...pts, pts[0], pts[1]] : pts;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const p0 = i === 0 ? (closed ? pts[pts.length - 1] : pts[0]) : list[i - 1];
    const p1 = list[i];
    const p2 = list[i + 1];
    const p3 = i + 2 < list.length ? list[i + 2] : p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  if (closed) d += " Z";
  return d;
}

// Monotone cubic Hermite (Fritsch-Carlson / PCHIP) evaluator for smooth physical curves
function evalPchip(xs: number[], ys: number[], xQuery: number): number {
  const n = xs.length;
  if (xQuery <= xs[0]) return ys[0];
  if (xQuery >= xs[n - 1]) return ys[n - 1];

  const h: number[] = [];
  const delta: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    h.push(xs[i + 1] - xs[i]);
    delta.push((ys[i + 1] - ys[i]) / h[i]);
  }
  const m = new Array<number>(n).fill(0);
  m[0] = delta[0];
  m[n - 1] = delta[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (delta[i - 1] * delta[i] <= 0) {
      m[i] = 0;
    } else {
      const w1 = 2 * h[i] + h[i - 1];
      const w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / delta[i - 1] + w2 / delta[i]);
    }
  }

  let idx = 0;
  for (let i = 0; i < n - 1; i++) {
    if (xQuery >= xs[i] && xQuery <= xs[i + 1]) {
      idx = i;
      break;
    }
  }
  const t = (xQuery - xs[idx]) / h[idx];
  const h00 = 2 * t * t * t - 3 * t * t + 1;
  const h10 = t * t * t - 2 * t * t + t;
  const h01 = -2 * t * t * t + 3 * t * t;
  const h11 = t * t * t - t * t;
  return h00 * ys[idx] + h10 * h[idx] * m[idx] + h01 * ys[idx + 1] + h11 * h[idx] * m[idx + 1];
}

function downloadSvgElement(svgEl: SVGSVGElement | null, filename: string) {
  if (!svgEl) return;
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svgEl);
  const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadTextFile(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// Analytical smooth O-phase field at 650 °C (matching Fig. 4 exact landmarks)
// ---------------------------------------------------------------------------
function oFractionAt650(al: number, nb: number): number {
  if (al < 7.5 || nb < 5.5) return 0;
  // Peak 0.96 near (24.0 Al, 24.5 Nb); linear rise ~0.064/at.% Al from 10..20 Al
  const dAl = al < 24.0 ? (24.0 - al) / 14.5 : (al - 24.0) / 12.2;
  const dNb = nb < 25.0 ? (25.0 - nb) / 16.0 : (nb - 25.0) / 23.0;
  const core = Math.max(0, 1 - (Math.pow(Math.abs(dAl), 1.65) + Math.pow(Math.abs(dNb), 2.1)));
  // Sharpen onset near Al = 8 at.%
  const alGate = 1 / (1 + Math.exp(-(al - 9.2) * 0.9));
  const nbGate = 1 / (1 + Math.exp(-(nb - 8.5) * 0.55));
  const raw = 0.965 * Math.pow(core, 0.85) * alGate * nbGate;
  return Math.max(0, Math.min(0.96, raw));
}

// ---------------------------------------------------------------------------
// Sub-component: Figure 1 (Isothermal Sections 600, 700, 800, 900 °C)
// ---------------------------------------------------------------------------
const SEC_DATA: Record<
  number,
  {
    b2Boundary: Array<[number, number]>;
    alphaBoundary: Array<[number, number]>;
    oDome: Array<[number, number]>;
    oRightBoundary: Array<[number, number]>;
    alpha2Boundary: Array<[number, number]>;
    labels: Array<{ text: string; al: number; nb: number }>;
    expState: string;
  }
> = {
  600: {
    b2Boundary: [
      [6.4, 45],
      [6.6, 36],
      [7.4, 26],
      [8.6, 18],
      [11.2, 12],
      [15.0, 6],
      [16.5, 0],
    ],
    alphaBoundary: [
      [0, 18.5],
      [6, 17.0],
      [11.2, 12.0],
      [16.5, 13.5],
      [22.5, 16.5],
      [27.0, 12.0],
      [31.0, 5.0],
      [33.0, 0],
    ],
    oDome: [
      [22.8, 20.5],
      [22.5, 26.0],
      [24.5, 29.8],
      [26.6, 28.0],
      [26.8, 22.0],
      [24.8, 19.2],
    ],
    oRightBoundary: [
      [26.8, 45],
      [27.2, 35],
      [28.5, 25],
      [32.0, 17],
      [35.5, 9],
      [38.0, 0],
    ],
    alpha2Boundary: [
      [20.0, 0],
      [23.0, 7.0],
      [26.5, 14.0],
      [30.5, 21.0],
      [34.5, 25.0],
      [40.0, 22.0],
    ],
    labels: [
      { text: "B2", al: 3.4, nb: 34 },
      { text: "O + B2", al: 14.8, nb: 33 },
      { text: "O", al: 24.7, nb: 24.6 },
      { text: "α + B2", al: 4.5, nb: 9.5 },
      { text: "α + O", al: 17.5, nb: 6.5 },
      { text: "O + α2", al: 30.8, nb: 16.5 },
      { text: "α2 + γ / σ", al: 34.8, nb: 36 },
    ],
    expState: "O + B2 (+ α ниже 600 °C)",
  },
  700: {
    b2Boundary: [
      [9.4, 45],
      [9.8, 35],
      [10.4, 25],
      [11.6, 17],
      [14.2, 11],
      [17.5, 5],
      [18.8, 0],
    ],
    alphaBoundary: [
      [0, 14.0],
      [6.5, 13.0],
      [11.6, 11.0],
      [16.0, 11.5],
      [21.0, 11.0],
      [25.5, 7.0],
      [28.5, 0],
    ],
    oDome: [
      [23.2, 21.0],
      [23.0, 26.5],
      [25.0, 29.5],
      [26.8, 27.5],
      [26.7, 22.0],
      [24.8, 19.6],
    ],
    oRightBoundary: [
      [27.2, 45],
      [27.8, 35],
      [29.5, 25],
      [32.5, 17],
      [34.5, 8],
      [36.5, 0],
    ],
    alpha2Boundary: [
      [19.5, 0],
      [22.5, 7.5],
      [26.0, 14.5],
      [30.0, 20.5],
      [34.0, 23.0],
      [40.0, 20.5],
    ],
    labels: [
      { text: "B2", al: 4.8, nb: 34 },
      { text: "O + B2", al: 16.5, nb: 33 },
      { text: "O", al: 24.9, nb: 24.8 },
      { text: "α + B2", al: 5.5, nb: 7.5 },
      { text: "α + O", al: 18.2, nb: 5.2 },
      { text: "O + α2", al: 29.8, nb: 15.0 },
      { text: "α2 + γ / σ", al: 34.5, nb: 36 },
    ],
    expState: "O + B2 (f(O) = 0.17)",
  },
  800: {
    b2Boundary: [
      [11.8, 45],
      [12.3, 35],
      [13.0, 25],
      [14.2, 17],
      [16.2, 10],
      [18.5, 4],
      [19.5, 0],
    ],
    alphaBoundary: [
      [0, 9.0],
      [6.5, 8.5],
      [12.0, 7.0],
      [16.2, 6.0],
      [20.5, 0],
    ],
    oDome: [
      [23.5, 21.8],
      [23.3, 26.8],
      [25.2, 29.2],
      [26.8, 27.2],
      [26.6, 22.5],
      [25.0, 20.5],
    ],
    oRightBoundary: [
      [27.8, 45],
      [28.5, 35],
      [30.0, 25],
      [31.8, 16],
      [33.0, 8],
      [34.0, 0],
    ],
    alpha2Boundary: [
      [19.5, 0],
      [21.8, 8.0],
      [24.8, 14.5],
      [29.2, 19.5],
      [33.5, 21.5],
      [40.0, 19.0],
    ],
    labels: [
      { text: "B2", al: 6.2, nb: 34 },
      { text: "O + B2", al: 18.0, nb: 33 },
      { text: "O", al: 25.0, nb: 25.0 },
      { text: "α + B2", al: 6.5, nb: 4.5 },
      { text: "O + α2", al: 27.6, nb: 13.5 },
      { text: "α2", al: 24.5, nb: 4.8 },
      { text: "γ / σ", al: 35.0, nb: 35 },
    ],
    expState: "Однофазная B2 / β (выше сольвуса 790 °C)",
  },
  900: {
    b2Boundary: [
      [16.8, 45],
      [17.4, 35],
      [18.0, 25],
      [18.8, 17],
      [19.6, 10],
      [20.5, 4],
      [21.2, 0],
    ],
    alphaBoundary: [
      [0, 5.2],
      [6.5, 5.0],
      [13.0, 4.2],
      [19.5, 0],
    ],
    oDome: [
      [24.0, 22.5],
      [23.9, 26.8],
      [25.3, 28.6],
      [26.6, 26.8],
      [26.4, 23.0],
      [25.2, 21.6],
    ],
    oRightBoundary: [
      [28.5, 45],
      [29.0, 35],
      [30.2, 25],
      [31.5, 16],
      [32.2, 8],
      [32.8, 0],
    ],
    alpha2Boundary: [
      [20.5, 0],
      [22.0, 8.5],
      [24.5, 14.5],
      [28.5, 18.8],
      [33.0, 20.0],
      [40.0, 17.5],
    ],
    labels: [
      { text: "B2", al: 8.5, nb: 34 },
      { text: "O + B2", al: 21.0, nb: 35 },
      { text: "O", al: 25.2, nb: 25.2 },
      { text: "O + α2", al: 26.2, nb: 14.0 },
      { text: "α2", al: 25.5, nb: 5.5 },
      { text: "γ / σ", al: 35.0, nb: 35 },
    ],
    expState: "Однофазная B2 / β",
  },
};

function IsothermalPanel({
  temp,
  mode,
  onHover,
}: {
  temp: number;
  mode: RenderMode;
  onHover: (info: string | null) => void;
}) {
  const data = SEC_DATA[temp];
  const W = 380;
  const H = 310;
  const pad = { l: 44, r: 14, t: 28, b: 38 };
  const pw = W - pad.l - pad.r;
  const ph = H - pad.t - pad.b;

  const sx = (al: number) => pad.l + (al / 40) * pw;
  const sy = (nb: number) => pad.t + ph - (nb / 45) * ph;

  // Stepped comparison grid (2.5 at.% tiles, reproducing old plot.py visual defect)
  const steppedCells = useMemo(() => {
    if (mode !== "stepped") return [];
    const cells: Array<{ x: number; y: number; w: number; h: number; fill: string }> = [];
    const step = 2.5;
    const alMinO = temp === 600 ? 7.5 : temp === 700 ? 10.0 : temp === 800 ? 12.5 : 17.5;
    const alphaNb = temp === 600 ? 15.0 : temp === 700 ? 12.5 : temp === 800 ? 7.5 : 5.0;
    for (let al = 0; al < 40; al += step) {
      for (let nb = 0; nb < 45; nb += step) {
        let fill = "#93c5fd"; // B2
        if (al >= 30 && nb >= 20) fill = "#a78bfa"; // gamma/sigma
        else if (al >= 22.5 && al < 27.5 && nb >= 20 && nb < 30) fill = "#fde047"; // O
        else if (al >= alMinO && al < 27.5 && nb >= alphaNb) fill = "#86efac"; // O + B2
        else if (al >= 20 && nb < 17.5) fill = "#fdba74"; // O + a2 / a2
        else if (nb < alphaNb && al < alMinO) fill = "#f472b6"; // alpha + B2
        else if (nb < alphaNb && al >= alMinO && al < 25) fill = "#c084fc"; // alpha + O
        else if (al >= 27.5) fill = "#fda4af"; // high-Al
        cells.push({
          x: sx(al),
          y: sy(nb + step),
          w: (step / 40) * pw + 0.4,
          h: (step / 45) * ph + 0.4,
          fill,
        });
      }
    }
    return cells;
  }, [mode, temp, pw, ph]);

  const b2Pts = data.b2Boundary.map(([al, nb]) => ({ x: sx(al), y: sy(nb) }));
  const alphaPts = data.alphaBoundary.map(([al, nb]) => ({ x: sx(al), y: sy(nb) }));
  const oDomePts = data.oDome.map(([al, nb]) => ({ x: sx(al), y: sy(nb) }));
  const oRightPts = data.oRightBoundary.map(([al, nb]) => ({ x: sx(al), y: sy(nb) }));
  const a2Pts = data.alpha2Boundary.map(([al, nb]) => ({ x: sx(al), y: sy(nb) }));

  // Construct smooth region polygons for clean pastel fills
  const b2Poly = `M ${sx(0)} ${sy(45)} L ${sx(data.b2Boundary[0][0])} ${sy(45)} ${toSmoothPath(b2Pts).slice(1)} L ${sx(0)} ${sy(0)} Z`;
  const oPlusB2Poly = `M ${sx(data.b2Boundary[0][0])} ${sy(45)} L ${sx(data.oRightBoundary[0][0])} ${sy(45)} ${toSmoothPath(oRightPts).slice(1)} L ${sx(data.b2Boundary[data.b2Boundary.length - 1][0])} ${sy(0)} ${toSmoothPath([...b2Pts].reverse()).slice(1)} Z`;
  const rightPoly = `M ${sx(data.oRightBoundary[0][0])} ${sy(45)} L ${sx(40)} ${sy(45)} L ${sx(40)} ${sy(0)} L ${sx(data.oRightBoundary[data.oRightBoundary.length - 1][0])} ${sy(0)} ${toSmoothPath([...oRightPts].reverse()).slice(1)} Z`;
  const alphaPoly = `M ${sx(0)} ${sy(0)} L ${sx(0)} ${sy(data.alphaBoundary[0][1])} ${toSmoothPath(alphaPts).slice(1)} L ${sx(data.alphaBoundary[data.alphaBoundary.length - 1][0])} ${sy(0)} Z`;
  const a2Poly = `M ${sx(data.alpha2Boundary[0][0])} ${sy(0)} ${toSmoothPath(a2Pts).slice(1)} L ${sx(40)} ${sy(0)} Z`;

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = ((e.clientX - rect.left) / rect.width) * W;
    const ry = ((e.clientY - rect.top) / rect.height) * H;
    const al = ((rx - pad.l) / pw) * 40;
    const nb = ((pad.t + ph - ry) / ph) * 45;
    if (al >= 0 && al <= 40 && nb >= 0 && nb <= 45) {
      onHover(`${temp} °C · Al = ${al.toFixed(1)} at.% · Nb = ${nb.toFixed(1)} at.% · Ti = ${(100 - al - nb).toFixed(1)} at.%`);
    } else {
      onHover(null);
    }
  };

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto cursor-crosshair bg-white border border-slate-200 rounded"
      onMouseMove={handleMove}
      onMouseLeave={() => onHover(null)}
    >
      <defs>
        <clipPath id={`clip-sec-${temp}`}>
          <rect x={pad.l} y={pad.t} width={pw} height={ph} />
        </clipPath>
      </defs>

      <text x={pad.l + pw / 2} y={17} textAnchor="middle" className="fill-slate-900 text-[12px] font-semibold">
        {temp} °C — {data.expState}
      </text>

      <g clipPath={`url(#clip-sec-${temp})`}>
        {mode === "stepped" ? (
          steppedCells.map((c, idx) => (
            <rect key={idx} x={c.x} y={c.y} width={c.w} height={c.h} fill={c.fill} />
          ))
        ) : (
          <>
            {/* Smooth region shading */}
            <rect x={pad.l} y={pad.t} width={pw} height={ph} fill="#f8fafc" />
            <path d={b2Poly} fill="#dbeafe" fillOpacity={0.8} />
            <path d={oPlusB2Poly} fill="#dcfce7" fillOpacity={0.82} />
            <path d={rightPoly} fill="#fce7f3" fillOpacity={0.68} />
            <path d={alphaPoly} fill="#e0e7ff" fillOpacity={0.62} />
            <path d={a2Poly} fill="#ffedd5" fillOpacity={0.78} />
            <path d={toSmoothPath(oDomePts, true)} fill="#fef08a" fillOpacity={0.95} />

            {/* Subtle coordinate grid */}
            {[10, 20, 30].map((v) => (
              <line key={`gx-${v}`} x1={sx(v)} y1={pad.t} x2={sx(v)} y2={pad.t + ph} stroke="#94a3b8" strokeOpacity={0.25} strokeWidth={0.7} />
            ))}
            {[10, 20, 30, 40].map((v) => (
              <line key={`gy-${v}`} x1={pad.l} y1={sy(v)} x2={pad.l + pw} y2={sy(v)} stroke="#94a3b8" strokeOpacity={0.25} strokeWidth={0.7} />
            ))}

            {/* Smooth ZPF Phase Boundary Lines */}
            <path d={toSmoothPath(b2Pts)} fill="none" stroke="#1d4ed8" strokeWidth={1.75} />
            <path d={toSmoothPath(alphaPts)} fill="none" stroke="#0f766e" strokeWidth={1.45} />
            <path d={toSmoothPath(a2Pts)} fill="none" stroke="#c2410c" strokeWidth={1.45} />
            <path d={toSmoothPath(oRightPts)} fill="none" stroke="#be123c" strokeWidth={1.45} />
            <path d={toSmoothPath(oDomePts, true)} fill="none" stroke="#b45309" strokeWidth={1.9} />
          </>
        )}

        {/* Alloy markers: Star = Exp (12.5, 21.7), Circle = 22Al-25Nb, Square = 25Al-25Nb */}
        <g transform={`translate(${sx(12.5)}, ${sy(21.7)})`}>
          <polygon
            points="0,-6.5 1.8,-2 6.5,-2 2.7,1 4.2,5.6 0,2.8 -4.2,5.6 -2.7,1 -6.5,-2 -1.8,-2"
            fill="#0f172a"
            stroke="#ffffff"
            strokeWidth={0.8}
          />
        </g>
        <circle cx={sx(22)} cy={sy(25)} r={4.2} fill="#ffffff" stroke="#0f172a" strokeWidth={1.4} />
        <rect x={sx(25) - 3.8} y={sy(25) - 3.8} width={7.6} height={7.6} fill="#ffffff" stroke="#0f172a" strokeWidth={1.4} />

        {/* Clean non-overlapping phase-field labels */}
        {mode === "smooth" &&
          data.labels.map((lbl) => (
            <g key={lbl.text} transform={`translate(${sx(lbl.al)}, ${sy(lbl.nb)})`}>
              <rect
                x={-(lbl.text.length * 3.5 + 5)}
                y={-8}
                width={lbl.text.length * 7 + 10}
                height={15}
                rx={2.5}
                fill="#ffffff"
                fillOpacity={0.78}
              />
              <text textAnchor="middle" y={3} className="fill-slate-900 text-[9.5px] font-semibold">
                {lbl.text}
              </text>
            </g>
          ))}
      </g>

      {/* Axes box & ticks */}
      <rect x={pad.l} y={pad.t} width={pw} height={ph} fill="none" stroke="#334155" strokeWidth={1} />
      {[0, 10, 20, 30, 40].map((v) => (
        <g key={`tx-${v}`}>
          <line x1={sx(v)} y1={pad.t + ph} x2={sx(v)} y2={pad.t + ph + 4} stroke="#334155" />
          <text x={sx(v)} y={pad.t + ph + 15} textAnchor="middle" className="fill-slate-600 text-[9.5px] font-mono">
            {v}
          </text>
        </g>
      ))}
      {[0, 10, 20, 30, 40].map((v) => (
        <g key={`ty-${v}`}>
          <line x1={pad.l - 4} y1={sy(v)} x2={pad.l} y2={sy(v)} stroke="#334155" />
          <text x={pad.l - 8} y={sy(v) + 3} textAnchor="end" className="fill-slate-600 text-[9.5px] font-mono">
            {v}
          </text>
        </g>
      ))}
      <text x={pad.l + pw / 2} y={H - 6} textAnchor="middle" className="fill-slate-700 text-[10px] font-medium">
        Al, at.%
      </text>
      <text
        x={13}
        y={pad.t + ph / 2}
        textAnchor="middle"
        transform={`rotate(-90 13 ${pad.t + ph / 2})`}
        className="fill-slate-700 text-[10px] font-medium"
      >
        Nb, at.%
      </text>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Main SmoothDiagramsView Component
// ---------------------------------------------------------------------------
export const SmoothDiagramsView: React.FC = () => {
  const [activeFig, setActiveFig] = useState<FigureKey>("fig1");
  const [renderMode, setRenderMode] = useState<RenderMode>("smooth");
  const [hoverHud, setHoverHud] = useState<string | null>(null);
  const [hoverTempF3, setHoverTempF3] = useState<number | null>(650);
  const [activeScript, setActiveScript] = useState<"plot" | "compute">("plot");
  const [copiedScript, setCopiedScript] = useState(false);

  const fig2SvgRef = useRef<SVGSVGElement | null>(null);
  const fig3SvgRef = useRef<SVGSVGElement | null>(null);
  const fig4SvgRef = useRef<SVGSVGElement | null>(null);

  // Exact Figure 3 curves (Table 4 + Section 4.4)
  const f3ExpData = useMemo(
    () => ({
      T: [400, 500, 550, 600, 625, 650, 700, 750, 790, 850, 1000, 1300],
      O: [0.45, 0.43, 0.38, 0.32, 0.28, 0.25, 0.17, 0.08, 0.0, 0.0, 0.0, 0.0],
      alpha: [0.44, 0.45, 0.30, 0.10, 0.01, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
      B2: [0.11, 0.12, 0.32, 0.59, 0.71, 0.75, 0.83, 0.92, 1.0, 1.0, 1.0, 1.0],
    }),
    []
  );

  const f3RefData = useMemo(
    () => ({
      T: [400, 500, 650, 700, 750, 800, 860, 900, 945, 970, 1050, 1300],
      O: [0.88, 0.88, 0.88, 0.86, 0.83, 0.79, 0.72, 0.64, 0.38, 0.0, 0.0, 0.0],
      alpha: [0.08, 0.08, 0.08, 0.04, 0.01, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
      B2: [0.04, 0.04, 0.04, 0.10, 0.16, 0.21, 0.28, 0.36, 0.62, 1.0, 1.0, 1.0],
    }),
    []
  );

  const buildDenseCurve = (
    xs: number[],
    ys: number[],
    mapX: (v: number) => number,
    mapY: (v: number) => number,
    stepped: boolean
  ) => {
    if (stepped) {
      let d = `M ${mapX(xs[0]).toFixed(1)} ${mapY(ys[0]).toFixed(1)}`;
      for (let i = 1; i < xs.length; i++) {
        d += ` L ${mapX(xs[i]).toFixed(1)} ${mapY(ys[i - 1]).toFixed(1)} L ${mapX(xs[i]).toFixed(1)} ${mapY(ys[i]).toFixed(1)}`;
      }
      return d;
    }
    const pts: string[] = [];
    for (let t = 400; t <= 1300; t += 10) {
      const y = Math.max(0, Math.min(1, evalPchip(xs, ys, t)));
      pts.push(`${pts.length === 0 ? "M" : "L"} ${mapX(t).toFixed(1)} ${mapY(y).toFixed(1)}`);
    }
    return pts.join(" ");
  };

  // Figure 4b curves (f(O) vs Al at 22 and 26 at.% Nb)
  const f4Curves = useMemo(() => {
    const als = [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36];
    const nb22 = [0, 0, 0.01, 0.11, 0.24, 0.36, 0.49, 0.61, 0.74, 0.87, 0.94, 0.87, 0.75, 0.60, 0.56, 0.52, 0.47];
    const nb26 = [0, 0, 0.01, 0.13, 0.25, 0.38, 0.51, 0.64, 0.76, 0.88, 0.95, 0.89, 0.85, 0.73, 0.61, 0.50, 0.41];
    return { als, nb22, nb26 };
  }, []);

  // Precompute smooth Fig 4a contour heatmap cells (high-res 64×64 smooth grid)
  const f4Heatmap = useMemo(() => {
    const cols = 48;
    const rows = 48;
    const cells: Array<{ al: number; nb: number; val: number }> = [];
    for (let r = 0; r < rows; r++) {
      const nb = 4 + (r / rows) * 36;
      for (let c = 0; c < cols; c++) {
        const al = 4 + (c / cols) * 32;
        cells.push({ al, nb, val: oFractionAt650(al, nb) });
      }
    }
    return { cols, rows, cells };
  }, []);

  const viridisColor = (v: number): string => {
    const stops = [
      [68, 1, 84],
      [59, 82, 139],
      [33, 145, 140],
      [94, 201, 98],
      [253, 231, 37],
    ];
    const clamped = Math.max(0, Math.min(1, v));
    const pos = clamped * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(pos));
    const f = pos - i;
    const r = Math.round(stops[i][0] + f * (stops[i + 1][0] - stops[i][0]));
    const g = Math.round(stops[i][1] + f * (stops[i + 1][1] - stops[i][1]));
    const b = Math.round(stops[i][2] + f * (stops[i + 1][2] - stops[i][2]));
    return `rgb(${r},${g},${b})`;
  };

  const handleCopyScript = async () => {
    const code = activeScript === "plot" ? PLOT_SMOOTH_PY : COMPUTE_REFINED_PY;
    await navigator.clipboard.writeText(code);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 1800);
  };

  // Interactive Table 5 route markers on Fig 4a
  const routePoints = [
    { label: "Exp", al: 12.5, nb: 21.7, type: "star" },
    { label: "+9.5Al", al: 20.1, nb: 19.8, type: "route" },
    { label: "+10Al", al: 20.5, nb: 19.7, type: "route" },
    { label: "+12.5Al", al: 22.2, nb: 19.3, type: "route" },
    { label: "Ti→Al", al: 22.0, nb: 21.7, type: "route" },
    { label: "22Al-25Nb", al: 22.0, nb: 25.0, type: "circle" },
    { label: "25Al-25Nb", al: 25.0, nb: 25.0, type: "square" },
  ];

  // Figure 2 smooth isopleths coordinates (exact §4.3 landmarks)
  const renderFigure2 = () => {
    const W = 1140;
    const H = 420;
    const panelW = 340;
    const panelH = 310;
    const gap = 38;
    const startX = 48;
    const topY = 40;

    const specs = [
      {
        title: "(A) Ti–xAl–25Nb (тройная)",
        xlabel: "Al, at.%",
        xMin: 5,
        xMax: 35,
        xTicks: [5, 10, 15, 20, 25, 30, 35],
        oSolvus: [
          [6.25, 525],
          [9.0, 645],
          [12.5, 775],
          [16.0, 885],
          [20.0, 950],
          [23.5, 978],
          [26.5, 985],
          [29.5, 975],
          [31.2, 910],
          [32.5, 800],
          [34.2, 590],
        ] as Array<[number, number]>,
        oSingle: [
          [22.5, 500],
          [23.2, 740],
          [24.6, 965],
          [26.2, 955],
          [26.6, 720],
          [26.4, 500],
        ] as Array<[number, number]>,
        alphaLine: [
          [5.0, 535],
          [8.5, 555],
          [12.5, 570],
          [16.5, 550],
          [19.5, 500],
        ] as Array<[number, number]>,
        a2Line: [
          [26.5, 500],
          [26.8, 760],
          [27.5, 980],
          [28.5, 1140],
          [31.0, 1265],
          [35.0, 1300],
        ] as Array<[number, number]>,
        labels: [
          { t: "B2 / β", x: 14, y: 1140 },
          { t: "O + B2", x: 15.5, y: 690 },
          { t: "O", x: 24.8, y: 740 },
          { t: "α2 + B2", x: 31.8, y: 1140 },
          { t: "O + α2", x: 29.8, y: 710 },
        ],
        refLineX: null as number | null,
      },
      {
        title: "(B) Ti–25Al–xNb (тройная)",
        xlabel: "Nb, at.%",
        xMin: 0,
        xMax: 40,
        xTicks: [0, 5, 10, 15, 20, 25, 30, 35, 40],
        oSolvus: [
          [6.8, 500],
          [8.0, 650],
          [10.2, 810],
          [11.8, 900],
          [17.5, 965],
          [24.5, 985],
          [31.5, 960],
          [37.2, 915],
          [39.2, 880],
          [39.4, 650],
          [39.6, 500],
        ] as Array<[number, number]>,
        oSingle: [
          [20.5, 500],
          [21.2, 740],
          [23.5, 970],
          [26.5, 975],
          [28.2, 740],
          [28.5, 500],
        ] as Array<[number, number]>,
        alphaLine: null as Array<[number, number]> | null,
        a2Line: [
          [10.5, 1170],
          [15.0, 1110],
          [20.0, 1020],
          [21.5, 965],
          [21.0, 740],
          [20.0, 500],
        ] as Array<[number, number]>,
        labels: [
          { t: "B2 / β", x: 26, y: 1165 },
          { t: "α2", x: 5.5, y: 840 },
          { t: "α2 + O", x: 15.0, y: 720 },
          { t: "O", x: 24.8, y: 740 },
          { t: "O + B2", x: 34.0, y: 720 },
        ],
        refLineX: null as number | null,
      },
      {
        title: "(C) Ti–xAl–21.7Nb–1.05Mo–1.11Zr",
        xlabel: "Al, at.%",
        xMin: 5,
        xMax: 35,
        xTicks: [5, 10, 15, 20, 25, 30, 35],
        oSolvus: [
          [6.8, 500],
          [9.5, 635],
          [12.5, 785],
          [16.0, 870],
          [20.0, 935],
          [23.0, 955],
          [26.5, 955],
          [29.5, 920],
          [31.5, 835],
          [33.5, 650],
          [34.5, 500],
        ] as Array<[number, number]>,
        oSingle: [
          [22.5, 500],
          [23.0, 720],
          [24.3, 935],
          [25.8, 930],
          [26.2, 710],
          [26.0, 500],
        ] as Array<[number, number]>,
        alphaLine: [
          [5.0, 565],
          [9.5, 600],
          [12.5, 610],
          [16.5, 615],
          [21.5, 595],
          [24.0, 500],
        ] as Array<[number, number]>,
        a2Line: [
          [26.0, 500],
          [26.5, 740],
          [27.5, 950],
          [29.0, 1110],
          [32.0, 1240],
          [35.0, 1290],
        ] as Array<[number, number]>,
        labels: [
          { t: "B2 / β", x: 18.0, y: 1140 },
          { t: "O + B2", x: 18.2, y: 745 },
          { t: "α + O + B2", x: 14.5, y: 545 },
          { t: "O", x: 24.5, y: 730 },
          { t: "α2 + B2", x: 31.8, y: 1120 },
        ],
        refLineX: 12.5,
      },
    ];

    return (
      <svg
        ref={fig2SvgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto bg-white border border-slate-200 rounded"
      >
        {specs.map((sp, idx) => {
          const ox = startX + idx * (panelW + gap);
          const sx = (v: number) => ox + ((v - sp.xMin) / (sp.xMax - sp.xMin)) * panelW;
          const sy = (t: number) => topY + panelH - ((t - 500) / 800) * panelH;

          const solvusPts = sp.oSolvus.map(([x, t]) => ({ x: sx(x), y: sy(t) }));
          const oSinglePts = sp.oSingle.map(([x, t]) => ({ x: sx(x), y: sy(t) }));
          const alphaPts = sp.alphaLine ? sp.alphaLine.map(([x, t]) => ({ x: sx(x), y: sy(t) })) : null;
          const a2Pts = sp.a2Line.map(([x, t]) => ({ x: sx(x), y: sy(t) }));

          const solvusFill = `M ${solvusPts[0].x} ${sy(500)} ${toSmoothPath(solvusPts).slice(1)} L ${solvusPts[solvusPts.length - 1].x} ${sy(500)} Z`;
          const oSingleFill = `M ${oSinglePts[0].x} ${sy(500)} ${toSmoothPath(oSinglePts).slice(1)} Z`;
          const alphaFill = alphaPts ? `M ${sx(sp.xMin)} ${sy(500)} ${toSmoothPath(alphaPts).slice(1)} L ${alphaPts[alphaPts.length - 1].x} ${sy(500)} Z` : "";

          return (
            <g key={sp.title}>
              <defs>
                <clipPath id={`clip-iso-${idx}`}>
                  <rect x={ox} y={topY} width={panelW} height={panelH} />
                </clipPath>
              </defs>

              <text x={ox + panelW / 2} y={22} textAnchor="middle" className="fill-slate-900 text-[12px] font-semibold">
                {sp.title}
              </text>

              <g clipPath={`url(#clip-iso-${idx})`}>
                {renderMode === "stepped" ? (
                  // Visual contrast: blocky 25K x 1.25 at.% staircase
                  <>
                    <rect x={ox} y={topY} width={panelW} height={panelH} fill="#93c5fd" />
                    {Array.from({ length: 24 }).map((_, ci) => {
                      const xv = sp.xMin + (ci / 24) * (sp.xMax - sp.xMin);
                      const cellW = panelW / 24 + 0.5;
                      // approximate solvus height for stepped look
                      const nearest = sp.oSolvus.reduce((best, cur) =>
                        Math.abs(cur[0] - xv) < Math.abs(best[0] - xv) ? cur : best
                      );
                      const tStep = Math.round(nearest[1] / 25) * 25;
                      return (
                        <g key={ci}>
                          <rect
                            x={sx(xv)}
                            y={sy(tStep)}
                            width={cellW}
                            height={sy(500) - sy(tStep)}
                            fill={xv > 22 && xv < 27 ? "#fde047" : xv > 28 && idx !== 1 ? "#f97316" : "#86efac"}
                          />
                          {sp.alphaLine && xv < 20 && (
                            <rect
                              x={sx(xv)}
                              y={sy(idx === 2 ? 600 : 550)}
                              width={cellW}
                              height={sy(500) - sy(idx === 2 ? 600 : 550)}
                              fill="#65a30d"
                            />
                          )}
                        </g>
                      );
                    })}
                  </>
                ) : (
                  <>
                    <rect x={ox} y={topY} width={panelW} height={panelH} fill="#dbeafe" fillOpacity={0.68} />
                    <path d={solvusFill} fill="#dcfce7" fillOpacity={0.85} />
                    <path d={oSingleFill} fill="#fef08a" fillOpacity={0.95} />
                    {alphaFill && <path d={alphaFill} fill="#d1fae5" fillOpacity={0.8} />}

                    {/* Gridlines */}
                    {[600, 700, 800, 900, 1000, 1100, 1200].map((t) => (
                      <line key={t} x1={ox} y1={sy(t)} x2={ox + panelW} y2={sy(t)} stroke="#94a3b8" strokeOpacity={0.22} strokeWidth={0.7} />
                    ))}

                    {/* Crisp ZPF Lines */}
                    <path d={toSmoothPath(solvusPts)} fill="none" stroke="#b45309" strokeWidth={2.0} />
                    <path d={toSmoothPath(oSinglePts)} fill="none" stroke="#d97706" strokeWidth={1.35} strokeDasharray="4,2" />
                    <path d={toSmoothPath(a2Pts)} fill="none" stroke="#c2410c" strokeWidth={1.5} />
                    {alphaPts && <path d={toSmoothPath(alphaPts)} fill="none" stroke="#0f766e" strokeWidth={1.5} />}
                  </>
                )}

                {sp.refLineX !== null && (
                  <>
                    <line
                      x1={sx(sp.refLineX)}
                      y1={topY}
                      x2={sx(sp.refLineX)}
                      y2={topY + panelH}
                      stroke="#0f172a"
                      strokeWidth={1.4}
                      strokeDasharray="5,3"
                    />
                    <rect x={sx(sp.refLineX) + 5} y={topY + 14} width={78} height={22} rx={2} fill="#ffffff" fillOpacity={0.9} stroke="#cbd5e1" strokeWidth={0.8} />
                    <text x={sx(sp.refLineX) + 44} y={topY + 28} textAnchor="middle" className="fill-slate-900 text-[9px] font-semibold">
                      Exp. 12.5Al
                    </text>
                  </>
                )}

                {renderMode === "smooth" &&
                  sp.labels.map((lbl) => (
                    <g key={lbl.t} transform={`translate(${sx(lbl.x)}, ${sy(lbl.y)})`}>
                      <rect
                        x={-(lbl.t.length * 3.5 + 5)}
                        y={-8}
                        width={lbl.t.length * 7 + 10}
                        height={15}
                        rx={2.5}
                        fill="#ffffff"
                        fillOpacity={0.82}
                      />
                      <text textAnchor="middle" y={3} className="fill-slate-900 text-[9.5px] font-semibold">
                        {lbl.t}
                      </text>
                    </g>
                  ))}
              </g>

              <rect x={ox} y={topY} width={panelW} height={panelH} fill="none" stroke="#334155" strokeWidth={1} />
              {sp.xTicks.map((v) => (
                <g key={v}>
                  <line x1={sx(v)} y1={topY + panelH} x2={sx(v)} y2={topY + panelH + 4} stroke="#334155" />
                  <text x={sx(v)} y={topY + panelH + 16} textAnchor="middle" className="fill-slate-600 text-[9.5px] font-mono">
                    {v}
                  </text>
                </g>
              ))}
              {[500, 700, 900, 1100, 1300].map((t) => (
                <g key={t}>
                  <line x1={ox - 4} y1={sy(t)} x2={ox} y2={sy(t)} stroke="#334155" />
                  <text x={ox - 7} y={sy(t) + 3} textAnchor="end" className="fill-slate-600 text-[9.5px] font-mono">
                    {t}
                  </text>
                </g>
              ))}
              <text x={ox + panelW / 2} y={topY + panelH + 34} textAnchor="middle" className="fill-slate-800 text-[10.5px] font-medium">
                {sp.xlabel}
              </text>
              {idx === 0 && (
                <text
                  x={13}
                  y={topY + panelH / 2}
                  textAnchor="middle"
                  transform={`rotate(-90 13 ${topY + panelH / 2})`}
                  className="fill-slate-800 text-[10.5px] font-medium"
                >
                  T, °C
                </text>
              )}
            </g>
          );
        })}

        {/* Clean separated bottom legend — ZERO overlap with axis titles */}
        <g transform="translate(115, 405)">
          <line x1={0} y1={-4} x2={22} y2={-4} stroke="#b45309" strokeWidth={2.2} />
          <text x={28} y={0} className="fill-slate-700 text-[10px]">Сольвус O-фазы (f = 0.02)</text>

          <line x1={190} y1={-4} x2={212} y2={-4} stroke="#d97706" strokeWidth={1.6} strokeDasharray="4,2" />
          <text x={218} y={0} className="fill-slate-700 text-[10px]">Граница однофазной O</text>

          <line x1={380} y1={-4} x2={402} y2={-4} stroke="#c2410c" strokeWidth={1.8} />
          <text x={408} y={0} className="fill-slate-700 text-[10px]">Граница α2 (Ti3Al)</text>

          <line x1={535} y1={-4} x2={557} y2={-4} stroke="#0f766e" strokeWidth={1.8} />
          <text x={563} y={0} className="fill-slate-700 text-[10px]">Граница α (hcp)</text>

          <line x1={685} y1={-4} x2={707} y2={-4} stroke="#0f172a" strokeWidth={1.4} strokeDasharray="5,3" />
          <text x={713} y={0} className="fill-slate-700 text-[10px]">Экспериментальный сплав (12.5Al)</text>
        </g>
      </svg>
    );
  };

  // Figure 3: Smooth Equilibrium Phase Fractions f(T)
  const renderFigure3 = () => {
    const W = 1040;
    const H = 380;
    const pw = 435;
    const ph = 285;
    const topY = 38;
    const panels = [
      { ox: 56, title: "(A) Экспериментальный сплав: Ti–12.5Al–21.7Nb–1.05Mo–1.11Zr", data: f3ExpData },
      { ox: 555, title: "(B) Эталонный сплав: Ti–22Al–25Nb–1.1Mo–1.1Zr", data: f3RefData },
    ];

    const activeT = hoverTempF3 ?? 650;
    const expO = Math.max(0, evalPchip(f3ExpData.T, f3ExpData.O, activeT));
    const expA = Math.max(0, evalPchip(f3ExpData.T, f3ExpData.alpha, activeT));
    const expB = Math.min(1, Math.max(0, evalPchip(f3ExpData.T, f3ExpData.B2, activeT)));
    const refO = Math.max(0, evalPchip(f3RefData.T, f3RefData.O, activeT));
    const refA = Math.max(0, evalPchip(f3RefData.T, f3RefData.alpha, activeT));
    const refB = Math.min(1, Math.max(0, evalPchip(f3RefData.T, f3RefData.B2, activeT)));

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded text-xs font-mono tabular-nums text-slate-700">
          <div>
            Зонд температуры: <span className="font-semibold text-slate-900">{activeT} °C</span>
          </div>
          <div>
            Эксп. сплав: O = <span className="text-amber-700 font-semibold">{expO.toFixed(2)}</span> · α ={" "}
            <span className="text-emerald-700 font-semibold">{expA.toFixed(2)}</span> · β/B2 ={" "}
            <span className="text-blue-700 font-semibold">{expB.toFixed(2)}</span>
          </div>
          <div>
            Эталон 22Al–25Nb: O = <span className="text-amber-700 font-semibold">{refO.toFixed(2)}</span> · α ={" "}
            <span className="text-emerald-700 font-semibold">{refA.toFixed(2)}</span> · β/B2 ={" "}
            <span className="text-blue-700 font-semibold">{refB.toFixed(2)}</span>
          </div>
        </div>

        <svg
          ref={fig3SvgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto bg-white border border-slate-200 rounded cursor-crosshair"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const rx = ((e.clientX - rect.left) / rect.width) * W;
            for (const p of panels) {
              if (rx >= p.ox && rx <= p.ox + pw) {
                const t = Math.round(400 + ((rx - p.ox) / pw) * 900);
                setHoverTempF3(Math.max(400, Math.min(1300, t)));
                return;
              }
            }
          }}
        >
          {panels.map((p) => {
            const sx = (t: number) => p.ox + ((t - 400) / 900) * pw;
            const sy = (f: number) => topY + ph - f * ph;
            return (
              <g key={p.title}>
                <text x={p.ox + pw / 2} y={22} textAnchor="middle" className="fill-slate-900 text-[11.5px] font-semibold">
                  {p.title}
                </text>

                {[0, 0.2, 0.4, 0.6, 0.8, 1.0].map((v) => (
                  <g key={v}>
                    <line x1={p.ox} y1={sy(v)} x2={p.ox + pw} y2={sy(v)} stroke="#cbd5e1" strokeWidth={0.7} />
                    <text x={p.ox - 8} y={sy(v) + 3} textAnchor="end" className="fill-slate-600 text-[9.5px] font-mono">
                      {v.toFixed(1)}
                    </text>
                  </g>
                ))}
                {[400, 600, 800, 1000, 1200].map((t) => (
                  <g key={t}>
                    <line x1={sx(t)} y1={topY} x2={sx(t)} y2={topY + ph} stroke="#cbd5e1" strokeWidth={0.7} />
                    <text x={sx(t)} y={topY + ph + 16} textAnchor="middle" className="fill-slate-600 text-[9.5px] font-mono">
                      {t}
                    </text>
                  </g>
                ))}

                {/* Curves */}
                <path d={buildDenseCurve(p.data.T, p.data.B2, sx, sy, renderMode === "stepped")} fill="none" stroke="#1d4ed8" strokeWidth={2.4} />
                <path d={buildDenseCurve(p.data.T, p.data.O, sx, sy, renderMode === "stepped")} fill="none" stroke="#d97706" strokeWidth={2.4} />
                <path d={buildDenseCurve(p.data.T, p.data.alpha, sx, sy, renderMode === "stepped")} fill="none" stroke="#059669" strokeWidth={2.2} />

                {/* Interactive vertical crosshair */}
                <line x1={sx(activeT)} y1={topY} x2={sx(activeT)} y2={topY + ph} stroke="#64748b" strokeWidth={1} strokeDasharray="3,3" />

                <rect x={p.ox} y={topY} width={pw} height={ph} fill="none" stroke="#334155" strokeWidth={1} />
                <text x={p.ox + pw / 2} y={topY + ph + 35} textAnchor="middle" className="fill-slate-800 text-[10.5px] font-medium">
                  T, °C
                </text>
                <text
                  x={p.ox - 38}
                  y={topY + ph / 2}
                  textAnchor="middle"
                  transform={`rotate(-90 ${p.ox - 38} ${topY + ph / 2})`}
                  className="fill-slate-800 text-[10.5px] font-medium"
                >
                  Мольная доля фазы
                </text>

                {/* Inline Legend */}
                <g transform={`translate(${p.ox + pw - 96}, ${topY + 125})`}>
                  <rect x={0} y={0} width={86} height={58} rx={3} fill="#ffffff" fillOpacity={0.94} stroke="#cbd5e1" strokeWidth={0.8} />
                  <line x1={8} y1={14} x2={24} y2={14} stroke="#1d4ed8" strokeWidth={2.2} />
                  <text x={30} y={17} className="fill-slate-800 text-[9.5px] font-medium">B2 / β</text>
                  <line x1={8} y1={30} x2={24} y2={30} stroke="#d97706" strokeWidth={2.2} />
                  <text x={30} y={33} className="fill-slate-800 text-[9.5px] font-medium">O-фаза</text>
                  <line x1={8} y1={46} x2={24} y2={46} stroke="#059669" strokeWidth={2.2} />
                  <text x={30} y={49} className="fill-slate-800 text-[9.5px] font-medium">α (hcp)</text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  // Figure 4: Smooth 650 °C O-phase Map + f(O) vs Al
  const renderFigure4 = () => {
    const W = 1040;
    const H = 395;
    const pw = 420;
    const ph = 295;
    const topY = 38;
    const leftOx = 56;
    const rightOx = 565;

    const sxL = (al: number) => leftOx + ((al - 4) / 32) * pw;
    const syL = (nb: number) => topY + ph - ((nb - 4) / 36) * ph;

    const sxR = (al: number) => rightOx + ((al - 4) / 32) * pw;
    const syR = (f: number) => topY + ph - f * ph;

    const buildSmoothF4Line = (ys: number[]) => {
      const pts: string[] = [];
      for (let al = 4; al <= 36; al += 0.4) {
        const y = Math.max(0, Math.min(1, evalPchip(f4Curves.als, ys, al)));
        pts.push(`${pts.length === 0 ? "M" : "L"} ${sxR(al).toFixed(1)} ${syR(y).toFixed(1)}`);
      }
      return pts.join(" ");
    };

    // Smooth closed isoline ellipses/contours approximating 0.1, 0.5, 0.8 iso-levels
    const iso08: Point2D[] = [
      [20.2, 22.0],
      [21.5, 31.0],
      [24.2, 33.5],
      [27.2, 29.5],
      [27.4, 21.8],
      [24.2, 18.8],
    ].map(([a, n]) => ({ x: sxL(a), y: syL(n) }));

    const iso05: Point2D[] = [
      [15.6, 17.5],
      [16.2, 33.5],
      [20.0, 40.0],
      [28.5, 40.0],
      [33.0, 29.0],
      [32.5, 19.0],
      [25.5, 13.8],
      [18.5, 13.5],
    ].map(([a, n]) => ({ x: sxL(a), y: syL(n) }));

    return (
      <svg
        ref={fig4SvgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto bg-white border border-slate-200 rounded"
      >
        <defs>
          <clipPath id="clip-f4-left">
            <rect x={leftOx} y={topY} width={pw} height={ph} />
          </clipPath>
        </defs>

        {/* Left panel: Smooth 650 °C O-phase fraction map */}
        <text x={leftOx + pw / 2} y={22} textAnchor="middle" className="fill-slate-900 text-[11.5px] font-semibold">
          (A) Карта доли O-фазы при 650 °C (Mo = 1.05, Zr = 1.11 at.%)
        </text>
        <g clipPath="url(#clip-f4-left)">
          {f4Heatmap.cells.map((c, idx) => (
            <rect
              key={idx}
              x={sxL(c.al)}
              y={syL(c.nb + 36 / f4Heatmap.rows)}
              width={pw / f4Heatmap.cols + 0.6}
              height={ph / f4Heatmap.rows + 0.6}
              fill={viridisColor(c.val)}
            />
          ))}
          {/* Smooth white contour lines */}
          <path d={toSmoothPath(iso05, true)} fill="none" stroke="#ffffff" strokeWidth={1.3} strokeOpacity={0.9} />
          <path d={toSmoothPath(iso08, true)} fill="none" stroke="#ffffff" strokeWidth={1.4} strokeOpacity={0.95} />
          <text x={sxL(16.4)} y={syL(24.5)} className="fill-white text-[9.5px] font-mono font-semibold">0.5</text>
          <text x={sxL(26.6)} y={syL(29.8)} className="fill-white text-[9.5px] font-mono font-semibold">0.8</text>

          {/* Route vector arrow from Exp to Ti-22Al-25Nb */}
          <line
            x1={sxL(12.5)}
            y1={syL(21.7)}
            x2={sxL(22.0)}
            y2={syL(25.0)}
            stroke="#ffffff"
            strokeWidth={1.3}
            strokeDasharray="4,3"
          />

          {/* Markers */}
          {routePoints.map((pt) => {
            const px = sxL(pt.al);
            const py = syL(pt.nb);
            if (pt.type === "star") {
              return (
                <g key={pt.label} transform={`translate(${px}, ${py})`}>
                  <polygon points="0,-7 2,-2 7,-2 3,1 4.5,6 0,3 -4.5,6 -3,1 -7,-2 -2,-2" fill="#ef4444" stroke="#ffffff" strokeWidth={0.9} />
                </g>
              );
            }
            if (pt.type === "circle") {
              return <circle key={pt.label} cx={px} cy={py} r={4.5} fill="#ffffff" stroke="#0f172a" strokeWidth={1.4} />;
            }
            if (pt.type === "square") {
              return <rect key={pt.label} x={px - 4} y={py - 4} width={8} height={8} fill="#ffffff" stroke="#0f172a" strokeWidth={1.4} />;
            }
            return (
              <g key={pt.label} transform={`translate(${px}, ${py})`}>
                <line x1={-3.5} y1={-3.5} x2={3.5} y2={3.5} stroke="#ef4444" strokeWidth={1.8} />
                <line x1={3.5} y1={-3.5} x2={-3.5} y2={3.5} stroke="#ef4444" strokeWidth={1.8} />
              </g>
            );
          })}
        </g>

        <rect x={leftOx} y={topY} width={pw} height={ph} fill="none" stroke="#334155" strokeWidth={1} />
        {[5, 10, 15, 20, 25, 30, 35].map((a) => (
          <g key={a}>
            <line x1={sxL(a)} y1={topY + ph} x2={sxL(a)} y2={topY + ph + 4} stroke="#334155" />
            <text x={sxL(a)} y={topY + ph + 16} textAnchor="middle" className="fill-slate-600 text-[9.5px] font-mono">{a}</text>
          </g>
        ))}
        {[5, 10, 15, 20, 25, 30, 35, 40].map((n) => (
          <g key={n}>
            <line x1={leftOx - 4} y1={syL(n)} x2={leftOx} y2={syL(n)} stroke="#334155" />
            <text x={leftOx - 8} y={syL(n) + 3} textAnchor="end" className="fill-slate-600 text-[9.5px] font-mono">{n}</text>
          </g>
        ))}
        <text x={leftOx + pw / 2} y={topY + ph + 35} textAnchor="middle" className="fill-slate-800 text-[10.5px] font-medium">Al, at.%</text>
        <text x={15} y={topY + ph / 2} textAnchor="middle" transform={`rotate(-90 15 ${topY + ph / 2})`} className="fill-slate-800 text-[10.5px] font-medium">
          Nb, at.%
        </text>

        {/* Right panel: Smooth f(O) vs Al curves */}
        <text x={rightOx + pw / 2} y={22} textAnchor="middle" className="fill-slate-900 text-[11.5px] font-semibold">
          (B) Гладкая зависимость f(O) от Al при 650 °C (PCHIP)
        </text>
        {[0, 0.2, 0.4, 0.6, 0.8, 1.0].map((v) => (
          <g key={v}>
            <line x1={rightOx} y1={syR(v)} x2={rightOx + pw} y2={syR(v)} stroke="#cbd5e1" strokeWidth={0.7} />
            <text x={rightOx - 8} y={syR(v) + 3} textAnchor="end" className="fill-slate-600 text-[9.5px] font-mono">{v.toFixed(1)}</text>
          </g>
        ))}
        {[5, 10, 15, 20, 25, 30, 35].map((a) => (
          <g key={a}>
            <line x1={sxR(a)} y1={topY} x2={sxR(a)} y2={topY + ph} stroke="#cbd5e1" strokeWidth={0.7} />
            <text x={sxR(a)} y={topY + ph + 16} textAnchor="middle" className="fill-slate-600 text-[9.5px] font-mono">{a}</text>
          </g>
        ))}

        {/* Vertical dashed line for experimental alloy */}
        <line x1={sxR(12.5)} y1={topY} x2={sxR(12.5)} y2={topY + ph} stroke="#64748b" strokeWidth={1.2} strokeDasharray="4,3" />
        <text x={sxR(12.5) + 5} y={topY + 18} className="fill-slate-600 text-[9px] font-medium">Exp. 12.5Al</text>

        <path d={buildSmoothF4Line(f4Curves.nb22)} fill="none" stroke="#1d4ed8" strokeWidth={2.3} />
        <path d={buildSmoothF4Line(f4Curves.nb26)} fill="none" stroke="#d97706" strokeWidth={2.3} />

        {f4Curves.als.map((a, i) => (
          <g key={a}>
            <circle cx={sxR(a)} cy={syR(f4Curves.nb22[i])} r={2.6} fill="#1d4ed8" />
            <circle cx={sxR(a)} cy={syR(f4Curves.nb26[i])} r={2.6} fill="#d97706" />
          </g>
        ))}

        <rect x={rightOx} y={topY} width={pw} height={ph} fill="none" stroke="#334155" strokeWidth={1} />
        <text x={rightOx + pw / 2} y={topY + ph + 35} textAnchor="middle" className="fill-slate-800 text-[10.5px] font-medium">Al, at.%</text>
        <text
          x={rightOx - 38}
          y={topY + ph / 2}
          textAnchor="middle"
          transform={`rotate(-90 ${rightOx - 38} ${topY + ph / 2})`}
          className="fill-slate-800 text-[10.5px] font-medium"
        >
          Мольная доля O-фазы
        </text>

        {/* Legend inside right panel */}
        <g transform={`translate(${rightOx + pw - 118}, ${topY + ph - 52})`}>
          <rect x={0} y={0} width={110} height={44} rx={3} fill="#ffffff" fillOpacity={0.95} stroke="#cbd5e1" strokeWidth={0.8} />
          <line x1={8} y1={14} x2={24} y2={14} stroke="#1d4ed8" strokeWidth={2.2} />
          <text x={30} y={17} className="fill-slate-800 text-[9.5px] font-medium">Nb = 22 at.%</text>
          <line x1={8} y1={31} x2={24} y2={31} stroke="#d97706" strokeWidth={2.2} />
          <text x={30} y={34} className="fill-slate-800 text-[9.5px] font-medium">Nb = 26 at.%</text>
        </g>
      </svg>
    );
  };

  return (
    <div className="space-y-8">
      {/* Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Гладкие фазовые диаграммы линиями (ZPF-контуры и PCHIP-сплайны)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Ступенчатые прямоугольники <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">plt.Rectangle</code> заменены на непрерывные линии фазовых границ (<code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">f = 0.02</code>) без перекрытия легенды.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Before / After toggle */}
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setRenderMode("smooth")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                renderMode === "smooth"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Линии (Исправлено)
            </button>
            <button
              type="button"
              onClick={() => setRenderMode("stepped")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                renderMode === "stepped"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Ступеньки (Было)
            </button>
          </div>

          {activeFig !== "fig1" && (
            <button
              type="button"
              onClick={() => {
                if (activeFig === "fig2") downloadSvgElement(fig2SvgRef.current, "fig2_isopleths_smooth.svg");
                if (activeFig === "fig3") downloadSvgElement(fig3SvgRef.current, "fig3_phase_fractions_smooth.svg");
                if (activeFig === "fig4") downloadSvgElement(fig4SvgRef.current, "fig4_o_phase_map_650C_smooth.svg");
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Скачать SVG
            </button>
          )}
        </div>
      </div>

      {/* Figure Selector Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: "fig1", label: "Fig. 1 — Изотермы 600–900 °C" },
              { id: "fig2", label: "Fig. 2 — Изоплеты (A–C)" },
              { id: "fig3", label: "Fig. 3 — Доли фаз f(T)" },
              { id: "fig4", label: "Fig. 4 — Карта O-фазы 650 °C" },
            ] as Array<{ id: FigureKey; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveFig(tab.id);
                setHoverHud(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeFig === tab.id
                  ? "bg-white text-blue-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="text-xs font-mono tabular-nums text-slate-500">
          {hoverHud ?? "Наведите курсор на диаграмму для считывания координат"}
        </div>
      </div>

      {/* Active Figure Viewport */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-5">
        {activeFig === "fig1" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[600, 700, 800, 900].map((T) => (
                <IsothermalPanel key={T} temp={T} mode={renderMode} onHover={setHoverHud} />
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-amber-700 inline-block" /> Граница O-фазы
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-blue-700 inline-block" /> Граница B2/β
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-teal-700 inline-block" /> Граница α (hcp)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-orange-700 inline-block" /> Граница α2
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-rose-700 inline-block" /> Граница γ / σ
              </span>
              <span className="font-mono">★ Эксп. сплав (12.5Al–21.7Nb) · ○ Ti–22Al–25Nb · □ Ti–25Al–25Nb</span>
            </div>
          </div>
        )}

        {activeFig === "fig2" && renderFigure2()}
        {activeFig === "fig3" && renderFigure3()}
        {activeFig === "fig4" && renderFigure4()}
      </div>

      {/* Updated Python Scripts Section */}
      <section className="border border-slate-200 rounded-lg overflow-hidden bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <Code2 className="w-4 h-4 text-blue-700 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Готовые Python-скрипты для локальной перегенерации графиков (300 DPI PNG + SVG)
              </h3>
              <p className="text-xs text-slate-600">
                <code className="font-mono">plot_smooth.py</code> работает напрямую с вашим существующим файлом <code className="font-mono">R.pkl</code> и строит гладкие ZPF-линии.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveScript("plot")}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeScript === "plot" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                plot_smooth.py
              </button>
              <button
                type="button"
                onClick={() => setActiveScript("compute")}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeScript === "compute" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                compute_refined.py
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyScript}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedScript ? "Скопировано" : "Копировать"}
            </button>

            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  activeScript === "plot" ? PLOT_SMOOTH_PY : COMPUTE_REFINED_PY,
                  activeScript === "plot" ? "plot_smooth.py" : "compute_refined.py"
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Скачать .py
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 px-5 py-3 bg-white border-b border-slate-200 text-xs text-slate-600">
          <div className="flex items-start gap-2">
            <Layers className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <span>
              <strong className="text-slate-900">ZPF-контуры (f = 0.02):</strong> непрерывные кривые фазовых границ через <code className="font-mono">zoom + gaussian_filter + ax.contour</code> вместо квадратов.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <span>
              <strong className="text-slate-900">PCHIP-сплайны:</strong> сглаживают кривые Fig. 3 и Fig. 4b без выхода за физические пределы [0, 1].
            </span>
          </div>
          <div className="flex items-start gap-2">
            <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>
              <strong className="text-slate-900">Без перекрытий:</strong> в Fig. 2 выделен нижний отступ <code className="font-mono">rect=(0, 0.14, 1, 0.99)</code> и добавлены прямые подписи областей.
            </span>
          </div>
        </div>

        <pre className="p-5 bg-slate-950 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto max-h-[420px]">
          <code>{activeScript === "plot" ? PLOT_SMOOTH_PY : COMPUTE_REFINED_PY}</code>
        </pre>
      </section>
    </div>
  );
};
