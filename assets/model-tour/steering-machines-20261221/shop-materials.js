// The shop's shared materials: one per finish named in the GLBs, all plain
// metallic-roughness with a tiling detail normal map and one shared roughness map, so they share few programs and any
// of the tour's shader hooks (presence, fades) can be added to them. Only the finishes these files use are here.
import * as THREE from 'three';

export const UV_UNIT = 16; // detail UV steps a millimetre in the GLBs
// Each tile's size in millimetres, as drawn.
export const TILES = Object.freeze({ 'ground-n': 16, 'turned-n': 16, 'grain-n': 16, 'cast-n': 64, 'knurl-n': 12, 'handling-r': 120, 'worn-r': 64 });
// colour: sRGB. detail: [normal tile, strength]. along: how much rougher the metal is ACROSS its tool marks (anisotropy,
// 0 none), which spreads a highlight across the marks as real ground and turned metal does.
// even: the same roughness all over. The handling tile's long soft streaks are right on small and round parts; on a wide
// flat (a mill's table, a bed's ways, a strap's side) they are a hand wide and read as wood grain.
// A third number in detail is that finish's own tile size (mm), to draw the same tile finer.
// ==== the mill's finishes ====
// Each substance is told apart by itself: enamel paint, oiled table iron, ground, turned and plain steel, chrome, black
// oxide, raw cast iron, high-speed steel, aluminium, brass, gold anodising, black paint, ball knobs, rubber, a light moulded
// shell, dark glass. Beyond the fields above:
//   coat: [strength, roughness] a clear skin (enamel, knobs, glass), a second, sharper highlight over a softer one.
//   wear: [colour, metalness, roughness, how much]: what shows where an outward edge is rubbed (the map's 1 - G / R).
//   soil: [colour it is multiplied by, how much]: oil and handling in the corners (the map's R).
//   marks: how strongly the finish's roughness tile also shades its metal (rough: 'worn-r', a used table's top: scratches
//     lighter, stains darker). The tile is read a second time, larger and turned a quarter, so its repeat does not show.
//   rim: how much a round's reflection falls off toward its outline (0 to 1), so a bright quill never meets the white page
//     as white.
//   knee: the reflected light above which it is held back (0.45; polished things let it through), so a flat that faces one
//     of the page's bright strips goes light grey and not the page's white.
//   tint: the colour comes from the mesh (COLOR_0): printed plates, keys, dials.
//   mixed: and so do the roughness and whether it is a metal, in COLOR_0's fourth number a: roughness 2a for a < 0.5, a
//     metal of roughness 2a - 1 above. (The alpha is read here and put back to the material's own opacity.)
// The map is each kit's one second-UV texture (its occlusionTexture): R occlusion (faces that look down at the machine's own
// foot are baked darker still, so the page's light does not show on them), G that
// less the share of an outward edge that is rubbed (rubbed = 1 - G / R), B as R: an all but grey picture packs best.
export const MILL_FINISHES = Object.freeze({
  'shop-m-enamel': { color: '#485157', roughness: 0.50, metalness: 0, specular: 0.5, detail: ['cast-n', 0.16], even: true, coat: [0.22, 0.42], wear: ['#8d979b', 0.1, 0.45, 0.3], soil: ['#74716c', 0.4] },
  'shop-m-table': { color: '#868481', roughness: 0.42, metalness: 0.9, detail: ['ground-n', 0.30, 24], rough: 'worn-r', marks: 1.4, wear: ['#b9b7b2', 1, 0.34, 0.25], soil: ['#6b665d', 0.6] },
  'shop-m-way': { color: '#8b8a86', roughness: 0.38, metalness: 0.9, detail: ['ground-n', 0.36, 24], even: true, wear: ['#a5a5a5', 1, 0.3, 0.35], soil: ['#5a564f', 0.5] },
  'shop-m-ground': { color: '#a9aaab', roughness: 0.34, metalness: 1, knee: 0.3, detail: ['ground-n', 0.5], along: 0.5, even: true, soil: ['#8f8d88', 0.4] },
  'shop-m-spindle': { color: '#848689', roughness: 0.38, metalness: 1, rim: 0.5, detail: ['ground-n', 0.5], along: 0.4, even: true, soil: ['#85827c', 0.4] }, // (the quill, the spindle's nose: a hard chrome gone satin; the work beside it stays the brightest metal)
  'shop-m-turned': { color: '#87898c', roughness: 0.36, metalness: 1, rim: 0.5, detail: ['turned-n', 0.55], along: 0.5, even: true, soil: ['#85827c', 0.4] },
  'shop-m-steel': { color: '#8f9194', roughness: 0.38, metalness: 1, detail: ['grain-n', 0.16, 6], soil: ['#7d7a74', 0.4] },
  'shop-m-oxide': { color: '#2c2d30', roughness: 0.42, metalness: 0.6, knee: 0.13, detail: ['grain-n', 0.16, 5], wear: ['#7f8082', 1, 0.36, 0.34], soil: ['#8d8579', 0.3] },
  'shop-m-iron': { color: '#585857', roughness: 0.56, metalness: 0.65, detail: ['cast-n', 0.3, 32], wear: ['#94938f', 1, 0.36, 0.4], soil: ['#6b5f52', 0.45] },
  'shop-m-hss': { color: '#a6a7a9', roughness: 0.24, metalness: 1, knee: 0.46, rim: 0.3, detail: ['ground-n', 0.35], along: 0.3, soil: ['#8f8d88', 0.4] },
  'shop-m-alu': { color: '#b9bbbd', roughness: 0.38, metalness: 1, detail: ['turned-n', 0.3], along: 0.4, soil: ['#a19f99', 0.4] },
  'shop-m-knurl': { color: '#989a9c', roughness: 0.34, metalness: 1, rim: 0.4, detail: ['knurl-n', 0.9], soil: ['#6f6c66', 0.5] },
  'shop-m-brass': { color: '#c79a4e', roughness: 0.30, metalness: 1, detail: ['turned-n', 0.3], soil: ['#8d7a58', 0.5] },
  // many small substances of one mesh in one draw: colour, roughness and metal-or-not from the mesh (COLOR_0's four numbers)
  'shop-m-mixed': { color: '#ffffff', roughness: 1, metalness: 0, tint: true, mixed: true, soil: ['#8d8a84', 0.3] },
});
// ==== the lathe's finishes ====
// Enamel, a coated insert and a chuck's turned face are materials of their own. Every other substance on the lathe is drawn
// by ONE material, shop-l-parts: its colour, its roughness and what it is come from the mesh (COLOR_0; written
// there by the exporter), so a node costs one or two of the tour's parts and as many draws, and iron, ways,
// steel, black oxide, chrome, moulded plastic and print still each look like themselves. COLOR_0's fourth number a:
//   a = 0         print (a graduation, a legend): matt, not shaded by the map, drawn a hair in front of the face it is on
//   0 < a < 0.5   not a metal, of roughness 2a
//   a > 0.5       a metal of roughness 2a - 1; from 0.2 up it also has tool marks (the tile and the spread highlight)
// Colours are sRGB.
export const LATHE_FINISHES = Object.freeze({
  'shop-l-parts': { color: '#ffffff', roughness: 1, metalness: 1, detail: ['ground-n', 0.4, 10], along: 0.5, specular: 0.55, parts: true },
  'shop-teal': { color: '#245a70', roughness: 0.5, metalness: 0, specular: 0.45, detail: ['cast-n', 0.05], even: true },
  'shop-face': { color: '#74777b', roughness: 0.4, metalness: 1, detail: ['turned-n', 0.6], along: 0.7 },
  'shop-tin': { color: '#c08a2e', roughness: 0.34, metalness: 0.95, detail: ['grain-n', 0.2, 6], even: true },
});
// The one hook of shop-l-parts: what each point is, read from the mesh. (Of the plain kind: any number of others can stand
// beside it. The alpha is read here and put back to the material's own opacity, so a see-through copy still fades.)
function partsOf(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tif ( color.a < 0.002 ) gl_Position.z -= 8e-6 * gl_Position.w;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
\tdiffuseColor.a = opacity;
\tfloat shopMetal = step( 0.5, vColor.a ), shopPrint = 1.0 - step( 0.002, vColor.a ), shopRough = mix( 2.0 * ( vColor.a - 0.5 * shopMetal ), 0.65, shopPrint ), shopMarks = shopMetal * smoothstep( 0.16, 0.26, shopRough );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = clamp( shopRough * mix( 1.0, roughnessFactor / 0.8, 0.5 * shopMarks ), 0.05, 1.0 );')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tmetalnessFactor = shopMetal;')
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * shopMarks;'))
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
\t#ifdef USE_ANISOTROPY
\t\tmaterial.anisotropy *= shopMarks;
\t\tmaterial.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
\t#endif`)
      // (the page's strips are several times white: seen along it, a black flat mirrors one and goes as white as the page. What a
      // finish may send back is held: black oxide and paint to a mid grey, dark metal to a light one; polished parts keep theirs)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
