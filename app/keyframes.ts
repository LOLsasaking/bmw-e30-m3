import data from "./animation-data.json";

export type RGBA = { r: number; g: number; b: number; a?: number };

export type Keyframe = {
  p: number; // position 0..1 along the scroll timeline
  v: number | string | RGBA;
  handles?: [number, number, number, number];
  cr?: boolean; // connectedRight — when false the value holds until the next key
};

type TrackMap = Record<string, Record<string, Keyframe[]>>;

export const TRACKS = (data as unknown as { tracks: TrackMap }).tracks;
export const OBJECTS = (data as unknown as { objects: Record<string, Record<string, unknown>> }).objects;

// Theatre.js segment easing: cubic-bezier(prev.handles[2], prev.handles[3], next.handles[0], next.handles[1])
function bezierY(x: number, x1: number, y1: number, x2: number, y2: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  // Newton-Raphson solve for t where bezierX(t) = x
  let t = x;
  for (let i = 0; i < 8; i++) {
    const mt = 1 - t;
    const bx = 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t;
    const dx = 3 * mt * mt * x1 + 6 * mt * t * (x2 - x1) + 3 * t * t * (1 - x2);
    if (Math.abs(dx) < 1e-6) break;
    t -= (bx - x) / dx;
    t = Math.min(1, Math.max(0, t));
  }
  const mt = 1 - t;
  return 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t;
}

export function sampleNumber(kfs: Keyframe[] | undefined, pos: number, fallback: number): number {
  if (!kfs || kfs.length === 0) return fallback;
  if (pos <= kfs[0].p) return kfs[0].v as number;
  if (pos >= kfs[kfs.length - 1].p) return kfs[kfs.length - 1].v as number;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (pos >= a.p && pos <= b.p) {
      if (a.cr === false) return a.v as number;
      const t = (pos - a.p) / (b.p - a.p);
      const ah = a.handles ?? [0.5, 1, 0.5, 0];
      const bh = b.handles ?? [0.5, 1, 0.5, 0];
      const e = bezierY(t, ah[2], ah[3], bh[0], bh[1]);
      return (a.v as number) + ((b.v as number) - (a.v as number)) * e;
    }
  }
  return fallback;
}

function toRGB(v: Keyframe["v"]): RGBA {
  if (typeof v === "object" && v !== null) return v as RGBA;
  if (typeof v === "string") {
    const n = parseInt(v.replace("#", ""), 16);
    return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
  }
  return { r: 0, g: 0, b: 0 };
}

export function sampleColor(kfs: Keyframe[] | undefined, pos: number, fallback: RGBA): RGBA {
  if (!kfs || kfs.length === 0) return fallback;
  if (pos <= kfs[0].p) return toRGB(kfs[0].v);
  if (pos >= kfs[kfs.length - 1].p) return toRGB(kfs[kfs.length - 1].v);
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (pos >= a.p && pos <= b.p) {
      const ca = toRGB(a.v);
      if (a.cr === false) return ca;
      const cb = toRGB(b.v);
      const t = (pos - a.p) / (b.p - a.p);
      const ah = a.handles ?? [0.5, 1, 0.5, 0];
      const bh = b.handles ?? [0.5, 1, 0.5, 0];
      const e = bezierY(t, ah[2], ah[3], bh[0], bh[1]);
      return { r: ca.r + (cb.r - ca.r) * e, g: ca.g + (cb.g - ca.g) * e, b: ca.b + (cb.b - ca.b) * e };
    }
  }
  return fallback;
}

export function track(objKey: string, prop: string): Keyframe[] | undefined {
  return TRACKS[objKey]?.[prop];
}
