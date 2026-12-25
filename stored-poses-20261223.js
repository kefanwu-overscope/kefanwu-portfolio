// Stored poses, added on 2026-12-23: movements of soft parts (the carbon seat's cloth and bag film) that were worked out offline and are read
// back here. One time always gives the same shape, whatever was shown before: there is no simulation in the page and nothing to run up to a time.
//
// A package's manifest carries `storedPoses: { url, sha256, byteLength, pieces }` beside its geometry. Each piece names the node it moves (`node`)
// and holds a few control nets ("keys", with `times` in seconds) of one smooth sheet over the node's own flat coordinates (its uv, in mm). A net is
// (nu + 2) x (nv + 2) points of a uniform cubic B-spline; between keys every point follows a cubic through its neighbours in time.
//   const stored = await loadStoredPoses(manifest, manifestUrl, { signal });
//   const cloth = stored.bind('main', mesh);      // the mesh's own geometry: position and normal are written from now on
//   cloth.set(seconds);                           // 0 to cloth.duration, any order; returns false when nothing changed
//   stored.relief('film');                        // a piece's fine relief, if it has one: { data, width, height, low, step, unit } (heights, not moved here)
// No three.js import; needs a geometry whose uv, position and normal are plain float arrays that no other mesh shares.

const share = (t) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6];
const slope = (t) => [-((1 - t) ** 2) / 2, (3 * t ** 2 - 4 * t) / 2, (-3 * t ** 2 + 2 * t + 1) / 2, t ** 2 / 2];

// Whole numbers written as differences from the number `stride` places before, low bytes first and then high bytes.
function whole(bytes, offset, count, stride) {
  const out = new Int32Array(count);
  for (let i = 0; i < count; i++) {
    const raw = bytes[offset + i] | (bytes[offset + count + i] << 8);
    out[i] = ((raw + (i >= stride ? out[i - stride] : 0)) << 16) >> 16;
  }
  return out;
}

// The keys that make the shape at time t and their shares.
export function keyShares(times, t) {
  const n = times.length, at = Math.min(Math.max(t, times[0]), times[n - 1]);
  let k = 0;
  while (k < n - 2 && at >= times[k + 1]) k++;
  const h = times[k + 1] - times[k], s = (at - times[k]) / h, shares = new Map();
  const add = (i, w) => shares.set(i, (shares.get(i) || 0) + w);
  add(k, (1 + 2 * s) * (1 - s) ** 2);
  add(k + 1, s * s * (3 - 2 * s));
  for (const [i, w] of [[k, s * (1 - s) ** 2 * h], [k + 1, s * s * (s - 1) * h]]) {
    if (i <= 0 || i >= n - 1) continue;
    const a = times[i] - times[i - 1], b = times[i + 1] - times[i];
    add(i - 1, -w * b / (a * (a + b)));
    add(i, w * (b - a) / (a * b));
    add(i + 1, w * a / (b * (a + b)));
  }
  return shares;
}

// For every place in uv: its 16 net points and their shares (value, slope along u, slope along v).
function places(uv, { low, step, size: [nu, nv] }) {
  const n = uv.length / 2, first = new Uint32Array(n), value = new Float32Array(16 * n), along = new Float32Array(16 * n), across = new Float32Array(16 * n);
  for (let p = 0; p < n; p++) {
    const a = (uv[2 * p] - low[0]) / step, b = (uv[2 * p + 1] - low[1]) / step;
    const i = Math.min(Math.max(Math.floor(a), 0), nu - 2), j = Math.min(Math.max(Math.floor(b), 0), nv - 2);
    const A = share(a - i), B = share(b - j), dA = slope(a - i), dB = slope(b - j);
    first[p] = j * (nu + 2) + i;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const k = 16 * p + 4 * y + x;
      value[k] = A[x] * B[y]; along[k] = dA[x] * B[y] / step; across[k] = A[x] * dB[y] / step;
    }
  }
  return { first, value, along, across, row: nu + 2, count: n };
}

export function readStoredPoses(description, bytes) {
  const pieces = new Map();
  for (const [name, piece] of Object.entries(description.pieces)) {
    const points = (piece.size[0] + 2) * (piece.size[1] + 2), keys = [];
    for (let k = 0; k < piece.times.length; k++) {
      const difference = whole(bytes, piece.byteOffset + k * points * 6, points * 3, 3), net = new Float64Array(points * 3), before = keys[k - 1];
      for (let i = 0; i < net.length; i++) net[i] = (before ? before[i] : 0) + difference[i] * piece.steps[k];
      keys.push(net);
    }
    let relief = null;
    if (piece.relief) {
      const { size: [width, height], byteOffset, ...rest } = piece.relief, data = bytes.slice(byteOffset, byteOffset + width * height);
      for (let i = width; i < data.length; i++) data[i] = (data[i] + data[i - width]) & 255;
      relief = { data, width, height, ...rest };
    }
    pieces.set(name, { ...piece, keys, relief, points });
  }

  function bind(name, mesh) {
    const piece = pieces.get(name);
    if (!piece) throw new Error(`No stored poses called ${name}`);
    const { position, normal, uv } = mesh.geometry.attributes, at = places(uv.array, piece), side = piece.side || 1, net = new Float64Array(piece.points * 3), scale = description.unitsPerMillimetre;
    let shown = null;
    function set(seconds) {
      const key = Math.min(Math.max(seconds, piece.times[0]), piece.times.at(-1));
      if (key === shown) return false;
      shown = key;
      net.fill(0);
      for (const [k, w] of keyShares(piece.times, seconds)) { const from = piece.keys[k]; for (let i = 0; i < net.length; i++) net[i] += w * from[i]; }
      const P = position.array, N = normal.array;
      for (let p = 0; p < at.count; p++) {
        let x = 0, y = 0, z = 0, ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0;
        for (let r = 0, k = 16 * p; r < 4; r++) for (let c = 0, q = 3 * (at.first[p] + r * at.row); c < 4; c++, k++, q += 3) {
          const X = net[q], Y = net[q + 1], Z = net[q + 2], v = at.value[k], a = at.along[k], b = at.across[k];
          x += v * X; y += v * Y; z += v * Z; ax += a * X; ay += a * Y; az += a * Z; bx += b * X; by += b * Y; bz += b * Z;
        }
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = side * Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        P[3 * p] = x * scale; P[3 * p + 1] = y * scale; P[3 * p + 2] = z * scale; N[3 * p] = nx; N[3 * p + 1] = ny; N[3 * p + 2] = nz;
      }
      position.needsUpdate = true; normal.needsUpdate = true;
      return true;
    }
    mesh.frustumCulled = false;
    return { name, mesh, duration: piece.times.at(-1), times: piece.times, set };
  }
  return { names: [...pieces.keys()], node: (name) => pieces.get(name).node, relief: (name) => pieces.get(name).relief, bind };
}

export async function loadStoredPoses(manifest, manifestUrl, { signal } = {}) {
  const description = manifest.storedPoses, response = await fetch(new URL(description.url, new URL(manifestUrl, location.href)), { signal });
  if (!response.ok) throw new Error(`Stored poses: HTTP ${response.status}`);
  let bytes = new Uint8Array(await response.arrayBuffer());
  // (a server that names the encoding has already undone it)
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  if (bytes.byteLength !== description.byteLength) throw new Error('Stored poses: wrong length');
  return readStoredPoses(description, bytes);
}
