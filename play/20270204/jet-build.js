// A small builder for the place STRAIGHT UP is flown in: boxes, tubes and flat shapes are put into one mesh, each point with its colour and what it is made of.
// Local axes of a frame: x ahead along the course, y up, z to the RIGHT (so u, metres to the left of the course, is -z).
import * as THREE from 'three';

export const KIND = Object.freeze({ paint: 0, glass: 1, light: 2, deck: 3, grass: 4 });
const c3 = (color) => { const c = new THREE.Color(color); return [c.r, c.g, c.b]; };
// The world's own way of writing a place on the course into three's axes.
export const toWorld = ({ x, y, z }) => new THREE.Vector3(x, z, -y);
export const frameAt = (x, y, z, heading) => new THREE.Matrix4().makeRotationY(heading).setPosition(x, y, z);

export function createBuild() {
  const P = [], N = [], C = [], U = [], K = [], I = []; let m = new THREE.Matrix4(), turn = new THREE.Matrix3(); const v = new THREE.Vector3(), n = new THREE.Vector3();
  const put = (x, y, z, nx, ny, nz, color, uu, uv, kind) => { v.set(x, y, z).applyMatrix4(m); n.set(nx, ny, nz).applyMatrix3(turn).normalize(); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(...color); U.push(uu, uv); K.push(kind); return P.length / 3 - 1; };
  const self = {
    at(matrix) { m = matrix || new THREE.Matrix4(); turn = new THREE.Matrix3().getNormalMatrix(m); return self; },
    // four corners, counter-clockwise as seen; uv in metres
    quad(a, b, c, d, color, kind = 0, uv = null) {
      const col = c3(color), e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], w = Math.hypot(...e), h = Math.hypot(...f), t = uv || [[0, 0], [w, 0], [w, h], [0, h]];
      const k = [a, b, c, d].map((p, i) => put(...p, ...q, col, ...t[i], kind)); I.push(k[0], k[1], k[2], k[0], k[2], k[3]); return self;
    },
    // a box from (x0, y0, z0) to (x1, y1, z1); edge: a chamfer that catches the light, m; faces: what each side is made of, else kind; skip: 'xXyYzZ' sides left out (small: the low one)
    box([x0, x1], [y0, y1], [z0, z1], color, kind = 0, { edge = 0, faces = {}, colors = {}, skip = '' } = {}) {
      const e = edge, side = (name, a, b, c, d, uv) => { if (!skip.includes(name)) self.quad(a, b, c, d, colors[name] ?? color, faces[name] ?? kind, uv); };
      const [X0, X1, Y0, Y1, Z0, Z1] = [x0 + e, x1 - e, y0 + e, y1 - e, z0 + e, z1 - e];
      side('X', [x1, Y0, Z1], [x1, Y0, Z0], [x1, Y1, Z0], [x1, Y1, Z1], [[-Z1, Y0], [-Z0, Y0], [-Z0, Y1], [-Z1, Y1]]); side('x', [x0, Y0, Z0], [x0, Y0, Z1], [x0, Y1, Z1], [x0, Y1, Z0], [[Z0, Y0], [Z1, Y0], [Z1, Y1], [Z0, Y1]]);
      side('Z', [X0, Y0, z1], [X1, Y0, z1], [X1, Y1, z1], [X0, Y1, z1], [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]]); side('z', [X1, Y0, z0], [X0, Y0, z0], [X0, Y1, z0], [X1, Y1, z0], [[-X1, Y0], [-X0, Y0], [-X0, Y1], [-X1, Y1]]);
      side('Y', [X0, y1, Z1], [X1, y1, Z1], [X1, y1, Z0], [X0, y1, Z0], [[X0, -Z1], [X1, -Z1], [X1, -Z0], [X0, -Z0]]); side('y', [X0, y0, Z0], [X1, y0, Z0], [X1, y0, Z1], [X0, y0, Z1], [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]]);
      if (e) { const q = (a, b, c, d) => self.quad(a, b, c, d, color, kind === 1 ? 0 : kind); // twelve edges
        q([X0, y1, Z0], [X1, y1, Z0], [X1, Y1, z0], [X0, Y1, z0]); q([X1, y1, Z1], [X0, y1, Z1], [X0, Y1, z1], [X1, Y1, z1]); q([x0, Y1, Z0], [x0, Y1, Z1], [X0, y1, Z1], [X0, y1, Z0]); q([X1, y1, Z0], [X1, y1, Z1], [x1, Y1, Z1], [x1, Y1, Z0]);
        q([x1, Y0, Z1], [x1, Y1, Z1], [X1, Y1, z1], [X1, Y0, z1]); q([x1, Y1, Z0], [x1, Y0, Z0], [X1, Y0, z0], [X1, Y1, z0]); q([x0, Y0, Z0], [x0, Y1, Z0], [X0, Y1, z0], [X0, Y0, z0]); q([x0, Y1, Z1], [x0, Y0, Z1], [X0, Y0, z1], [X0, Y1, z1]);
        if (!skip.includes('y')) { q([X1, y0, Z0], [X0, y0, Z0], [X0, Y0, z0], [X1, Y0, z0]); q([X0, y0, Z1], [X1, y0, Z1], [X1, Y0, z1], [X0, Y0, z1]); q([X0, y0, Z0], [X0, y0, Z1], [x0, Y0, Z1], [x0, Y0, Z0]); q([X1, y0, Z1], [X1, y0, Z0], [x1, Y0, Z0], [x1, Y0, Z1]); } }
      return self;
    },
    // a round bar through points [x, y, z, radius]; colors: one, or a function of the share along it
    tube(points, color, { sides = 10, kind = 0, caps = true } = {}) {
      const q = points.map((p) => new THREE.Vector3(...p.slice(0, 3))), ref = new THREE.Vector3(); let long = 0; const rows = q.map((p, i) => {
        const way = q[Math.min(i + 1, q.length - 1)].clone().sub(q[Math.max(0, i - 1)]).normalize(); if (!i) ref.set(0.37, 0.12, 0.91).cross(way).normalize(); const a = ref.clone().addScaledVector(way, -ref.dot(way)).normalize(); ref.copy(a); const b = way.clone().cross(a); if (i) long += p.distanceTo(q[i - 1]); const r = points[i][3], slope = i ? (points[i - 1][3] - r) / Math.max(1e-6, p.distanceTo(q[i - 1])) : (points[0][3] - points[1][3]) / Math.max(1e-6, q[1].distanceTo(q[0])), col = c3(typeof color === 'function' ? color(i / (q.length - 1)) : color);
        return Array.from({ length: sides + 1 }, (_, k) => { const t = k / sides * 2 * Math.PI, x = Math.cos(t), y = Math.sin(t), d = a.clone().multiplyScalar(x).addScaledVector(b, y); return put(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r, d.x + way.x * slope, d.y + way.y * slope, d.z + way.z * slope, col, t * r, long, kind); }); });
      for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < sides; k++) I.push(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i][k], rows[i + 1][k + 1], rows[i + 1][k]);
      if (caps) for (const [i, s] of [[0, -1], [q.length - 1, 1]]) { const way = q[Math.min(i + 1, q.length - 1)].clone().sub(q[Math.max(0, i - 1)]).normalize().multiplyScalar(s), col = c3(typeof color === 'function' ? color(i ? 1 : 0) : color), p = q[i], hub = put(p.x, p.y, p.z, way.x, way.y, way.z, col, 0, 0, kind), rim = rows[i].map((k) => { v.set(P[3 * k], P[3 * k + 1], P[3 * k + 2]).applyMatrix4(m.clone().invert()); return put(v.x, v.y, v.z, way.x, way.y, way.z, col, 0, 0, kind); }); for (let k = 0; k < sides; k++) s > 0 ? I.push(hub, rim[k], rim[k + 1]) : I.push(hub, rim[k + 1], rim[k]); }
      return self;
    },
    // a flat shape lying at height y: points [x, z], counter-clockwise from above or not
    flat(points, y, color, kind = 3) { const shape = points.map(([x, z]) => new THREE.Vector2(x, z)); if (THREE.ShapeUtils.area(shape) < 0) shape.reverse(); const col = c3(color), ids = shape.map((p) => put(p.x, y, p.y, 0, 1, 0, col, p.x, p.y, kind)); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(shape, [])) I.push(ids[a], ids[c], ids[b]); return self; },
    disc(x, z, y, r0, r1, color, kind = 3, sides = 48) { const col = c3(color), row = (r) => Array.from({ length: sides + 1 }, (_, k) => { const t = k / sides * 2 * Math.PI; return put(x + r * Math.cos(t), y, z + r * Math.sin(t), 0, 1, 0, col, x + r * Math.cos(t), z + r * Math.sin(t), kind); }), a = row(r0), b = row(r1); for (let k = 0; k < sides; k++) I.push(a[k], b[k + 1], b[k], a[k], a[k + 1], b[k + 1]); return self; },
    // a chevron on the ground that points ahead: its tip at x, its arms `half` wide to both sides
    chevron(x, y, half, thick, color, { slope = 0.42, kind = 3, z = 0 } = {}) { return self.flat([[x, z], [x - half * slope, z + half], [x - half * slope - thick, z + half], [x - thick, z], [x - half * slope - thick, z - half], [x - half * slope, z - half]], y, color, kind); },
    point: put, index: I,
    get faces() { return I.length / 3; },
    geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); g.computeBoundingSphere(); g.computeBoundingBox(); return g; },
  };
  return self;
}

