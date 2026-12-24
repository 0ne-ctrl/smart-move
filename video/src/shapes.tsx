// ============================================================
// FORME DI MATERIAL 3 EXPRESSIVE: biscotti, trifoglio, sole e scoppio, con le misure ufficiali di Google
// (MaterialShapes.kt di Jetpack Compose). Tutte hanno punte e rientranze alternate attorno al centro e angoli arrotondati:
// qui si calcola il contorno e lo si salva come "distanza dal centro a ogni grado", così una forma può trasformarsi in un'altra.
// ============================================================
import { interpolate } from 'remotion';

type Pt = [number, number];
const rad = (deg: number) => deg * Math.PI / 180;

// n punte; per punte e rientranze: distanza dal centro e raggio dell'angolo
const contour = (n: number, [rOut, cOut]: Pt, [rIn, cIn]: Pt): number[] => {
  const half = 180 / n; // gradi tra una punta e la rientranza accanto
  const vertex = (i: number): Pt => { const r = i % 2 ? rIn : rOut; return [r * Math.cos(rad(i * half)), r * Math.sin(rad(i * half))]; };
  const toward = ([ax, ay]: Pt, [bx, by]: Pt): Pt => { const d = Math.hypot(bx - ax, by - ay); return [(bx - ax) / d, (by - ay) / d]; };
  const [o, i] = [vertex(0), vertex(1)], side = Math.hypot(o[0] - i[0], o[1] - i[1]);
  // Mezzo angolo di ogni vertice, poi quanto lato mangia l'arrotondamento: se i due angoli non ci stanno si riducono insieme
  const halfAngle = (k: number) => { const v = vertex(k), a = toward(v, vertex(k - 1)), b = toward(v, vertex(k + 1)); return Math.acos(a[0] * b[0] + a[1] * b[1]) / 2; };
  const angles = [halfAngle(2), halfAngle(1)], cuts = [cOut / Math.tan(angles[0]), cIn / Math.tan(angles[1])];
  const fit = Math.min(1, side / (cuts[0] + cuts[1]));
  // Ogni vertice diventa un arco di cerchio, disegnato con 13 punti
  const points: Pt[] = [];
  for (let k = 0; k < 2 * n; k++) {
    const v = vertex(k), a = toward(v, vertex(k - 1)), b = toward(v, vertex(k + 1)), cut = cuts[k % 2] * fit;
    const radius = cut * Math.tan(angles[k % 2]), start: Pt = [v[0] + a[0] * cut, v[1] + a[1] * cut], end: Pt = [v[0] + b[0] * cut, v[1] + b[1] * cut];
    const mid = toward(v, [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]), far = radius / Math.sin(angles[k % 2]);
    const center: Pt = [v[0] + mid[0] * far, v[1] + mid[1] * far];
    for (let s = 0; s <= 12; s++) {
      const dir = toward(center, [start[0] + (end[0] - start[0]) * s / 12, start[1] + (end[1] - start[1]) * s / 12]);
      points.push([center[0] + dir[0] * radius, center[1] + dir[1] * radius]);
    }
  }
  // Dal contorno alla distanza dal centro a ogni grado: il raggio di luce a quell'angolo incontra il lato tra due punti vicini.
  // Si divide per il massimo: ogni forma sta in un cerchio di raggio 1.
  const radii = Array.from({ length: 360 }, (_, deg) => {
    const [dx, dy] = [Math.cos(rad(deg)), Math.sin(rad(deg))];
    return Math.max(...points.map((p, k) => {
      const q = points[(k + 1) % points.length], ex = q[0] - p[0], ey = q[1] - p[1], det = dy * ex - dx * ey;
      if (Math.abs(det) < 1e-9) return 0;
      const along = (dx * p[1] - dy * p[0]) / det; // punto del lato, da 0 (p) a 1 (q)
      return along >= -1e-6 && along <= 1 + 1e-6 ? (p[0] + ex * along) * dx + (p[1] + ey * along) * dy : 0;
    }));
  });
  const max = Math.max(...radii);
  return radii.map(r => r / max);
};

const SHAPES = {
  cookie4: contour(4, [1.042, 0.258], [0.418, 0.233]),
  cookie9: contour(9, [1, 0.5], [0.8, 0.5]),
  cookie12: contour(12, [1, 0.5], [0.8, 0.5]),
  sunny: contour(8, [1, 0.15], [0.8, 0.15]),
  verySunny: contour(8, [0.58, 0.085], [0.371, 0.085]),
  softBurst: contour(10, [0.55, 0.053], [0.379, 0.053]),
};
export type ShapeName = keyof typeof SHAPES;

// Forma piena centrata in (x, y), di raggio r. to + p (0–1): trasformazione verso un'altra forma
export const Shape: React.FC<{ name: ShapeName; to?: ShapeName; p?: number; x: number; y: number; r: number; turn?: number; color: string }> =
  ({ name, to = name, p = 0, x, y, r, turn = 0, color }) => {
    const d = SHAPES[name].map((from, deg) => {
      const radius = interpolate(p, [0, 1], [from, SHAPES[to][deg]]);
      return `${(radius * Math.cos(rad(deg))).toFixed(4)} ${(radius * Math.sin(rad(deg))).toFixed(4)}`;
    }).join('L');
    return (
      <svg viewBox="-1 -1 2 2" width={2 * r} height={2 * r} style={{ position: 'absolute', left: x - r, top: y - r, overflow: 'visible', rotate: `${turn}deg` }}>
        <path d={`M${d}Z`} style={{ fill: color }} />
      </svg>
    );
  };
