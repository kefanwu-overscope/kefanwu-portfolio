// The line pass every arrival drawing since 2026-10-27 was made with (the shaders of drafting-arrival-20261027.js, taken over word for word: the
// folder names on the pages come from the bytes they produce). MAX_PARTS may grow, up to 255; nothing else may change.
export const MAX_RANGES = 48, FOLD = .866, SPREAD_MS = 530, FALLBACK_MS = 180;
export const shaders = (MAX_PARTS) => {
const PREPASS_VERTEX = `precision highp float;
precision highp int;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform mat3 normalMatrix;
uniform float partId;
uniform int rangeCount;
uniform vec2 ranges[${MAX_RANGES}];
in vec3 position;
in vec3 normal;
out vec3 vNormal;
flat out float vPart;
void main() {
  float id = partId;
  float vertex = float(gl_VertexID);
  for (int i = 0; i < ${MAX_RANGES}; i++) {
    if (i >= rangeCount) break;
    id = ranges[i].y;
    if (vertex < ranges[i].x) break;
  }
  vPart = id;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const PREPASS_FRAGMENT = `precision highp float;
in vec3 vNormal;
flat in float vPart;
out vec4 outColor;
void main() {
  vec3 normal = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  outColor = vec4(normal * 0.5 + 0.5, vPart / 255.0);
}`;

const OVERLAY_VERTEX = `precision highp float;
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
const OVERLAY_FRAGMENT = `precision highp float;
precision highp int;
uniform sampler2D surface;
uniform highp sampler2D depth;
uniform vec2 texel;
uniform float pixelRatio;
uniform float depthRange;
uniform float depthStep;
uniform float foldCos;
uniform float ghost;
uniform float measure;
uniform float pencil;
uniform float linesIn;
uniform float inkMs;
uniform float buildMs;
uniform vec3 sweep;
uniform vec4 easeTable[9];
uniform vec4 parts[${MAX_PARTS + 1}];
uniform vec3 outlineInk;
uniform vec3 foldInk;
in vec2 vUv;
out vec4 outColor;

float partAt(vec4 s) { return floor(s.a * 255.0 + 0.5); }
bool lined(float id) { return parts[int(id)].w > 0.5; }

// An outline between q and the next pixel r, where p is the pixel before q.
bool outline(float pId, float pZ, float qId, float qZ, float rId, float rZ) {
  if (qId != rId) return true;
  if (qId == 0.0) return false;
  float jump = abs(rZ - qZ);
  if (pId != qId) return jump > depthStep;
  return abs(rZ + pZ - 2.0 * qZ) > depthStep && jump >= abs(qZ - pZ);
}
bool fold(vec4 q, float qId, vec4 r, float rId) {
  return qId > 0.0 && qId == rId && dot(q.rgb * 2.0 - 1.0, r.rgb * 2.0 - 1.0) < foldCos;
}
// The build ease, sampled at 33 points (EASE_TABLE) and read linearly.
float easeInOut(float x) {
  float f = clamp(x, 0.0, 1.0) * 32.0;
  int i = min(int(f), 31);
  float a = easeTable[i / 4][i % 4], b = easeTable[(i + 1) / 4][(i + 1) % 4];
  return mix(a, b, f - float(i));
}

void main() {
  vec2 axes[2] = vec2[2](vec2(texel.x, 0.0), vec2(0.0, texel.y));
  vec4 c = texture(surface, vUv);
  float cId = partAt(c), cZ = texture(depth, vUv).r * depthRange;
  bool cLined = lined(cId);
  float edge = 9.0, crease = 9.0, owner = cId, near = cId > 0.0 ? 0.0 : 9.0;
  for (int axis = 0; axis < 2; axis++) {
    for (int side = 0; side < 2; side++) {
      vec2 offset = axes[axis] * (side == 0 ? 1.0 : -1.0);
      vec4 a = texture(surface, vUv + offset), b = texture(surface, vUv + 2.0 * offset), o = texture(surface, vUv - offset);
      float aId = partAt(a), bId = partAt(b), oId = partAt(o);
      float aZ = texture(depth, vUv + offset).r * depthRange, bZ = texture(depth, vUv + 2.0 * offset).r * depthRange;
      float oZ = texture(depth, vUv - offset).r * depthRange;
      bool aLined = lined(aId), bLined = lined(bId);
      if (cLined && aLined && outline(oId, oZ, cId, cZ, aId, aZ)) edge = min(edge, 0.5);
      else if (aLined && bLined && outline(cId, cZ, aId, aZ, bId, bZ)) edge = min(edge, 1.5);
      if (cLined && fold(c, cId, a, aId)) crease = min(crease, 0.5);
      else if (aLined && fold(a, aId, b, bId)) crease = min(crease, 1.5);
      if (near > 1.0 && aId > 0.0) { near = 1.0; owner = aId; }
      else if (near > 2.0 && bId > 0.0) { near = 2.0; owner = bId; }
    }
  }
  float ink = 1.0, built = 0.0;
  if (measure < 0.5) {
    vec4 part = parts[int(owner)];
    float late = sweep.z * clamp((sweep.x - vUv.y) / max(sweep.x - sweep.y, 0.001), 0.0, 1.0);
    float inked = pencil + (1.0 - pencil) * smoothstep(0.0, 1.0, (part.x - late) / inkMs);
    ink = min(inked, part.z) * linesIn;
    built = easeInOut((part.y - late) / buildMs);
  }
  float drawing = (1.0 - ghost) * (1.0 - built);
  float paper = near <= 1.0 ? 1.0 : 0.0;
  float foldCover = clamp(0.375 * pixelRatio + 0.5 - crease, 0.0, 1.0) * ink;
  float edgeCover = clamp(0.75 * pixelRatio + 0.5 - edge, 0.0, 1.0) * ink;
  vec4 colour = vec4(vec3(paper), paper);
  colour = vec4(foldInk * foldCover + colour.rgb * (1.0 - foldCover), foldCover + colour.a * (1.0 - foldCover));
  colour = vec4(outlineInk * edgeCover + colour.rgb * (1.0 - edgeCover), edgeCover + colour.a * (1.0 - edgeCover));
  if (measure > 0.5) outColor = vec4(dot(colour.rgb, vec3(0.299, 0.587, 0.114)), colour.a, owner / 255.0, paper);
  else outColor = colour * drawing;
}`;
return { PREPASS_VERTEX, PREPASS_FRAGMENT, OVERLAY_VERTEX, OVERLAY_FRAGMENT };
};
