// The soft light round the big sign: everything on it that shines is drawn once from the front into a small picture, and that picture falls
// smeared on the sign's face; letters and tubes keep their edges. A few triangles instead of a filter over the whole screen, and it knows
// every letter form.
import * as THREE from 'three';

const LIT_VERTEX = /* glsl */`
attribute float _mat; uniform highp sampler2D palette; varying vec4 vPaint;
void main() { int row = int( _mat + 0.5 ); vPaint = vec4( texelFetch( palette, ivec2( row, 0 ), 0 ).rgb * texelFetch( palette, ivec2( row, 0 ), 0 ).a, texelFetch( palette, ivec2( row, 1 ), 0 ).w ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`;
const LIT = /* glsl */`
varying vec4 vPaint; void main() { gl_FragColor = vec4( vPaint.w > 0.5 ? vPaint.rgb : vec3( 0.0 ), 1.0 ); }`;
const FACE = /* glsl */`
uniform vec4 across; uniform vec2 upward; varying vec2 vPicture; varying vec3 vPlace; void main() { vPlace = position; vPicture = vec2( dot( position, across.xyz ) + across.w, position.y * upward.x + upward.y ); gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }`;
const CARD = /* glsl */`
uniform sampler2D picture; uniform vec2 dot1; uniform float strength, mirrored; uniform vec4 across; uniform vec2 upward; uniform vec3 front; varying vec2 vPicture; varying vec3 vPlace;
vec3 soft( float lod ) { vec2 d = dot1 * exp2( lod ) * 0.5; return 0.25 * ( textureLod( picture, vPicture + d, lod ).rgb + textureLod( picture, vPicture - d, lod ).rgb + textureLod( picture, vPicture + vec2( d.x, - d.y ), lod ).rgb + textureLod( picture, vPicture + vec2( - d.x, d.y ), lod ).rgb ); }
void main() { vec2 e = smoothstep( vec2( 0.0 ), vec2( 0.06, 0.2 ), min( vPicture, 1.0 - vPicture ) ); gl_FragColor = vec4( strength * e.x * e.y * ( 0.2 * soft( 2.5 ) + 0.5 * soft( 3.5 ) + 1.0 * soft( 4.5 ) + 1.6 * soft( 5.5 ) ), 1.0 );
  vec3 way = normalize( vPlace - cameraPosition ); way /= max( 0.2, - dot( way, front ) ); vec2 off = vec2( dot( way, across.xyz ), way.y * upward.x ); gl_FragColor.rgb += mirrored * ( textureLod( picture, vPicture + 0.014 * off, 0.0 ).rgb + textureLod( picture, vPicture + 0.032 * off, 0.0 ).rgb ); } // the lacquer mirrors the letters that stand in front of it`;

// -> a mesh to add beside the sign, with free(); null when nothing on it shines. `matrix` puts the geometry into the hall.
export function createGlow(renderer, { palette }, geometry, matrix, { margin = 0.35, wide = 1024, strength = 0.042 } = {}) {
  const { position, normal, _mat } = geometry.attributes; if (!_mat) return null;
  // which way the sign looks: its large flat faces, of the two sides the one to the door
  const q = new THREE.Vector3(), front = new THREE.Vector3(), turn = new THREE.Matrix3().getNormalMatrix(matrix); for (let i = 0; i < normal.count; i++) { q.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize(); if (q.z > 0.95) front.add(q); }
  if (!front.lengthSq()) return null; front.setY(0).normalize(); const right = new THREE.Vector3(0, 1, 0).cross(front), box = new THREE.Box3();
  for (let i = 0; i < position.count; i++) { q.fromBufferAttribute(position, i).applyMatrix4(matrix); box.expandByPoint(q.set(q.dot(right), q.y, q.dot(front))); }
  // what the light falls on: everything of the sign that looks forward and does not shine itself
  const rows = palette.image, shines = (row) => rows.data[4 * (rows.width + row) + 3] > 0.5, index = geometry.index, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), count = index ? index.count : position.count, face = [];
  for (let t = 0; t < count; t += 3) { const three = [0, 1, 2].map((n) => (index ? index.getX(t + n) : t + n)); if (shines(Math.round(_mat.getX(three[0])))) continue; [a, b, c].forEach((v, n) => v.fromBufferAttribute(position, three[n]).applyMatrix4(matrix)); if (q.subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize().dot(front) > 0.3) for (const v of [a, b, c]) face.push(v.x, v.y, v.z); }
  if (!face.length) return null;
  const size = box.getSize(new THREE.Vector3()), w = size.x + 2 * margin, h = size.y + 2 * margin, middle = box.getCenter(new THREE.Vector3()), at = new THREE.Vector3().addScaledVector(right, middle.x).addScaledVector(front, box.max.z + 0.02).setY(middle.y);
  const eye = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.01, 4); eye.position.copy(at).addScaledVector(front, 0.5); eye.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, new THREE.Vector3(0, 1, 0), front)); eye.updateMatrixWorld();
  const target = new THREE.WebGLRenderTarget(wide, Math.max(32, Math.round(wide * h / w)), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: true, samples: 4 });
  const lit = new THREE.ShaderMaterial({ name: 'hall-lit', vertexShader: LIT_VERTEX, fragmentShader: LIT, uniforms: { palette: { value: palette } } }), sign = new THREE.Mesh(geometry, lit), stage = new THREE.Scene(); sign.matrixAutoUpdate = false; sign.matrix.copy(matrix); sign.frustumCulled = false; stage.add(sign);
  const before = renderer.getRenderTarget(); renderer.setRenderTarget(target); renderer.clear(); renderer.render(stage, eye); renderer.setRenderTarget(before); stage.clear(); lit.dispose();
  const shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.Float32BufferAttribute(face, 3));
  const card = new THREE.Mesh(shape, new THREE.ShaderMaterial({ name: 'hall-glow', vertexShader: FACE, fragmentShader: CARD, uniforms: { picture: { value: target.texture }, dot1: { value: new THREE.Vector2(1 / target.width, 1 / target.height) }, strength: { value: strength * Math.sqrt(w / 6.3) }, mirrored: { value: 0.022 }, front: { value: front.clone() }, across: { value: new THREE.Vector4(right.x / w, right.y / w, right.z / w, 0.5 - at.dot(right) / w) }, upward: { value: new THREE.Vector2(1 / h, 0.5 - at.y / h) } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, blending: THREE.AdditiveBlending, toneMapped: false }));
  card.name = 'sign:glow'; card.userData.free = () => { target.dispose(); card.material.dispose(); }; return card;
}
