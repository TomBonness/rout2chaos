export interface BifurcationPoint {
  n: number;
  r: number;
  period: number;
}

export interface BifurcationSweep {
  rValues: number[];
  columns: number[][];
}

export const BIFURCATION_POINTS: BifurcationPoint[] = [
  { n: 1, r: 3.2360679, period: 2 },
  { n: 2, r: 3.4985616, period: 4 },
  { n: 3, r: 3.5546408, period: 8 },
  { n: 4, r: 3.5666673, period: 16 },
  { n: 5, r: 3.5692435, period: 32 },
];

export const R_INF = 3.569945672;
export const DELTA = 4.669201609102990;
export const DELTA_CF = [4, 1, 2, 43, 2, 163, 2, 3, 1, 1, 2, 5];
export const PERIOD_3_WINDOW_OPEN = 3.8284;
export const PERIOD_3_WINDOW_CLOSE = 3.8565;

export function f(x: number, r: number): number {
  return r * x * (1 - x);
}

export function iterate(x0: number, r: number, n: number): number {
  let x = x0;

  for (let i = 0; i < n; i++) {
    x = f(x, r);
    if (!Number.isFinite(x)) return NaN;
  }

  return x;
}

export function orbit(x0: number, r: number, transient: number, plot: number): number[] {
  let x = x0;

  for (let i = 0; i < transient; i++) {
    x = f(x, r);
    if (!Number.isFinite(x)) {
      const escaped = new Float32Array(plot);
      escaped.fill(NaN);
      return Array.from(escaped);
    }
  }

  const values = new Float32Array(plot);
  for (let i = 0; i < plot; i++) {
    x = f(x, r);
    values[i] = Number.isFinite(x) ? x : NaN;
  }

  return Array.from(values);
}

export function bifurcationSweep(
  rMin: number,
  rMax: number,
  rBins: number,
  transient: number,
  plot: number,
  x0: number
): BifurcationSweep {
  const bins = Math.max(1, Math.floor(rBins));
  const rValues = new Array<number>(bins);
  const columns = new Array<number[]>(bins);
  const span = rMax - rMin;
  const denominator = bins > 1 ? bins - 1 : 1;

  for (let i = 0; i < bins; i++) {
    const r = rMin + (span * i) / denominator;
    rValues[i] = r;

    const column = orbit(x0, r, transient, plot);
    columns[i] = Number.isFinite(column[0]) ? column : [];
  }

  return { rValues, columns };
}

export function feigenbaumRatios(points: { r: number }[]): number[] {
  const ratios: number[] = [];

  for (let k = 2; k < points.length; k++) {
    const previousGap = points[k - 1].r - points[k - 2].r;
    const currentGap = points[k].r - points[k - 1].r;
    ratios.push(previousGap / currentGap);
  }

  return ratios;
}

export function detectPeriod(values: number[], tol = 1e-4): number {
  const length = values.length;
  if (length < 4) return 0;

  const start = Math.floor(length / 2);
  const maxPeriod = Math.min(32, Math.floor((length - start) / 2));

  for (let k = 1; k <= maxPeriod; k++) {
    let matches = true;

    for (let i = start; i + k < length; i++) {
      const a = values[i];
      const b = values[i + k];
      if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a - b) > tol) {
        matches = false;
        break;
      }
    }

    if (matches) return k;
  }

  return 0;
}
