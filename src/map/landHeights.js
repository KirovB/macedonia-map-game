// Reads the real terrain heights that tools/bake_map.py stored in geo.js.
import { lonLatToWorld } from '../data/regions.js';
import { LAND_BOUNDS, AROUND_BOUNDS, LAND_HEIGHTS, AROUND_HEIGHTS } from '../data/geo.js';

function decode({ nx, ny, max, data }) {
  const bin = atob(data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const d = new Uint16Array(bytes.buffer);
  const h = new Float32Array(nx * ny);
  for (let y = 0; y < ny; y++) {
    let v = 0;
    for (let x = 0; x < nx; x++) {
      v = (v + d[y * nx + x]) & 0xffff;
      h[y * nx + x] = (v / 65535) * max;
    }
  }
  return { nx, ny, h };
}

function grid(bounds, packed) {
  const { nx, ny, h } = decode(packed);
  const [w, s, e, n] = bounds;
  const at = (lon, lat) => {
    const u = Math.max(0, Math.min(nx - 1.001, ((lon - w) / (e - w)) * (nx - 1)));
    const v = Math.max(0, Math.min(ny - 1.001, ((n - lat) / (n - s)) * (ny - 1)));
    const x = Math.floor(u), y = Math.floor(v), fx = u - x, fy = v - y, i = y * nx + x;
    return (h[i] * (1 - fx) + h[i + 1] * fx) * (1 - fy) + (h[i + nx] * (1 - fx) + h[i + nx + 1] * fx) * fy;
  };
  return { nx, ny, h, bounds, at };
}

export const land = grid(LAND_BOUNDS, LAND_HEIGHTS);
export const around = grid(AROUND_BOUNDS, AROUND_HEIGHTS);

/** World-space vertex data for a height grid. */
export function gridGeometryData(g, heightFn = (h) => h) {
  const [w, s, e, n] = g.bounds;
  const pos = new Float32Array(g.nx * g.ny * 3);
  const uv = new Float32Array(g.nx * g.ny * 2);
  const idx = new Uint32Array((g.nx - 1) * (g.ny - 1) * 6);
  let k = 0;
  for (let y = 0; y < g.ny; y++) {
    for (let x = 0; x < g.nx; x++) {
      const i = y * g.nx + x;
      const u = x / (g.nx - 1), v = y / (g.ny - 1);
      const p = lonLatToWorld(w + u * (e - w), n - v * (n - s));
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = heightFn(g.h[i], p.x, p.z);
      pos[i * 3 + 2] = p.z;
      uv[i * 2] = u;
      uv[i * 2 + 1] = 1 - v;
      if (x < g.nx - 1 && y < g.ny - 1) {
        idx[k++] = i; idx[k++] = i + g.nx; idx[k++] = i + 1;
        idx[k++] = i + 1; idx[k++] = i + g.nx; idx[k++] = i + g.nx + 1;
      }
    }
  }
  return { pos, uv, idx };
}
