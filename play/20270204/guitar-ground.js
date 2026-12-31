// What stands behind a guitar: the light wall of the music corner, plaster with light tubes on it under one lamp, and for the solo the bright hall itself,
// whose lamps follow the beat. And the shadow the guitar throws on the wall.
//
// The wall is worked out once for a window into a small picture of its own (no canvas filter: Safari has none); the shadow once for a guitar, for neither
// the lamp nor the guitar ever moves. The plaster's grain lies on the wall itself, so it goes by when the camera moves. A frame costs four looks into
// ready pictures. Nothing here goes through the film (guitar-light.js): these are the tones one sees.
import { LAMP } from './guitar-view.js';
import { loadPicture } from './light-surface.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
export const WALLS = Object.freeze({
  // FRET NOT: a sky blue wall under a white lamp, white and warm yellow tubes. Red or orange light would turn mauve in the blue
  telecaster: { base: ['#2f7cab', '#4a9ac6', '#235f88'], lamp: [0.57, 0.40, 0.66, '#b4dcf0', 0.92], dark: ['#0b2c48', 0.60], veil: ['#0a2c46', 0.84],
    // where (0 to 1), how thick, colour, how bright its light on the wall is, how far that reaches (pixels of 1440)
    tubes: [[-0.045, 0.024, '#eef7fc', 0.62, 64], [0.054, 0.006, '#ffd95c', 0.20, 22], [0.893, 0.025, '#eef7fc', 0.66, 64], [0.955, 0.014, '#ffeaa6', 0.42, 40]] },
  // STRING THEORY: pale, with yellow, for the kit's guitar is dark blue
  education: { base: ['#7dbbda', '#bfe3f3', '#7fb4d0'], lamp: [0.56, 0.42, 0.78, '#f4fbff', 0.92], dark: ['#1b5478', 0.42], veil: ['#0d3a56', 0.78],
    tubes: [[0.075, 0.022, '#ffffff', 0.55, 60], [0.215, 0.009, '#ffc93a', 0.26, 26], [0.80, 0.010, '#ffc93a', 0.28, 26], [0.905, 0.027, '#ffffff', 0.62, 64]] },
});
const LEAN = Math.tan(12 * Math.PI / 180); // the family's angle
const MOST = 1440, SHADE = [768, 384]; // pixels of the two pictures
const GRAIN = { file: new URL('../../assets/play/20270129/surfaces/wall-render-half.webp', import.meta.url).href, tile: 0.95, deep: 0.5 }; // fine plaster: units of the model that one picture covers, how strong

