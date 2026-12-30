// The sky and the far shore of STRAIGHT UP, drawn once by a shader of our own (no photograph): cumulus clouds, green hills in haze, open sea between them.
// Written as one wide picture: across: the way round (0 to 360 degrees, from +x towards +z), up: elevation = 90 degrees x t^1.6, t from 0 (horizon) to 1.
// The colours are linear light / GAIN, kept as sRGB. play/20270119/jet-air.js reads it the same way.
//   node jet-sky-bake.cjs <out.png> [width] [height]      then: ffmpeg -i out.png -c:v libwebp -quality 86 sky.webp
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), fs = require('node:fs');
const [out, W = '6144', H = '1024'] = process.argv.slice(2);
const FRAG = `#version 300 es
precision highp float; precision highp int; out vec4 o; uniform vec2 uSize; uniform vec2 uOff;
const float PI = 3.14159265; const vec3 SUN = normalize(vec3(0.42 * 0.866, 0.5, -0.9075 * 0.866)); const float GAIN = 1.6;
float h1(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h2(i), h2(i + vec2(1,0)), f.x), mix(h2(i + vec2(0,1)), h2(i + vec2(1,1)), f.x), f.y); }
float worley(vec3 p) { vec3 i = floor(p), f = fract(p); float d = 1.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(x, y, z), r = g + h3(i + g) - f; d = min(d, dot(r, r)); } return 1.0 - sqrt(d); }
float fbm3(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
float billow(vec3 p) { return 0.6 * worley(p) + 0.27 * worley(p * 2.1 + 3.0) + 0.13 * worley(p * 4.3 + 9.0); }
// ---- clouds: flat below, piled up above ----
const float LOW = 1050.0, TOP = 2900.0;
float cloud(vec3 p, bool fine) {
  float t = (p.y - LOW) / (TOP - LOW); if (t < 0.0 || t > 1.0) return 0.0;
  float where = n2(p.xz / 5200.0 + 3.7) * 0.62 + n2(p.xz / 2300.0 + 11.0) * 0.38; float cover = smoothstep(0.50, 0.76, where) * smoothstep(2600.0, 5200.0, length(p.xz)); if (cover <= 0.0) return 0.0;
  float tall = mix(0.22, 1.0, smoothstep(0.52, 0.80, where)); float shape = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.35 * tall, tall, t));
  float body = billow(p / 900.0 + vec3(0.0, 0.0, 4.0)); float d = body * 1.25 * shape * cover - 0.36 + 0.12 * cover; if (d <= 0.0) return 0.0;
  if (fine) { float e = billow(p / 210.0) * 0.65 + billow(p / 74.0) * 0.35; d -= (1.0 - e) * 0.30 * (1.0 - smoothstep(0.0, 0.5, d)); }
  return clamp(d * 3.2, 0.0, 1.0);
}
vec3 air(vec3 d) { // clear air: deep above, pale and a little warm low, a glow round the sun
  float e = max(d.y, 0.0), s = max(dot(d, SUN), 0.0); vec3 c = mix(vec3(0.60, 0.80, 0.98), vec3(0.085, 0.27, 0.74), 1.0 - exp(-3.1 * e)); c = mix(c, vec3(0.90, 0.95, 1.0), exp(-13.0 * e) * 0.72);
  return c + vec3(1.0, 0.86, 0.62) * (0.20 * pow(s, 8.0) + 0.34 * pow(s, 60.0)); }
vec3 haze(vec3 d) { float s = max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(SUN.x, 0.0, SUN.z))), 0.0); return mix(vec3(0.70, 0.84, 0.98), vec3(1.02, 0.96, 0.86), pow(s, 4.0) * 0.8); }
// ---- land: hills with woods and meadows, cliffs at the water; none towards the sun ----
float ridge(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++) { float n = 1.0 - abs(2.0 * n2(p) - 1.0); s += a * n * n; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 5.3; a *= 0.47; } return s; }
float land(vec2 p) {
  float r = length(p), a = atan(p.y, p.x), open = smoothstep(0.35, 0.75, abs(a + 1.137)); // (the sun stands at -65 degrees)
  float shore = 1050.0 + 900.0 * n2(vec2(cos(a), sin(a)) * 2.6 + 4.0) + 500.0 * n2(vec2(cos(a), sin(a)) * 7.0), rise = smoothstep(0.0, 1.0, (r - shore) / 900.0) * open; float far = smoothstep(5200.0, 9000.0, r);
  return -14.0 + rise * (16.0 + 210.0 * (0.35 * ridge(p / 1700.0 + 2.0) + 0.75 * n2(p / 760.0 + 1.0) * n2(p / 1900.0 + 6.0)) * (0.45 + 0.75 * n2(p / 3000.0))) + far * 620.0 * ridge(p / 5200.0 + 8.0) * (0.35 + 0.65 * open); }
float woods(vec2 p) { return smoothstep(0.40, 0.52, n2(p / 330.0 + 9.0) * 0.6 + n2(p / 120.0) * 0.4 + 0.10 * n2(p / 20.0)); }
vec2 crowns(vec2 p, float size) { vec2 q = p / size, i = floor(q), f = fract(q); float best = 0.0, who = 0.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 g = vec2(x, y); float r = 0.55 + 0.35 * h2(i + g + 7.7); vec2 c = g + vec2(h2(i + g), h2(i + g + 3.3)) * 0.8 + 0.1 - f; float k = 1.0 - dot(c, c) / (r * r); if (k > best) { best = k; who = h2(i + g + 1.9); } } return vec2(sqrt(max(best, 0.0)), who); }
float ground(vec2 p) { float b = land(p); return b + (b > 3.0 ? 11.0 * woods(p) * (0.5 + 0.5 * crowns(p, 15.0).x) : 0.0); }
vec3 view(vec2 px) {
  float a = px.x / uSize.x * 2.0 * PI, t = px.y / uSize.y, e = 0.5 * PI * pow(t, 1.6); vec3 d = vec3(cos(e) * cos(a), sin(e), cos(e) * sin(a)), eye = vec3(0.0, 14.0, 0.0);
  vec3 c = air(d);
  { vec2 q = d.xz / max(d.y + 0.08, 0.05); float s = fbm3(vec3(q * vec2(1.3, 3.4) + 3.0, 0.4)); c = mix(c, vec3(1.02, 1.04, 1.08), 0.42 * smoothstep(0.50, 0.80, s) * smoothstep(0.10, 0.45, d.y)); } // thin high cloud
  if (d.y > 0.006) { // the clouds
    float a0 = (LOW - eye.y) / d.y, a1 = min((TOP - eye.y) / d.y, 42000.0); if (a0 < 42000.0) { const int N = 220; float stepL = (a1 - a0) / float(N), T = 1.0, deep = 0.0; vec3 L = vec3(0.0); float j = h2(px * 1.37); float cosS = dot(d, SUN), phase = mix(0.72, 1.0, 0.5 + 0.5 * cosS) + 0.55 * pow(max(cosS, 0.0), 10.0);
      for (int i = 0; i < N; i++) { float far = a0 + (float(i) + j) * stepL; vec3 p = eye + d * far; float q = cloud(p, true); if (q > 0.0) { float lit = 0.0; for (int k = 1; k <= 7; k++) lit += cloud(p + SUN * (38.0 * float(k) * float(k) * 0.55 + 22.0), k < 4) * (38.0 * (float(k) * 1.1)); float beer = exp(-lit * 0.0044), powder = 1.0 - exp(-q * 5.0), up = clamp((p.y - LOW) / 1500.0, 0.0, 1.0);
            vec3 one = vec3(1.62, 1.52, 1.38) * phase * (0.86 * beer + 0.17 * exp(-lit * 0.0014)) * mix(0.72, 1.0, powder) + mix(vec3(0.60, 0.70, 0.86), vec3(0.80, 0.90, 1.06), up) * 0.66; float dt = exp(-q * stepL * 0.0135); vec3 seen = mix(one, haze(d) * 0.98, 1.0 - exp(-far / 21000.0)); L += T * (1.0 - dt) * seen; T *= dt; if (T < 0.01) break; } }
      c = c * T + L; } }
  { float far = 620.0, was = far; bool hit = false; for (int i = 0; i < 900; i++) { vec3 p = eye + d * far; if (p.y > 1500.0 && d.y > 0.0) break; float g = p.y - ground(p.xz); if (g < 0.0) { hit = true; break; } was = far; far += max(1.4, min(0.24 * g, 0.02 * far)); if (far > 19000.0) break; }
    if (hit) { float lo = was, hi = far; for (int i = 0; i < 9; i++) { float m = 0.5 * (lo + hi); vec3 p = eye + d * m; if (p.y < ground(p.xz)) hi = m; else lo = m; } vec3 p = eye + d * hi; 
      if (p.y > 0.4) { float w = woods(p.xz); vec2 cr = crowns(p.xz, 15.0); float s = 2.2 + hi * 0.0011; vec3 n = normalize(vec3(ground(p.xz - vec2(s, 0)) - ground(p.xz + vec2(s, 0)), 2.0 * s, ground(p.xz - vec2(0, s)) - ground(p.xz + vec2(0, s)))), nb = normalize(vec3(land(p.xz - vec2(30, 0)) - land(p.xz + vec2(30, 0)), 60.0, land(p.xz - vec2(0, 30)) - land(p.xz + vec2(0, 30))));
        vec3 meadow = mix(vec3(0.17, 0.30, 0.055), vec3(0.30, 0.36, 0.09), n2(p.xz / 90.0)), leaf = mix(vec3(0.045, 0.125, 0.028), vec3(0.11, 0.20, 0.035), cr.y) * (0.75 + 0.5 * n2(p.xz / 60.0)), k = mix(meadow, leaf, w); float steep = 1.0 - nb.y; k = mix(k, vec3(0.42, 0.37, 0.30) * (0.7 + 0.6 * n2(vec2(p.y / 3.0, atan(p.z, p.x) * 400.0))), smoothstep(0.30, 0.48, steep)); k = mix(k, vec3(0.62, 0.55, 0.42), smoothstep(6.0, 2.0, p.y));
        float sun = max(dot(n, SUN), 0.0) * smoothstep(-0.05, 0.25, dot(nb, SUN)); { float sh = 1.0; for (int i = 1; i < 20; i++) { vec3 q = p + SUN * (14.0 * float(i) * float(i) * 0.4 + 6.0); sh = min(sh, 0.5 + 0.09 * (q.y - land(q.xz))); } sun *= clamp(sh, 0.0, 1.0); } float shade = mix(1.0, 0.42 + 0.58 * cr.x, w);
        vec3 l = k * (vec3(3.3, 2.95, 2.4) * sun + vec3(0.40, 0.56, 0.80) * (0.55 + 0.45 * n.y) * shade); c = mix(l, haze(d) * 0.92, 1.0 - exp(-pow(hi / 6900.0, 1.15))); }
      else if (p.y > -0.3) c = mix(vec3(0.85, 0.90, 0.92), haze(d), 1.0 - exp(-hi / 6900.0)); } }
  return c;
}
vec3 enc(vec3 c) { return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() { vec3 s = vec3(0.0); vec2 at = gl_FragCoord.xy + uOff; for (int i = 0; i < 4; i++) s += min(view(at + vec2(float(i & 1), float(i >> 1)) * 0.5 - 0.25), GAIN); o = vec4(enc(clamp(s / 4.0 / GAIN, 0.0, 1.0)) + (h2(at) - 0.5) / 255.0, 1.0); }`;
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), page = await browser.newPage(); page.on('console', (m) => console.log(m.text()));
  const part = 128, w = Number(W), h = Number(H); await page.setContent('<canvas></canvas>');
  await page.evaluate(([frag, w, h, part]) => { const c = document.querySelector('canvas'); c.width = part; c.height = part; const gl = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }), make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(s)); return s; }, p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, '#version 300 es\nvoid main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0; gl_Position = vec4(q, 0.0, 1.0); }')); gl.attachShader(p, make(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(p); gl.useProgram(p); gl.uniform2f(gl.getUniformLocation(p, 'uSize'), w, h); const off = gl.getUniformLocation(p, 'uOff'), all = document.createElement('canvas'); all.width = w; all.height = h; const ctx = all.getContext('2d');
    window.tile = (x, y) => { gl.viewport(0, 0, part, part); gl.uniform2f(off, x, y); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); ctx.drawImage(c, x, h - y - part); }; window.done = () => all.toDataURL('image/png'); }, [FRAG, w, h, part]);
  const t0 = Date.now(); for (let y = 0; y < h; y += part) { await page.evaluate(([y, w, part]) => { for (let x = 0; x < w; x += part) window.tile(x, y); }, [y, w, part]); console.log('row', y, ((Date.now() - t0) / 1000).toFixed(1), 's'); }
  const data = await page.evaluate(() => window.done()); fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64')); await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