\tvec3 shopShine = reflectedLight.indirectSpecular + reflectedLight.directSpecular;
\tfloat shopLit = max( shopShine.r, max( shopShine.g, shopShine.b ) ), shopKnee = shopRough < mix( 0.2, 0.27, shopMetal ) ? 9.0 : mix( 0.16, 0.42, shopMetal );
\tif ( shopLit > shopKnee ) {
\t\tfloat shopHold = shopKnee * ( 1.0 + 0.3 * ( 1.0 - exp( 1.0 - shopLit / shopKnee ) ) ) / shopLit;
\t\treflectedLight.indirectSpecular *= shopHold;
\t\treflectedLight.directSpecular *= shopHold;
\t}`);
  };
  material.customProgramCacheKey = () => 'shop-l-parts-2';
}
// A finish's wear and soil, read from the map. A shader hook of the plain kind (declarations before main, one line put in
// after the roughness and metalness are known), so any number of other hooks can stand beside it.
const PLAIN = new THREE.Vector4(0, 0, 0, 0);
function surfaceMap(material, f) {
  const wear = f.wear ? new THREE.Vector4(...new THREE.Color(f.wear[0]).toArray(), f.wear[3]) : PLAIN, bare = new THREE.Vector4(f.wear?.[1] ?? 0, f.wear?.[2] ?? 0.5, f.marks ?? 0, f.rim ?? 0);
  const soil = f.soil ? new THREE.Vector4(...new THREE.Color(f.soil[0]).toArray(), f.soil[1]) : new THREE.Vector4(1, 1, 1, 0);
  const mixed = f.mixed ? `