export function createGround(ctx, g) {
  const { THREE, own } = ctx, wall = WALLS[g.key], full = new THREE.BufferGeometry(); full.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const over = 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', eye = new THREE.Camera(), flat = new THREE.Scene(), sheet = new THREE.Mesh(full, null); sheet.frustumCulled = false; flat.add(sheet);
  // paints one picture off the screen and leaves the renderer as it was
  function paint(material, target, scene = flat, camera = eye) {
    const { renderer } = ctx, before = renderer.getRenderTarget(), shadows = renderer.shadowMap.enabled; if (scene === flat) sheet.material = material; renderer.shadowMap.enabled = false; renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(before); renderer.shadowMap.enabled = shadows;
  }
  const picture = (width, height) => { const target = own(new THREE.WebGLRenderTarget(width, height, { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter })); return target; };

  // ---- the wall ----
  const { tubes } = wall, drawing = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { size: { value: new THREE.Vector2(1440, 900) }, dots: { value: new THREE.Vector2(1, 1) }, base: { value: wall.base.map((c) => new THREE.Vector3(...rgb(c))) }, lamp: { value: new THREE.Vector4(wall.lamp[0], wall.lamp[1], wall.lamp[2], wall.lamp[4]) }, white: { value: new THREE.Vector3(...rgb(wall.lamp[3])) }, dark: { value: new THREE.Vector4(...rgb(wall.dark[0]), wall.dark[1]) },
      tube: { value: tubes.map(([x, thick, , bright, far]) => new THREE.Vector4(x, thick, bright, far)) }, tint: { value: tubes.map((l) => new THREE.Vector3(...rgb(l[2]))) } },
    vertexShader: over,
    fragmentShader: `uniform vec2 size; uniform vec2 dots; uniform vec3 base[3]; uniform vec4 lamp; uniform vec3 white; uniform vec4 dark; uniform vec4 tube[${tubes.length}]; uniform vec3 tint[${tubes.length}];
      float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - .5; }
      void main() {
        vec2 p = gl_FragCoord.xy / dots; p.y = 1. - p.y; p *= size; float big = max(size.x, size.y), k = big / 1440., px = size.x / dots.x; // (pixels of the window, y down)
        vec2 way = vec2(size.x * .3, size.y); float t = clamp(dot(p, way) / dot(way, way), 0., 1.) * 2.; vec3 c = t < 1. ? mix(base[0], base[1], t) : mix(base[1], base[2], t - 1.);
        // the lamp's pool of light, and the wall growing darker away from it
        float far = length(p - lamp.xy * size) / (lamp.z * big); c = mix(c, white, lamp.w * exp(-3.2 * far * far)); c = mix(c, dark.rgb, dark.a * smoothstep(.42, 1.5, far));
        float lit = 0.; for (int i = 0; i < ${tubes.length}; i++) { vec4 l = tube[i]; float d = (p.x - (l.x * size.x - ${LEAN.toFixed(5)} * (p.y - .5 * size.y))) * ${Math.cos(12 * Math.PI / 180).toFixed(5)}, half_ = .5 * l.y * big, out_ = max(0., abs(d) - half_) / (l.w * k), soft = max(1.1 * k, .7 * px);
          c = c + (vec3(1.) - c) * tint[i] * l.z * (.62 / (1. + 9. * out_ * out_) + .38 * exp(-1.1 * out_)); // what it throws on the wall
          c *= 1. - .34 * exp(-pow((d - half_ - 3.5 * k) / (3. * k), 2.)); // the dark line where its holder stands off the wall
          float at = d / half_; vec3 glass = mix(tint[i], vec3(.985), .5 * (1. - at * at)) * (1. - .10 * smoothstep(.55, 1., abs(at))); at = 1. - smoothstep(half_ - soft, half_ + soft, abs(d)); c = mix(c, glass, at); lit = max(lit, at); }
        gl_FragColor = vec4(c + grain(gl_FragCoord.xy) / 128., lit); // (how much of a tube is here: neither the plaster's grain nor a shadow lies on one)
      }` });
  own(drawing); own(full);
  let wallPicture = null;

  // ---- what is seen: the wall, or the hall; the hall's lamps (whatever is bright in it) swell with the beat ----
  const plain = own(new THREE.DataTexture(new Uint8Array([120, 170, 205, 255]), 1, 1)); plain.needsUpdate = true;
  const seen = own(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { wall: { value: plain }, hall: { value: plain }, size: { value: new THREE.Vector2(1440, 900) }, crop: { value: new THREE.Vector4(1, 1, 0, 0) }, part: { value: 0 }, beat: { value: 0 }, fire: { value: 0 }, shift: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 p; void main() { p = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `uniform sampler2D wall; uniform sampler2D hall; uniform vec4 crop; uniform float part; uniform float beat; uniform float fire; uniform vec2 shift; varying vec2 p;
      float grain(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453) - .5; }
      void main() {
        vec3 c = part < 1. ? texture2D(wall, p).rgb : vec3(0.);
        if (part > 0.) { vec3 h = texture2D(hall, p * crop.xy + crop.zw + shift).rgb; float high = max(h.r, max(h.g, h.b)), lamp = smoothstep(.70, .97, high), low = min(h.r, min(h.g, h.b));
          // (lamps between two beats burn a little lower, so that there is room for the beat; a long chain lifts them all)
          h *= mix(1., .80 + .10 * fire + .26 * beat, lamp); h += (vec3(high) - h) * lamp * beat * .25; h += .055 * beat * vec3(.75, .92, 1.) * (1. - low); c = mix(c, h, part); }
        gl_FragColor = vec4(c + grain(gl_FragCoord.xy) / 170., 1.);
      }` }));
  const back = new THREE.Mesh(full, seen); back.frustumCulled = false; back.renderOrder = -1000; ctx.stage.scene.add(back);

  // ---- the shadow on the wall, and the plaster ----
  // Two shadows: the lamp's own, sharp near the guitar and running out softly, and the dark round whatever stands close to a wall, from straight before it.
  const way = new THREE.Vector3(...LAMP).normalize(), level = g.key === 'telecaster' ? -0.074 : -0.064, MIDDLE = [0.95, 0.05, 0], from = (direction, up) => { const c = new THREE.OrthographicCamera(-1.75, 1.75, 0.875, -0.875, 0.5, 9); c.position.set(...MIDDLE).addScaledVector(direction, 4); c.up.set(...up); c.lookAt(...MIDDLE); c.updateMatrixWorld(); return c; };
  const eyes = [from(way, [0, 1, 0]), from(new THREE.Vector3(0, 1, 0), [0, 0, -1])], blank = own(new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1)); blank.needsUpdate = true;
  const shade = picture(...SHADE), veil = rgb(wall.veil[0]), plaster = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false,
    // (what is behind it times the plaster's light and dark, and the shade over it; the picture's own cover stays whole)
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { shade: { value: shade.texture }, light: { value: new THREE.Matrix4() }, near: { value: new THREE.Matrix4() }, veil: { value: new THREE.Vector4(...veil, wall.veil[1]) }, grain: { value: blank }, wall: { value: blank }, tile: { value: new THREE.Vector2(1 / GRAIN.tile, 0) } },
    vertexShader: 'uniform mat4 light; uniform mat4 near; varying vec4 p; varying vec2 q; varying vec3 s; void main() { vec4 w = modelMatrix * vec4(position, 1.); p = vec4((light * w).xy, (near * w).xy) * .5 + .5; q = w.xz; gl_Position = projectionMatrix * viewMatrix * w; s = gl_Position.xyw; }',
    fragmentShader: `uniform sampler2D shade; uniform sampler2D grain; uniform sampler2D wall; varying vec3 s; uniform vec4 veil; uniform vec2 tile; varying vec4 p; varying vec2 q;
      float inside(vec2 a) { return step(.004, min(min(a.x, a.y), min(1. - a.x, 1. - a.y))); }
      void main() {
        float a = max(texture2D(shade, p.xy).r * inside(p.xy) * veil.a, texture2D(shade, p.zw).g * inside(p.zw) * .5 * veil.a), high = 1.;
        // light from the upper left: the side of each small hill that looks at the lamp is brighter, the other darker
        if (tile.y > 0.) { vec2 u = q * tile.x, d = vec2(${(way.x / Math.hypot(way.x, way.z)).toFixed(4)}, ${(way.z / Math.hypot(way.x, way.z)).toFixed(4)}) / 420.; high = clamp(.93 + tile.y * (texture2D(grain, u - d).g - texture2D(grain, u + d).g), .8, 1.); high = mix(high, .93, smoothstep(2.4, 4.2, length(q - vec2(.92, 0.)))); }
        float lit = texture2D(wall, s.xy / s.z * .5 + .5).a; a *= 1. - lit; high = mix(high, 1., lit);
        gl_FragColor = vec4(veil.rgb * a * high, (1. - a) * high); }` }));
  loadPicture(GRAIN.file, { signal: ctx.signal, own, repeat: true, colorSpace: THREE.NoColorSpace }).then((t) => { plaster.uniforms.grain.value = t; plaster.uniforms.tile.value.y = GRAIN.deep; }, () => {}); // (without it the wall is smooth)
  const plane = own(new THREE.PlaneGeometry(9, 9)); plane.rotateX(-Math.PI / 2); const floor = new THREE.Mesh(plane, plaster); floor.position.set(0.92, level, 0); floor.renderOrder = -10; ctx.stage.scene.add(floor);
  // things: what throws it. Drawn once in white from the lamp and from before the wall, then softened: the lamp's shadow a little and, half of it, a good deal more; the other one much.
  function cast(things) {
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }), dim = new THREE.Scene(), homes = things.map((t) => t.parent), one = picture(...SHADE), two = picture(...SHADE), sharp = picture(...SHADE), wide = picture(...SHADE), high = picture(...SHADE); dim.overrideMaterial = white; things.forEach((t) => dim.attach(t));
    const pass = 'varying vec2 p; void main() { p = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', soften = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { from: { value: null }, step: { value: new THREE.Vector2() } }, vertexShader: pass,
      fragmentShader: 'uniform sampler2D from; uniform vec2 step; varying vec2 p; void main() { float all = 0., sum = 0.; for (int i = -9; i <= 9; i++) { float w = exp(-float(i * i) / 22.); all += w; sum += w * texture2D(from, p + step * float(i)).r; } gl_FragColor = vec4(vec3(sum / all), 1.); }' });
    const both = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { a: { value: sharp.texture }, b: { value: wide.texture }, c: { value: high.texture } }, vertexShader: pass, fragmentShader: 'uniform sampler2D a; uniform sampler2D b; uniform sampler2D c; varying vec2 p; void main() { gl_FragColor = vec4(.52 * texture2D(a, p).r + .48 * texture2D(b, p).r, texture2D(c, p).r, 0., 1.); }' });
    const { renderer } = ctx, colour = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 1);
    const blur = (source, goal, size) => { soften.uniforms.from.value = source.texture; soften.uniforms.step.value.set(size / SHADE[0], 0); paint(soften, two); soften.uniforms.from.value = two.texture; soften.uniforms.step.value.set(0, size / SHADE[1]); paint(soften, goal); };
    paint(null, one, dim, eyes[0]); blur(one, sharp, 0.8); blur(sharp, wide, 3.4); blur(wide, wide, 1.6); paint(null, one, dim, eyes[1]); blur(one, high, 1.6); blur(high, high, 3); paint(both, shade);
    renderer.setClearColor(colour, alpha); things.forEach((t, k) => homes[k].attach(t)); for (const x of [white, soften, both, one, two, sharp, wide, high]) x.dispose(); plaster.uniforms.light.value.multiplyMatrices(eyes[0].projectionMatrix, eyes[0].matrixWorldInverse); plaster.uniforms.near.value.multiplyMatrices(eyes[1].projectionMatrix, eyes[1].matrixWorldInverse);
  }

  let window2 = [1440, 900], hallShape = 1.6, focus = [0.5, 0.5];
  function cover() { const [w, h] = window2, wide = w / h, k = wide > hallShape ? [1, hallShape / wide] : [wide / hallShape, 1]; const zoom = 0.97; seen.uniforms.crop.value.set(k[0] * zoom, k[1] * zoom, clampTo(focus[0], k[0] * zoom), clampTo(focus[1], k[1] * zoom)); }
  const clampTo = (middle, part) => Math.min(1 - part, Math.max(0, middle - part / 2));
  return {
    cast, uniforms: seen.uniforms,
    resize(width, height) {
      if (wallPicture && window2[0] === width && window2[1] === height) return; window2 = [width, height]; const k = Math.min(1, MOST / Math.max(width, height)), w = Math.max(2, Math.round(width * k)), h = Math.max(2, Math.round(height * k));
      if (!wallPicture) wallPicture = picture(w, h); else wallPicture.setSize(w, h); drawing.uniforms.size.value.set(width, height); drawing.uniforms.dots.value.set(w, h); paint(drawing, wallPicture); seen.uniforms.wall.value = plaster.uniforms.wall.value = wallPicture.texture; seen.uniforms.size.value.set(width, height); cover();
    },
    // the hall's picture, once it is there; at: which place of it stays in sight when it is cut (x, y up)
    hall(texture, at = [0.5, 0.5]) { hallShape = texture.image.width / texture.image.height; focus = at; seen.uniforms.hall.value = texture; cover(); },
    // part: 0 the wall, 1 the hall; beat and fire 0 to 1
    set({ part = 0, beat = 0, fire = 0, shift = 0 } = {}) { const u = seen.uniforms, p = u.hall.value === plain ? 0 : part; u.part.value = p; u.beat.value = beat; u.fire.value = fire; u.shift.value.set(shift, 0); plaster.uniforms.veil.value.w = wall.veil[1] * (1 - p); if (plaster.uniforms.tile.value.y) plaster.uniforms.tile.value.y = GRAIN.deep * (1 - p); floor.visible = p < 1; },
    repaint() { const [w, h] = window2; window2 = [0, 0]; this.resize(w, h); },
  };
}