// Whatever stands between the eye and the aircraft goes thin, dot by dot, so that nothing ever hides it. uMe: the aircraft; uClear: 0 off, 1 on; uNear: how far round the eye itself things go thin (1: 2.7 m), whatever stands there.
export const seeing = { uMe: { value: new THREE.Vector3() }, uClear: { value: 0 }, uPlain: { value: 0 }, uNear: { value: 1 } }; // uPlain: 1 while the water's mirror is drawn: colours without their fine drawing
export function seeThrough(shader) {
  Object.assign(shader.uniforms, seeing);
  shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vSee;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\n\tvSee = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `varying vec3 vSee; uniform vec3 uMe; uniform float uClear, uPlain, uNear;
float dots(vec2 p) { return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715)))); }
void main() { if (uClear > 0.0) { vec3 way = uMe - cameraPosition, to = vSee - cameraPosition; float l = length(way), k = dot(to, way / l), r = length(to - way / l * k); float hide = uClear * max(smoothstep(l - 0.5, l - 1.8, k) * step(0.0, k) * (1.0 - smoothstep(0.9, 1.9, r * l / max(k, 0.6))), 1.0 - smoothstep(1.5 * uNear, 2.7 * uNear, length(to))); if (hide > dots(gl_FragCoord.xy) * 0.98 + 0.01) discard; }`);
}