\tfloat shopMetal = step( 0.5, vColor.a );
\troughnessFactor = clamp( roughnessFactor / 0.8 * ( vColor.a - 0.5 * shopMetal ) * 2.0, 0.05, 1.0 );
\tmetalnessFactor = shopMetal;
\tdiffuseColor.a = opacity;` : '';
  const knee = { value: f.knee ?? 0.45 };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uShopKnee: knee, uShopWear: { value: wear }, uShopBare: { value: bare }, uShopSoil: { value: soil } });
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec4 uShopWear;\nuniform vec4 uShopBare;\nuniform vec4 uShopSoil;\nuniform float uShopKnee;\nvoid main() {')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>${mixed}
\tvec3 shopMap = texture2D( aoMap, vAoMapUv ).rgb;
\tfloat shopSoil = uShopSoil.a * ( 1.0 - shopMap.r ) * 0.75, shopRub = uShopWear.a * clamp( ( 1.0 - shopMap.g / max( shopMap.r, 0.12 ) ) * 1.07 - 0.07, 0.0, 1.0 );
\tif ( uShopBare.z > 0.0 ) {
\t\tfloat shopMark = texture2D( roughnessMap, vRoughnessMapUv.yx * 0.37 + 0.31 ).g / 0.8;
\t\troughnessFactor *= shopMark;
\t\tdiffuseColor.rgb *= max( 0.0, 1.0 - uShopBare.z * ( texelRoughness.g / 0.8 + shopMark - 2.0 ) );
\t}
\tdiffuseColor.rgb = mix( diffuseColor.rgb * mix( vec3( 1.0 ), uShopSoil.rgb, shopSoil ), uShopWear.rgb, shopRub );
\troughnessFactor = mix( roughnessFactor * ( 1.0 + 0.35 * shopSoil ), uShopBare.y, shopRub );
\tmetalnessFactor = mix( metalnessFactor, uShopBare.x, shopRub );`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
\t#ifdef USE_CLEARCOAT
\t\tmaterial.clearcoat *= 1.0 - shopRub;
\t#endif`)
      // (where a surface is shut in it shows no light. Three dims only the light from all round there, and paint's reflection
      // no more than its colour: but the page's strips are several times white, and its second lamp casts no shadow and
      // stands low behind the machine, so at a grazing angle both paint an underside white)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
\tfloat shopOpen = mix( ambientOcclusion * ambientOcclusion, 1.0, metalnessFactor );
\tfloat shopRim = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) );
\treflectedLight.indirectSpecular *= shopOpen * ( 1.0 - uShopBare.w * shopRim * shopRim * shopRim );
\treflectedLight.directSpecular *= shopOpen * ambientOcclusion;
\tvec3 shopShine = reflectedLight.indirectSpecular + reflectedLight.directSpecular;
\tfloat shopLit = max( shopShine.r, max( shopShine.g, shopShine.b ) );
\tif ( shopLit > uShopKnee ) {
\t\tfloat shopHold = uShopKnee * ( 1.0 + 0.3 * ( 1.0 - exp( 1.0 - shopLit / uShopKnee ) ) ) / shopLit;
\t\treflectedLight.indirectSpecular *= shopHold;
\t\treflectedLight.directSpecular *= shopHold;
\t}
\t#ifdef USE_CLEARCOAT
\t\tclearcoatSpecularIndirect *= shopOpen;
\t\tclearcoatSpecularDirect *= shopOpen * ambientOcclusion;
\t#endif`);
  };
  material.customProgramCacheKey = () => (mixed ? 'shop-mill-map-mixed' : 'shop-mill-map');
}

// One set of materials. base: where the finish tiles are. Each finish is made once for each occlusion map it is used
// with (get(name, aoMap)); all of them share the tiles.
export function shopMaterials({ base = '../finishes/', anisotropy = true, maxAnisotropy = 8, load = null } = {}) {
  const made = new Map(), tiles = new Map(), loaded = new Map(), loader = new THREE.TextureLoader(), waiting = [];
  const tile = (name, size = TILES[name]) => {
    const own = size === TILES[name] ? name : `${name}@${size}`;
    if (own !== name && !tiles.has(own)) { // (the same picture, another scale: a copy of the texture, one upload)
      const from = tile(name), copy = from.clone(), steps = 1 / (UV_UNIT * size);
      copy.repeat.set(steps, steps);
      (loaded.get(name)).then(() => { copy.needsUpdate = true; });
      tiles.set(own, copy);
    }
    if (!tiles.has(own)) {
      let done;
      waiting.push(new Promise((resolve) => { done = resolve; }));
      loaded.set(name, waiting.at(-1));
      // (a tile that fails is asked for once more, then the finish goes without its detail: one flat pixel, the tile's own mean)
      const plain = () => { const n = name.endsWith('-n'); texture.image = new ImageData(new Uint8ClampedArray(n ? [128, 128, 255, 255] : [204, 204, 204, 255]), 1, 1); texture.needsUpdate = true; done(); };
      const again = () => setTimeout(() => loader.load(`${base}${name}.webp?again`, (second) => { texture.image = second.image; texture.needsUpdate = true; done(); }, undefined, plain), 800);
      const texture = (load || ((url, ok, bad) => loader.load(url, ok, undefined, bad)))(`${base}${name}.webp`, () => done(), again);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.flipY = false; texture.colorSpace = THREE.NoColorSpace; texture.anisotropy = maxAnisotropy;
      const steps = 1 / (UV_UNIT * TILES[name]);
      texture.repeat.set(steps, steps);
      tiles.set(name, texture);
    }
    return tiles.get(own);
  };
  // (the handling map's mean, 0.8, all over: as a map, so an even finish needs no shader program of its own)
  let mean = null;
  const even = () => { if (!mean) { mean = new THREE.DataTexture(new Uint8Array([204, 204, 204, 255]), 1, 1); mean.needsUpdate = true; tiles.set('even', mean); } return mean; };
  function get(name, aoMap = null) {
    const key = `${name}|${aoMap?.uuid || ''}`;
    if (made.has(key)) return made.get(key);
    const f = MILL_FINISHES[name] || LATHE_FINISHES[name];
    if (!f) throw new Error(`No shop finish ${name}`);
    const along = anisotropy && f.along ? f.along : 0, Material = along || f.coat || f.specular !== undefined ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const material = new Material({ name, color: new THREE.Color(f.color), roughness: f.roughness, metalness: f.metalness });
    if (f.detail) { material.normalMap = tile(f.detail[0], f.detail[2]); material.normalScale.set(f.detail[1], f.detail[1]); }
    if (f.specular !== undefined) material.specularIntensity = f.specular;
    if (f.coat) { material.clearcoat = f.coat[0]; material.clearcoatRoughness = f.coat[1]; }
    if (f.tint || f.parts) material.vertexColors = true;
    if (f.parts) partsOf(material);
    material.roughnessMap = f.even ? even() : tile(f.rough || 'handling-r'); material.roughness = Math.min(1, f.roughness / 0.8); // (the map's mean is 0.8)
    if (along) { material.anisotropy = along; material.anisotropyRotation = Math.PI / 2; } // rougher across the marks (U runs along them)
    if (aoMap) { material.aoMap = aoMap; material.aoMapIntensity = 1; if (f.wear || f.soil) surfaceMap(material, f); }
    made.set(key, material);
    return material;
  }
  return { get, all: () => [...made.values()], ready: () => Promise.all(waiting), dispose() { for (const m of made.values()) m.dispose(); for (const t of tiles.values()) t.dispose(); } };
}
