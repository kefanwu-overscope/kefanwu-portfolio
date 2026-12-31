// The surfaces of the hall. Everything that stands still is drawn by a few short shaders of our own instead of three.js' full material:
// the light comes ready from the export (a light map for flat faces, a value at each corner for tubes, buttons and letters), and what
// makes lacquer, chrome and glass live is a small picture of the hall itself (a cube), looked up in the mirrored direction and bent to
// the room's walls. Paint colour, gloss, metal and lacquer are rows of one table, so a machine is one drawing however many colours it has.
import * as THREE from 'three';
import { HAZE } from './hall-tone.js';

export const MOST_LAMPS = 3, MOST_STRIPS = 24;
const ROWS = 1024, CLOTH = 4.8, // metres that a cloth's own measure (0 to 1) stands for: CLOTH in tools/.../hall/web/lib.mjs
  g = (x) => { const s = String(x); return /[.e]/.test(s) ? s : `${s}.0`; };

// How much more light a tube or a lit sign throws on its surroundings than it shows the eye (the drawn hall does it so: a tube that were as
// bright as its light would be a white bar). Everything that mirrors sees the thrown light: of a tube so many times as much, and on a face lit
// from behind (its paint is half its colour) so much more light than falls on it.
export const thrown = ({ kind, see = 0, cast = 0 }) => (kind === 'neon' ? (cast ? cast / Math.max(see, 0.1) : 1) : kind === 'paint' && cast ? Math.max(0, 1.94 * (cast - see)) : kind === 'paint' ? 0 : 1);

export function paletteTexture(rows) {
  const data = new Float32Array(ROWS * 3 * 4), kinds = { paint: 0, neon: 1, glow: 2, lit: 2 };
  if (rows.length > ROWS) throw new Error('More than 1024 paints');
  rows.forEach((row, i) => { data.set([...row.color, row.see || 0], i * 4); data.set([row.rough ?? 0.5, row.metal || 0, row.coat || 0, kinds[row.kind] || 0], (ROWS + i) * 4); data.set([thrown(row), 0.08 * (row.spec ?? 0.5), row.touch || 0], (2 * ROWS + i) * 4); });
  const texture = new THREE.DataTexture(data, ROWS, 3, THREE.RGBAFormat, THREE.FloatType); texture.needsUpdate = true; return texture;
}

// ---- pieces of shader (`centroid`: at the rim of a thing the light is read inside its triangle, never beside its place in the map)
const VERTEX = /* glsl */`
#ifdef PALETTE
  attribute float _mat; uniform highp sampler2D palette; varying vec3 vPaint; varying vec4 vSurface; varying float vSee, vThrown, vPlain;
  #ifdef TOUCHED
    varying float vTouch;
  #endif
#endif
#ifdef BAKED
  attribute vec2 uvLight; attribute vec4 lightHere; uniform float lightCurve, vertexRange; centroid varying vec2 vUvLight; centroid varying vec3 vLight; varying float vOpen;
#endif
#ifdef SEEN
  attribute vec4 seen; centroid varying vec4 vSeen;
#endif
#ifdef PANES
  attribute vec4 pane; attribute vec3 paneWay; varying vec4 vPane; varying vec3 vPaneWay;
#endif
varying vec3 vPlace; centroid varying vec3 vNormal; varying vec2 vPicture;
void main() {
  #ifdef PANES
    vPane = pane; vPaneWay = paneWay;
  #endif
  vec4 place = modelMatrix * vec4( position, 1.0 ); vPlace = place.xyz; vNormal = mat3( modelMatrix ) * normal; vPicture = uv;
  #ifdef PALETTE
    int row = int( _mat + 0.5 ); vec4 a = texelFetch( palette, ivec2( row, 0 ), 0 ); vPaint = a.rgb; vSee = a.a; vSurface = texelFetch( palette, ivec2( row, 1 ), 0 );
    vec3 more = texelFetch( palette, ivec2( row, 2 ), 0 ).rgb; vThrown = more.r; vPlain = more.g;
    #ifdef TOUCHED
      vTouch = more.b;
    #endif
  #endif
  #ifdef BAKED
    vUvLight = uvLight; vLight = vertexRange * pow( lightHere.rgb, vec3( lightCurve ) ); vOpen = lightHere.a; // how much of what it could mirror is free of its own machine
  #endif
  #ifdef SEEN
    vSeen = vec4( seen.rgb * seen.rgb * 4.0, seen.a ); // opacity: gloss; from 0.8 on it marks own light and how much more of it is thrown than seen
  #endif
  gl_Position = projectionMatrix * viewMatrix * place;
}`;

// p: the point, r: the mirrored direction, rough: 0 to 1. The cube was taken at one point; the direction is bent so that walls,
// floor and ceiling stand where they are (the room as a box).
const SKY = /* glsl */`
uniform samplerCube sky, skyWas; uniform vec3 skyAt, skyWasAt, skyLow, skyHigh; uniform float skySize, skyOn, skyMix;
#ifdef SMOOTH
  #define LEAST 0.7 // the picture of the hall is drawn without smoothed edges: the next smaller one has them
  #define WIDTH 1.0
#else
  #define LEAST 0.0
  #define WIDTH 1.4
#endif
// skyWas: the picture before this one, while skyMix goes from 0 to 1
vec3 skyWay( vec3 p, vec3 r, vec3 from ) { vec3 a = ( skyHigh - p ) / r, b = ( skyLow - p ) / r, m = max( a, b ); return p + r * min( m.x, min( m.y, m.z ) ) - from; }
// A small picture drawn large shows its squares. SMOOTH: four looks half a square apart make them run into each other; without it one look, for the light levels (glass, of which there is little, always has the four).
vec3 skyTake( samplerCube cube, vec3 way, float size ) {
  #ifdef SMOOTH
    vec3 q = abs( way ); float m = max( q.x, max( q.y, q.z ) ), h = m * exp2( size ) / skySize; vec3 a = q.x == m ? vec3( 0.0, h, 0.0 ) : vec3( h, 0.0, 0.0 ), b = q.z == m && q.x != m ? vec3( 0.0, h, 0.0 ) : vec3( 0.0, 0.0, h );
    return 0.25 * ( textureLod( cube, way + a + b, size ).rgb + textureLod( cube, way + a - b, size ).rgb + textureLod( cube, way - a + b, size ).rgb + textureLod( cube, way - a - b, size ).rgb );
  #else
    return textureLod( cube, way, size ).rgb;
  #endif
}
vec3 hallLook( vec3 p, vec3 r, float rough ) {
  r += vec3( equal( r, vec3( 0.0 ) ) ) * 1e-4; float size = max( LEAST, log2( max( rough * rough * skySize * WIDTH, 1e-3 ) ) );
  vec3 seen = skyTake( sky, skyWay( p, r, skyAt ), size ); if ( skyMix < 1.0 ) seen = mix( skyTake( skyWas, skyWay( p, r, skyWasAt ), size ), seen, skyMix ); return skyOn * seen;
}
#if defined( SHEEN ) && ! defined( PANES ) // the room itself: high up it sees over the machines and mirrors the hall without them; lower down it has their signs and lights in it
  uniform samplerCube behind, behindWas; uniform vec3 behindAt, behindWasAt; uniform float behindSize, behindMix;
  vec3 roomLook( vec3 p, vec3 r, float rough ) {
    r += vec3( equal( r, vec3( 0.0 ) ) ) * 1e-4; float size = max( LEAST, log2( max( rough * rough * behindSize * WIDTH, 1e-3 ) ) );
    vec3 seen = skyTake( behind, skyWay( p, r, behindAt ), size ); if ( behindMix < 1.0 ) seen = mix( skyTake( behindWas, skyWay( p, r, behindWasAt ), size ), seen, behindMix ); return skyOn * seen;
  }
  vec3 skyLook( vec3 p, vec3 r, float rough ) { float high = smoothstep( 3.0, 3.6, p.y ); return high <= 0.0 ? hallLook( p, r, rough ) : high >= 1.0 ? roomLook( p, r, rough ) : mix( hallLook( p, r, rough ), roomLook( p, r, rough ), high ); }
#else
  #define skyLook hallLook
#endif
// What a dull surface mirrors comes from all round it, and that is much the same light that falls on it: from the map, right for each place,
// while the cube knows one place only. Measured on the drawn hall: 0.8 of the light where that is low (ceiling, sides), and no more than
// about 2 under the lamps, because hardly anything mirrors a lamp to the eye.
vec3 around( vec3 light ) { float m = 0.43 * max( light.r, max( light.g, light.b ) ); return 0.86 * light / sqrt( 1.0 + m * m ); }
vec3 mirrored( vec3 p, vec3 r, float rough, vec3 light, float free, float metal ) { // free: how much of the hall is to be seen from there; the light that falls on it knows that already
  #ifdef LIVE // a project's model stands near the middle of the cube and is made of small round things: no map tells what each of its turns mirrors
    // High up, beside the lines of light, the cube's place tells little: less of its colour, white light from above and the blue floor from below, dark between them.
    vec3 seen = free * skyLook( p, r, rough ), high = mix( vec3( dot( seen, vec3( 0.2126, 0.7152, 0.0722 ) ) ), seen, 0.35 ) * 0.9 + vec3( 5.0, 5.2, 5.4 ) * smoothstep( 0.1, 1.0, r.y ) + vec3( 1.4, 1.9, 3.4 ) * smoothstep( 0.2, 1.0, -r.y ); return mix( seen, free * high, smoothstep( 2.5, 3.5, p.y ) );
  #endif
  #if defined( SHEEN ) && ! defined( PANES ) // the room itself: its paint under the coat mirrors what falls on it, and no picture
    return around( light );
  #endif
  // The hall's own metal (poles, frames, stands) is steel: it keeps its mirror image further into the dull ones, with half the colour. The cube is taken from one
  // place, and on a thin pole its blue floor and red signs made stripes nobody could explain.
  float steel = smoothstep( 0.4, 0.6, metal ); vec3 image = mix( free * skyLook( p, r, rough ), around( light ), smoothstep( 0.2 + 0.15 * steel, 0.42 + 0.23 * steel, rough ) );
  return mix( image, mix( vec3( dot( image, vec3( 0.2126, 0.7152, 0.0722 ) ) ), image, 0.5 ), steel );
}
float fresnel( float c ) { float q = 1.0 - c; float q2 = q * q; return q2 * q2 * q; }`;

// The ceiling is dull and hangs close over strong lamps: what it mirrors depends on where one stands, and no cube can tell. It comes from the
// export for six eyes along the hall, each a small plan of the ceiling, side by side in one picture; the first plan is the light on it.
const CEILING = /* glsl */`
uniform sampler2D sheen; uniform vec4 sheenBox; uniform vec3 sheenEyes, sheenColor; uniform vec2 sheenPlan; // eyes: the first, their distance, how many; plan: half a texel across, range
vec3 plan( float i, vec2 at ) { vec3 t = textureLod( sheen, vec2( ( i + clamp( at.x, sheenPlan.x, 1.0 - sheenPlan.x ) ) / ( sheenEyes.z + 1.0 ), at.y ), 0.0 ).rgb; return sheenPlan.y * t * t; }
vec2 planAt( vec3 p ) { return vec2( p.x - sheenBox.x, - p.z - sheenBox.y ) * sheenBox.zw; }
vec3 ceilingSheen( vec3 p ) { vec2 at = planAt( p ); float e = clamp( ( - cameraPosition.z - sheenEyes.x ) / sheenEyes.y, 0.0, sheenEyes.z - 1.0 ), i = min( floor( e ), sheenEyes.z - 2.0 ); return mix( plan( 1.0 + i, at ), plan( 2.0 + i, at ), e - i ); }`;

const LIGHT = /* glsl */`
#ifdef BAKED
  centroid varying vec2 vUvLight; centroid varying vec3 vLight; varying float vOpen;
  #ifdef LIGHT_MAP
    uniform sampler2D lightMap; uniform float lightRange, lightCurve;
    #ifdef LIGHT_GAIN
      uniform sampler2D lightGain;
    #endif
  #endif
#endif
#if LAMPS > 0
  uniform vec4 lampAt[ LAMPS ]; uniform vec3 lampColor[ LAMPS ];
#endif
vec3 lightAt( vec3 p, vec3 n ) {
  vec3 sum = vec3( 0.0 );
  #ifdef BAKED
    sum = vLight;
    #ifdef LIGHT_MAP
      #ifdef LIGHT_GAIN
        vec3 part = texture2D( lightMap, vUvLight ).rgb * texture2D( lightGain, vUvLight ).r; sum += lightRange * part * part; // how bright it is around here, times what is left
      #else
        sum += lightRange * pow( texture2D( lightMap, vUvLight ).rgb, vec3( lightCurve ) );
      #endif
    #endif
  #else
    sum = vec3( 0.55, 0.58, 0.62 ) * ( 0.75 + 0.35 * n.y ); // no export of light yet: an even grey one
  #endif
  #if LAMPS > 0
    for ( int i = 0; i < LAMPS; i ++ ) { vec3 to = lampAt[ i ].xyz - p; float d2 = dot( to, to ), reach = lampAt[ i ].w; float fade = max( 0.0, 1.0 - d2 / ( reach * reach ) ); sum += lampColor[ i ] * max( 0.0, dot( n, to ) / sqrt( d2 ) ) * fade * fade / max( d2, 0.01 ); }
  #endif
  return sum;
}`;

// Into the screen: haze and the hall's curve. Into the floor's picture: plain light, and the height above the floor in place of the
// opacity, which tells the floor how far to smear it.
const END = /* glsl */`
  #ifdef TONE_MAPPING
    float away = distance( cameraPosition, vPlace ); color = mix( color, vec3( ${HAZE.color.map(g).join(', ')} ), ${g(HAZE.share)} * clamp( ( away - ${g(HAZE.near)} ) / ${g(HAZE.far)}, 0.0, 1.0 ) );
    gl_FragColor = vec4( color, alpha );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  #else
    if ( mirrorShare < 1.0 ) { float dot2 = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ); if ( dot2 >= mirrorShare ) discard; } // comes into the floor's picture as a fine pattern, which the floor smears
    #ifdef UNDER // the export leaves out the undersides, which nobody sees but the floor: there it sees the backs of the other faces, and those are dark
      if ( ! gl_FrontFacing ) color *= 0.05;
    #endif
    gl_FragColor = vec4( min( color, vec3( 24.0 ) ), alpha < 1.0 ? alpha : vPlace.y );
  #endif`;

const HEAD = /* glsl */`
#ifdef UNDER // the floor's picture: so bright that a coloured line keeps its colour in the floor, as in the drawn hall
  #define THROWN( k ) ( 0.5 + 0.5 * ( k ) )
#else
  #define THROWN( k ) ( k )
#endif
varying vec3 vPlace; centroid varying vec3 vNormal; varying vec2 vPicture;
#ifndef TONE_MAPPING
  uniform float mirrorShare;
#endif
${SKY}`;

// The small lamps over an exhibit: their light is in the map, and here they glint on what is smooth, so that lacquer, film and steel come
// alive when one moves. Whether a lamp gets to this point the map knows: where it is darker than the lamp alone would make it, there is shade.
// at.w: the lamp's width; to: where it looks, to.w: tangent of half its spread; power.w: what that spread gathers (as Blender counts it).
export const GLINT = /* glsl */`
#if GLINTS > 0
  uniform vec4 glintAt[ GLINTS ], glintTo[ GLINTS ], glintPower[ GLINTS ];
  float gleam( float rough, float wide, float nh, float nl, float nv ) {
    float a = rough * rough, b = min( 1.0, a + wide ), b2 = b * b, q = nh * nh * ( b2 - 1.0 ) + 1.0; // a wide lamp makes a wider and weaker spot
    return ( a * a ) / ( q * q ) * 0.5 / max( 1e-4, nl * sqrt( nv * nv * ( 1.0 - b2 ) + b2 ) + nv * sqrt( nl * nl * ( 1.0 - b2 ) + b2 ) );
  }
  vec3 glints( vec3 p, vec3 n, vec3 v, float nv, vec3 light, float rough, vec3 f0, float smooth1, float coat ) {
    vec3 sum = vec3( 0.0 );
    #ifdef LIVE
      const float sharp = 1.0;
    #else
      float sharp = 1.0 - smoothstep( 0.32, 0.5, rough ); // the sheen of dull surfaces is in around() already
    #endif
    for ( int i = 0; i < GLINTS; i ++ ) {
      vec3 to = glintAt[ i ].xyz - p; float d2 = dot( to, to ), d = sqrt( d2 ); vec3 l = to / d; float nl = dot( n, l ), face = - dot( l, glintTo[ i ].xyz ); if ( nl <= 0.0 || face <= 0.05 ) continue;
      vec3 e = glintPower[ i ].rgb * ( max( 0.0, glintTo[ i ].w - sqrt( 1.0 - min( 1.0, face * face ) ) / face ) * glintPower[ i ].w * face * nl / d2 );
      float alone = dot( e, vec3( 1.0 ) ); if ( alone < 1e-4 ) continue; e *= smoothstep( 0.35, 0.9, dot( light, vec3( 1.0 ) ) / alone );
      vec3 h = normalize( l + v ); float nh = max( 0.0, dot( n, h ) ), wide = 0.33 * glintAt[ i ].w / d, q = 1.0 - max( 0.0, dot( v, h ) ), q5 = q * q * q * q * q, over = coat * ( 0.04 + 0.96 * q5 );
      sum += e * ( sharp * gleam( rough, wide, nh, nl, nv ) * ( f0 + ( 1.0 - f0 ) * q5 ) * ( 1.0 - over ) + gleam( smooth1, wide, nh, nl, nv ) * over );
    }
    return min( sum, vec3( 12.0 ) );
  }
#endif`;

// The machine's own screen in its deck, shelf and side walls: a flat picture that a ray meets or misses, softer the duller the surface. No cube
// can have it there, because the cube is taken from the aisle. showHow: power, gamma, saturation, and 1 when there is a screen.
const SCREENED = /* glsl */`vec3 screened( vec3 ink, vec3 how ) { vec3 color = pow( ink, vec3( how.y ) ); float high = max( color.r, max( color.g, color.b ) ); return max( vec3( 0.0 ), high - ( high - color ) * how.z ) * how.x; }`;
const SHOWN = /* glsl */`
uniform sampler2D showPicture; uniform vec3 showAt, showWide, showHigh, showFace; uniform vec4 showHow;
${SCREENED}
vec4 shown( vec3 p, vec3 r, float rough ) {
  float t = dot( showAt - p, showFace ) / min( dot( r, showFace ), -1e-4 ); if ( dot( r, showFace ) > -1e-3 || t < 0.0 ) return vec4( 0.0 );
  vec2 half2 = vec2( length( showWide ), length( showHigh ) ); vec3 q = p + r * t - showAt; vec2 at = vec2( dot( q, showWide ), dot( q, showHigh ) ) / ( half2 * half2 );
  float soft = max( 0.004, 1.2 * rough * rough * t ); vec2 inside = 1.0 - smoothstep( 1.0 - soft / half2, 1.0 + soft / half2, abs( at ) ); float share = inside.x * inside.y; if ( share <= 0.0 ) return vec4( 0.0 );
  vec2 size = vec2( textureSize( showPicture, 0 ) ); return vec4( screened( textureLod( showPicture, 0.5 + 0.5 * at, max( 0.0, log2( 0.7 * soft / half2.x * size.x ) ) ).rgb, showHow.xyz ), share );
}`;

const PAINT = /* glsl */`
#ifdef SHEEN // the coat on a machine shows the lines of light under the ceiling as lines, that on the walls only their colours, wide and soft: the cube is taken from one place, and its lines lay on the panels as clouds
  #define CLEAR 0.12
#else
  #define CLEAR 0.004
#endif
#if defined( SHOWS ) && defined( COAT ) && defined( TONE_MAPPING )
  #define SHOW
#endif
varying vec3 vPaint; varying vec4 vSurface; varying float vSee, vThrown, vPlain;
${HEAD}
${LIGHT}
${GLINT}
#ifdef SIGN
  uniform vec3 signAt, signWide, signHigh, signLight;
#endif
#ifdef SHOW
${SHOWN}
#endif
#if defined( TOUCHED ) && ! defined( UNDER )
  // Cloth on the amplifiers, their covering, the leather of the bench, the grain of the rubber decks (touch in the palette's rows: 1, 2, 3, 4; the rubber takes the covering's file, wider). They lie by the place in the hall, along the machine they are on (touchWay),
  // so they need no coordinates of their own. The cloth is a factor on the row's colour; the two others only tilt the surface and change its gloss.
  varying float vTouch; uniform sampler2D touchCloth, touchCover, touchLeather; uniform vec2 touchWay; uniform float touchOn;
  void touched( inout vec3 paint, inout vec3 n, inout float rough, inout vec3 light, inout float plain ) {
    vec3 a = vec3( touchWay.x, 0.0, touchWay.y ), b = vec3( - touchWay.y, 0.0, touchWay.x ), p = vec3( dot( vPlace, a ), vPlace.y, dot( vPlace, b ) ), px = dFdx( p ), py = dFdy( p ), m = abs( vec3( dot( n, a ), n.y, dot( n, b ) ) );
    float tile = vTouch < 1.5 ? 0.12 : vTouch < 2.5 ? 0.16 : vTouch < 3.5 ? 0.7 : 0.3; bool rubber = vTouch > 3.5; vec2 at = p.xy, dx = px.xy, dy = py.xy; if ( m.y > 0.7 ) { at = p.xz; dx = px.xz; dy = py.xz; } else if ( m.x > m.z ) { at = p.zy; dx = px.zy; dy = py.zy; } at /= tile; dx /= tile; dy /= tile;
    if ( vTouch < 1.5 ) { float k = mix( textureGrad( touchCloth, at, dx, dy ).r, 0.54, smoothstep( 0.22, 0.42, 18.0 * max( length( dx ), length( dy ) ) ) ); /* 18 threads a tile: finer than about three points each they would crawl while one walks; 0.54: their middle */ paint *= mix( 1.0, 0.02 + 2.4 * k * k, touchOn ); return; }
    vec3 h; bool leather = vTouch > 2.5 && ! rubber; if ( leather ) h = vec3( textureGrad( touchLeather, at, dx, dy ).r, textureGrad( touchLeather, at + dx, dx, dy ).r, textureGrad( touchLeather, at + dy, dx, dy ).r ); else h = vec3( textureGrad( touchCover, at, dx, dy ).r, textureGrad( touchCover, at + dx, dx, dy ).r, textureGrad( touchCover, at + dy, dx, dy ).r );
    h = mix( h, vec3( leather ? 0.50 : 0.50 ), smoothstep( 0.6, 1.6, 256.0 * max( length( dx ), length( dy ) ) ) ); // finer than the picture's points it would crawl while one walks: there its middle
    vec2 step1 = ( h.yz - h.x ) * ( leather ? 0.002 : 0.0016 ) * touchOn; vec3 sx = dFdx( vPlace ), sy = dFdy( vPlace ), r1 = cross( sy, n ), r2 = cross( n, sx ); float area = dot( sx, r1 ); // the numbers: how high the grain is, in metres
    vec3 tilted = normalize( abs( area ) * n - sign( area ) * ( step1.x * r1 + step1.y * r2 ) ); light *= clamp( 1.0 + 1.6 * dot( tilted - n, normalize( vec3( 0.0, 1.0, 0.0 ) + 0.6 * a + 0.4 * n ) ), 0.45, 1.7 ); // the map's light has no grain: a slope that looks up gets more of it
    n = tilted; if ( leather ) plain = mix( plain, 0.04, touchOn ); if ( rubber ) { plain *= mix( 1.0, 0.7, touchOn ); paint *= mix( 1.0, 0.25 + 1.1 * h.x, touchOn ); return; } paint *= mix( 1.0, ( leather ? 0.55 : 0.3 ) + ( leather ? 0.62 : 1.4 ) * h.x, touchOn ); rough = clamp( rough - ( leather ? 0.16 : 0.12 ) * touchOn + ( 0.5 - h.x ) * 0.3 * touchOn, 0.2, 1.0 );
  }
#endif
#ifdef FEET
  // Machines that stand on this deck: x and z of the middle, the unit vector along the width; the colour of the tube round the foot; that of the side over it.
  // No sky cube knows how near they are, so the deck finds them itself: the glowing tube, the dark step under it, the pale rim, the painted side.
  uniform vec4 feetAt[ FEET ]; uniform vec3 feetTube[ FEET ], feetSide[ FEET ]; const vec2 FOOT = vec2( 0.737, 0.6255 );
  vec3 footed( vec3 place, vec3 r, float rough, vec3 seen ) {
    float flat1 = max( length( r.xz ), 1e-3 ); vec2 way = r.xz / flat1;
    for ( int i = 0; i < FEET; i ++ ) {
      vec4 foot = feetAt[ i ]; vec2 to = place.xz - foot.xy, p = vec2( dot( to, foot.zw ), dot( to, vec2( - foot.w, foot.z ) ) ), d = vec2( dot( way, foot.zw ), dot( way, vec2( - foot.w, foot.z ) ) ), e = max( abs( d ), 1e-3 );
      vec2 near = ( - sign( d ) * p - FOOT ) / e, out1 = ( - sign( d ) * p + FOOT ) / e; if ( min( out1.x, out1.y ) <= 0.0 ) continue; float t = max( max( near.x, near.y ), 0.0 ); // inside the tube's rectangle one looks at the dark step. How soft its side is counts from where the ray passes it: one that runs along the machine never meets it, and lay on the deck as a pale square with a hard edge
      float soft = 0.9 * rough * min( t, max( 0.0, - dot( p, d ) ) ) + 0.015, beside = FOOT.x * abs( d.y ) + FOOT.y * abs( d.x ) - abs( p.x * d.y - p.y * d.x ), h = place.y + r.y / flat1 * t, tall = 1.2 * rough * t + 0.012, off = ( h - 0.155 ) / tall;
      vec3 step1 = 0.05 * feetTube[ i ] + 0.01, look = mix( mix( step1, vec3( 0.55 ), smoothstep( - tall, tall, h - 0.23 ) ), feetSide[ i ], smoothstep( - tall, tall, h - 0.32 ) ) + feetTube[ i ] * min( 1.0, 0.02 / tall ) * exp( - off * off );
      seen = mix( seen, look, smoothstep( - soft, soft, beside ) );
    }
    return seen;
  }
#endif
#ifdef SHEEN
${CEILING}
  // The strips of light on the walls (x, z, from, to; see stripsOf()): the panels beside them are a little brighter towards them, which is all the drawing there is on a calm wall.
  uniform vec4 stripAt[ ${MOST_STRIPS} ];
  float beside( vec3 p, vec3 n ) { float sum = 0.0; for ( int i = 0; i < ${MOST_STRIPS}; i ++ ) { vec2 to = stripAt[ i ].xy - p.xz; float d2 = dot( to, to ); if ( d2 < 4.0 && abs( dot( to, n.xz ) ) < 0.2 ) sum += exp( - 2.6 * sqrt( d2 ) ) * smoothstep( -0.3, 0.6, p.y - stripAt[ i ].z ) * smoothstep( -0.3, 0.6, stripAt[ i ].w - p.y ); } return sum; }
#endif
void main() {
  vec3 v = normalize( cameraPosition - vPlace ), n = normalize( vNormal ), color; if ( dot( n, v ) < 0.0 ) n = -n; float c = max( dot( n, v ), 1e-3 ), alpha = 1.0;
  if ( vSurface.w > 0.5 ) { // a gas tube: pale in the middle, full colour at its edge; or an opal light
    float k = pow( c, 1.12 ); color = vSurface.w < 1.5 ? mix( vPaint, 0.55 * vPaint + 0.45, 0.62 * k ) * vSee * mix( 0.55, 1.5, k ) : vPaint * vSee;
    #ifndef TONE_MAPPING
      if ( vSurface.w < 1.5 ) color = vPaint * vSee * THROWN( vThrown ); // what mirrors sees the thrown light
    #endif
  } else {
    float ownRough = vSurface.x; vec3 paint = vPaint;
    #ifdef CLOTH // dry carbon cloth, two by two twill, tows of six millimetres; read at eight places of the point, and even grey where they are too small to be seen
      vec2 tow = vPicture * CLOTH, along = dFdx( tow ), down = dFdy( tow ); float pale = 0.0; for ( int i = 0; i < 8; i ++ ) { float k = float( i ); vec2 at = floor( tow + along * ( ( k + 0.5 ) / 8.0 - 0.5 ) + down * ( fract( k * 0.375 + 0.0625 ) - 0.5 ) ); pale += step( 0.49, fract( ( at.x + at.y ) * 0.25 ) ); }
      pale = mix( pale / 8.0, 0.5, smoothstep( 0.9, 2.0, max( length( along ), length( down ) ) ) ); paint *= mix( 0.65, 1.82, pale ); ownRough = mix( 0.62, 0.42, pale ); if ( ! gl_FrontFacing ) { gl_FragColor = vec4( vec3( 0.012 ), 1.0 ); return; }
    #endif
    vec3 nx = dFdx( n ), ny = dFdy( n ); float bend = min( 0.25 * ( dot( nx, nx ) + dot( ny, ny ) ), 0.03 ); // many turns within one point (hoses, small rims) mirror softly instead of glittering
    float rough = sqrt( ownRough * ownRough + bend ), smooth1 = sqrt( 0.02 + bend ), clear = sqrt( CLEAR + bend ), metal = vSurface.y, coat = vSurface.z, f = fresnel( c ); vec3 light = lightAt( vPlace, n ), r = reflect( -v, n );
    float plain = vPlain;
    #if defined( TOUCHED ) && ! defined( UNDER )
      if ( vTouch > 0.5 ) { touched( paint, n, rough, light, plain ); r = reflect( -v, n ); }
    #endif
    #if defined( SHEEN ) && defined( COAT )
      if ( abs( n.y ) < 0.3 ) light += vec3( 0.33, 0.37, 0.41 ) * beside( vPlace, n );
    #endif
    #ifndef TONE_MAPPING
      light += vThrown;
    #endif
    float open = clamp( dot( light, vec3( 0.5, 1.0, 0.4 ) ) * 1.6 + 0.12, 0.0, 1.0 ); // no bright mirror image where hardly any light gets in, nor where the machine itself is in the way
    #ifdef BAKED
      open *= smoothstep( 0.1, 0.8, vOpen );
    #endif
    #ifndef LIVE
      open *= 1.0 - metal * smoothstep( 0.2, -0.3, n.y ); // bare metal that looks down sees its own machine, not the hall's floor
    #endif
    #ifdef LIVE
      open *= mix( mix( 0.4, 0.95, metal ), 1.0, max( smoothstep( -0.35, 0.05, r.y ), smoothstep( 2.0, 3.0, vPlace.y ) ) ); // low down the machine's own deck is in the way
    #endif
    vec3 f0 = mix( vec3( plain ), paint, metal ); f0 += ( max( vec3( min( 1.0, 25.0 * plain ) * ( 1.0 - rough ) ), f0 ) - f0 ) * f;
    float over = coat * ( 0.04 + 0.96 * f ) * open; float free = mix( open, 1.0, metal ); bool above = false; vec3 seen, film; // what the machine itself hides is as bright as the face: only metal goes dark there. A dull surface mirrors the light that falls on it, which knows already what is hidden (skirts glow in the colour of the tube at their foot)
    #ifdef SHEEN
      above = n.y < -0.7 && vPlace.y > 4.0; if ( above ) { seen = ceilingSheen( vPlace ); film = skyLook( vPlace, r, clear ); }
    #endif
    if ( ! above ) {
      #ifdef COAT
        seen = mirrored( vPlace, r, rough, light, free, metal ) * mix( 1.0, 0.25 + 0.75 * open, metal ); film = skyLook( vPlace, r, clear );
      #else
        seen = film = mirrored( vPlace, r, mix( rough, smooth1, coat * 0.7 ), light, free, metal ) * mix( 1.0, 0.25 + 0.75 * open, metal );
        #ifdef SHEEN
          film = skyLook( vPlace, r, clear );
        #endif
      #endif
    }
    #ifdef FEET
      if ( n.y > 0.9 ) seen = footed( vPlace, r, rough, seen );
    #endif
    #ifdef SHOW
      if ( showHow.w > 0.0 ) { vec4 sharp = shown( vPlace, r, smooth1 ), dull = shown( vPlace, r, rough );
        #ifdef BAKED // not low down where the machine's own deck lies between
          float bare = max( smoothstep( 0.2, 0.5, vOpen ), smoothstep( 0.4, 0.6, vPlace.y ) ); sharp.a *= bare; dull.a *= bare;
        #endif
        film = mix( film, sharp.rgb, sharp.a ); over = mix( over, coat * ( 0.04 + 0.96 * f ), sharp.a ); seen = mix( seen, dull.rgb, dull.a );  }
    #endif
    color = ( paint * ( 1.0 - metal ) * light * ( 1.0 - f0 ) + seen * f0 ) * ( 1.0 - over ) + film * over;
    #ifdef SIGN // the machine's own lit sign over it, as wide and soft as the surface is rough; cloth, with its thousand small turns, has it all over
      #ifdef CLOTH
        #define SPREAD 4.2
        #define SHINE 26.0
      #else
        #define SPREAD 1.2
        #define SHINE 7.0
      #endif
      { vec3 side = normalize( cross( signWide, signHigh ) ); float to = dot( r, side ), t = dot( signAt - vPlace, side ) / ( abs( to ) < 1e-3 ? 1e-3 : to ), near = dot( signAt - vPlace, r ), flat1 = smoothstep( 0.45, 0.15, abs( to ) ); t = mix( t, near, flat1 ); /* a ray along the sign's own plane: where it comes closest */ if ( t > 0.0 ) { vec3 q = vPlace + r * t - signAt; float soft = SPREAD * rough * t; vec2 half2 = vec2( length( signWide ), length( signHigh ) ), off = ( abs( vec2( dot( q, signWide ), dot( q, signHigh ) ) / half2 ) - half2 ) / soft, part = min( vec2( 1.0 ), 2.0 * half2 / soft ) * ( 1.0 - smoothstep( -1.0, 1.0, off ) ); color += smoothstep( 0.1, 0.5, t ) * mix( 1.0, 1.0 - smoothstep( 0.0, 1.0, abs( dot( q, side ) ) / soft ), flat1 ) * SHINE * vec3( 1.3, 1.08, 1.0 ) * signLight * part.x * part.y * f0 * ( 1.0 - over ); } }
    #endif
    #if GLINTS > 0
      { vec3 shine = glints( vPlace, n, v, c, light, rough, mix( vec3( vPlain ), paint, metal ), smooth1, coat );
        #ifdef BAKED
          shine *= smoothstep( 0.1, 0.35, vOpen );
        #endif
        color += shine; }
    #endif
  }
${END}
}`;

const PRINT = /* glsl */`
uniform sampler2D picture; uniform float own;
${HEAD}
${LIGHT}
void main() {
  vec3 v = normalize( cameraPosition - vPlace ), n = normalize( vNormal ); if ( dot( n, v ) < 0.0 ) n = -n; float c = max( dot( n, v ), 1e-3 ), alpha = 1.0;
  vec3 ink = texture2D( picture, vPicture ).rgb, color = ink * ( lightAt( vPlace, n ) + own ) + skyLook( vPlace, reflect( -v, n ), 0.4 ) * ( 0.008 + 0.25 * fresnel( c ) );
${END}
}`;

// A clear sheet with light in it: crinkled film, the amber strips of a welding booth. `metal` says how much of it is milky; the milky part
// takes the light that falls on it, the rest lets through what is behind, less where one looks along it. All of it as measured by the drawn hall.
// Film is all small creases: it mirrors the hall only as a pale shimmer, and where a crease looks at the lines of light above, it glitters.
const FILM = /* glsl */`
varying vec3 vPaint; varying vec4 vSurface; varying float vSee, vThrown, vPlain;
${HEAD}
${LIGHT}
${GLINT}
void main() {
  vec3 v = normalize( cameraPosition - vPlace ), n = normalize( vNormal ), light = lightAt( vPlace, n ), color; if ( dot( n, v ) < 0.0 ) n = -n; float alpha, milky = vSurface.y;
  if ( vSurface.z > 0.5 ) { // a smooth strip
    float c = max( dot( n, v ), 1e-3 ), shine = 0.04 + 0.96 * pow( 1.0 - c, 5.0 ); alpha = 1.0 - ( 1.0 - shine ) * ( 1.0 - milky ) * dot( vPaint, vec3( 0.3333 ) );
    color = skyLook( vPlace, reflect( -v, n ), vSurface.x ) * shine + vPaint * light * milky * 0.9 * ( 1.0 - shine );
    #if GLINTS > 0
      color += glints( vPlace, n, v, c, light, vSurface.x, vec3( shine ), 1.0, 0.0 );
    #endif
  } else {
    vec3 q = vPlace * vec3( 62.0, 72.0, 34.0 ), slope = vec3( 0.0 ); float size = 1.0, dot1 = length( fwidth( q ) );
    for ( int i = 0; i < 4; i ++ ) { q = mat3( 0.36, 0.80, -0.48, -0.80, 0.52, 0.29, 0.48, 0.29, 0.83 ) * q * 1.8 + 1.7; vec3 turn = q + 1.6 * sin( 0.6 * q.yzx ); slope += size * ( 1.0 - smoothstep( 0.8, 2.6, dot1 ) ) * cos( turn ); size *= 0.85; dot1 *= 1.8; }
    vec3 crease = normalize( n + 0.30 * slope ), soft = normalize( n + 0.13 * slope ); float c = max( dot( soft, v ), 1e-3 ), edge = 1.0 - pow( c, 0.84 ); vec3 seen = skyLook( vPlace, reflect( -v, soft ), 0.6 ); seen = mix( seen, vec3( dot( seen, vec3( 0.25, 0.6, 0.15 ) ) ), 0.6 );
    float up = max( 0.0, dot( crease, normalize( v + vec3( 0.0, 1.0, 0.0 ) ) ) ), glitter = pow( up, 34.0 ), fold = 0.5 + 0.5 * clamp( 0.55 * slope.y + 0.35 * slope.x, -1.0, 1.0 ); vec3 lines = mix( vec3( 0.25, 1.0, 0.42 ), vec3( 1.0 ), smoothstep( -0.35, 0.35, slope.x ) );
    float band = smoothstep( 0.86, 0.985, dot( n, normalize( v + vec3( 0.0, 1.0, 0.0 ) ) ) ) * smoothstep( -0.1, 0.9, slope.x + 0.6 * slope.z ); // along its top the green lines of the ceiling, broken by the creases
    alpha = 0.66 + 0.27 * edge; color = vPaint * vec3( 0.90, 1.0, 0.93 ) * light * milky * mix( 0.42, 0.95, fold ) * ( 0.8 + 0.5 * edge ) + seen * ( 0.14 + 0.40 * edge ) + 2.4 * lines * glitter * smoothstep( 0.0, 0.5, n.y ) + vec3( 0.16, 0.80, 0.30 ) * band; alpha = min( 1.0, alpha + 0.4 * glitter + 0.3 * band );
  }
  color /= alpha;
${END}
}`;

// A ray of light, a sheet as wide as the ray: it thins out along its way (picture.x from 0 to 1), and covers what is behind it as much as it shines.
const BEAM = /* glsl */`
varying vec3 vPaint; varying float vSee;
${HEAD}
void main() { vec3 color = vPaint * 3.0 * max( vSee, 0.6 ); float alpha = pow( max( 0.0, 1.0 - vPicture.x ), 1.0 ) * min( 1.0, 4.0 * vSee );
${END}
}`;

const SCREEN = /* glsl */`
uniform sampler2D picture; uniform float power, gamma, saturation; uniform vec2 wave;
${SCREENED}
${HEAD}
void main() {
  vec3 v = normalize( cameraPosition - vPlace ), n = normalize( vNormal ); float c = max( abs( dot( n, v ) ), 1e-3 ), alpha = 1.0;
  vec3 color = screened( texture2D( picture, vPicture ).rgb, vec3( power, gamma, saturation ) );
  // the screens are on: every few seconds a band of light goes over each, one after the other through the hall. wave: where it is (turns), and how strong
  float band = abs( fract( dot( vPlace, vec3( 0.11, 0.075, -0.05 ) ) - wave.x ) - 0.5 ) * 9.0; color += wave.y * ( 0.05 + 0.16 * color ) * smoothstep( 0.0, 1.0, band - 3.75 ) ;
  #ifdef TONE_MAPPING
    color += skyLook( vPlace, reflect( -v, n ), 0.3 ) * ( 0.01 + 0.5 * fresnel( c ) );
  #endif
${END}
}`;

// A pane adds what it mirrors to what is behind it, before the colour curve: over a bright wall that is next to nothing, over a dark one all of it.
// The larger of the two (see glass()) comes closest to that; laid over by its share the pane was a grey veil. Where no machine stands in the
// way, the picture of the bare room, twice as fine, says what is mirrored.
const GLASS = /* glsl */`
${HEAD}
uniform samplerCube behind; uniform vec3 behindAt; uniform float behindSize, behindMix;
void main() {
  vec3 v = normalize( cameraPosition - vPlace ), n = normalize( vNormal ); if ( dot( n, v ) < 0.0 ) n = -n; float c = max( dot( n, v ), 1e-3 ), alpha = 1.0;
  vec3 r = reflect( -v, n ), color = skyLook( vPlace, r, 0.05 ); r += vec3( equal( r, vec3( 0.0 ) ) ) * 1e-4;
  vec3 way = skyWay( vPlace, r, behindAt ), soft = skyOn * textureLod( behind, way, LEAST + 0.5 + log2( behindSize / skySize ) ).rgb, off = abs( soft - color ) / ( soft + color + 0.05 );
  color = mix( color, skyOn * textureLod( behind, way, 0.0 ).rgb, behindMix * smoothstep( 0.3, 0.1, max( off.r, max( off.g, off.b ) ) ) ) * ( 0.07 + 0.93 * fresnel( c ) );
${END}
  // what is mirrored is light on top of what stands behind the pane. The picture is past the tone curve by then: this and the screen blend below give nearly the sum the light itself would
  #ifdef TONE_MAPPING
    vec3 s = gl_FragColor.rgb * gl_FragColor.rgb; gl_FragColor.rgb = min( vec3( 1.0 ), 1.3 * s / ( 1.0 + 0.3 * s ) );
  #else
    gl_FragColor.rgb = min( vec3( 1.0 ), gl_FragColor.rgb );
  #endif
}`;

const FAR = /* glsl */`
centroid varying vec4 vSeen;
#ifdef PICTURE
  uniform sampler2D picture;
#endif
${HEAD}
void main() {
  vec3 color = vSeen.rgb; float alpha = 1.0;
  #ifdef PICTURE
    color *= texture2D( picture, vPicture ).rgb;
  #endif
  #ifdef TONE_MAPPING
    if ( vSeen.a < 0.79 ) { vec3 v = normalize( cameraPosition - vPlace ), n = normalize( vNormal ); if ( dot( n, v ) < 0.0 ) n = -n; float c = max( dot( n, v ), 1e-3 ); color += skyLook( vPlace, reflect( -v, n ), 1.0 - 0.85 * vSeen.a ) * vSeen.a * ( 0.05 + 0.9 * fresnel( c ) ); }
  #else
    #ifdef UNDER // a tube is pale in its middle for the eye, not for what mirrors it
      if ( vSeen.a > 0.79 ) { float low = min( color.r, min( color.g, color.b ) ), top = max( color.r, max( color.g, color.b ) ); color -= 0.85 * low * ( 1.0 - low / max( top, 1e-3 ) ); }
    #endif
    if ( vSeen.a > 0.79 ) color *= THROWN( max( 1.0, ( vSeen.a - 0.8 ) * 80.0 ) );
  #endif
${END}
}`;

const FLOOR = /* glsl */`
varying vec3 vPaint; varying vec4 vSurface; varying float vSee, vThrown, vPlain;
#ifdef MIRROR
  uniform sampler2D mirror; uniform vec2 mirrorSize, canvasSize; uniform float mirrorLens, mirrorOn;
#endif
${HEAD}
${LIGHT}
void main() {
  vec3 v = cameraPosition - vPlace; float d = length( v ), alpha = 1.0; v /= d; float c = max( v.y, 1e-3 ), share = 0.055 + min( 0.56, 1.054 * exp( -5.5 * c ) ); // how much the drawn floor mirrors at this angle, read off it
   vec3 light = lightAt( vPlace, vec3( 0.0, 1.0, 0.0 ) ), seen;
  #ifdef MIRROR
    // Where the mirrored thing touches the floor it is sharp, higher up it is smeared, and more so up and down than across, as on polished resin.
    vec2 at = vec2( gl_FragCoord.x / canvasSize.x, 1.0 - gl_FragCoord.y / canvasSize.y ); vec2 px = 1.0 / mirrorSize; // the height round about, from four places: read once, a slanting line of light becomes a row of dashes
    float high = max( 0.0, 0.25 * ( textureLod( mirror, at + px * vec2( 2.0, 6.0 ), 3.0 ).a + textureLod( mirror, at + px * vec2( -6.0, 2.0 ), 3.0 ).a + textureLod( mirror, at - px * vec2( 2.0, 6.0 ), 3.0 ).a + textureLod( mirror, at + px * vec2( 6.0, -2.0 ), 3.0 ).a ) ), t = high / c, spread = GLOSS * t / ( d + t ) * mirrorLens * mirrorSize.y, narrow = clamp( c, 0.12, 1.0 ), fine = 2.6 * spread * sqrt( narrow / float( TAPS ) );
    seen = vec3( 0.0 ); float turn = 6.2832 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
    for ( int i = 0; i < TAPS; i ++ ) { float k = float( i ), u = ( k + 0.5 ) / float( TAPS ), a = 2.4 * k + turn, q = min( 4.5, sqrt( u / ( 1.0 - u ) ) ); seen += min( textureLod( mirror, at + q * spread * vec2( narrow * cos( a ), sin( a ) ) / mirrorSize, max( 0.0, log2( fine / max( 0.1, 1.0 - u ) ) ) ).rgb, vec3( mix( 8.0, 1.3, smoothstep( 0.35, 0.8, u ) ) ) ); } // as polished resin spreads light: most of it close to the mirrored point, a little far out, and there it is read coarser, and a lamp counts for less, or it would lie round itself as a grain of single points. Turned from tap to tap and from point to point, so that no row of points and no ladder shows
    seen /= float( TAPS ); share *= mirrorOn; // for the cube the floor is its own colour: its picture is for the visitor's eye alone
  #else
    seen = skyLook( vPlace, reflect( -v, vec3( 0.0, 1.0, 0.0 ) ), 0.14 );
  #endif
  vec3 color = vPaint * light * ( 1.0 - share ) + seen * share * MIRROR_GAIN;
${END}
}`;

// The room behind everything in the floor's picture: a cube of its own on the inside of a box, one drawing, and in it the lamps (hall-panes.js).
// That cube holds only what the floor does not mirror by itself, else the machines stood there twice, the second time on the wrong spot.
const BACKDROP = /* glsl */`
uniform samplerCube behind, behindWas; uniform vec3 behindAt, behindWasAt; uniform float behindMix;
varying vec4 vPane; varying vec3 vPaneWay;
${HEAD}
#ifdef SHEEN
${CEILING}
#endif
void main() {
  if ( vPane.w > 0.0 ) { vec3 v = normalize( cameraPosition - vPlace ), way = normalize( vPaneWay ); float c = dot( v, way ); gl_FragColor = vec4( vPane.rgb * ( c > 0.02 ? max( 0.0, vPane.w - sqrt( 1.0 - min( 1.0, c * c ) ) / c ) * length( vPaneWay ) : 0.0 ), vPlace.y ); }
  #ifdef SHEEN // the cube sees the ceiling through the tubes that hang under it; here it is without them, they are drawn where they hang
    else if ( vPlace.y > 4.49 ) { float f = 0.04 + 0.36 * fresnel( abs( normalize( cameraPosition - vPlace ).y ) ); gl_FragColor = vec4( sheenColor * plan( 0.0, planAt( vPlace ) ) * ( 1.0 - f ) + ceilingSheen( vPlace ) * f, vPlace.y ); }
  #endif
  else { vec3 seen = textureLod( behind, vPlace - behindAt, 0.0 ).rgb; if ( behindMix < 1.0 ) seen = mix( textureLod( behindWas, vPlace - behindWasAt, 0.0 ).rgb, seen, behindMix ); gl_FragColor = vec4( seen * skyOn, vPlace.y ); }
}`;

// A soft halo round a tube: the tube once more, blown up, brightest where one looks straight at it and gone at its edge, added to what is
// behind. No filter over the whole picture, and it costs only the points it covers.
// Grown to the sides only, not towards the eye: a tube on the wall else shines through the back of a case that stands before it.
const HALO_VERTEX = /* glsl */`
attribute float _mat; uniform highp sampler2D palette; varying vec3 vGlow, vPlace, vNormal; uniform float width;
void main() {
  vec4 place = modelMatrix * vec4( position, 1.0 ), tint = texelFetch( palette, ivec2( int( _mat + 0.5 ), 0 ), 0 ); vNormal = normalize( mat3( modelMatrix ) * normal ); vec3 v = normalize( cameraPosition - place.xyz ); vPlace = place.xyz + 0.008 * v + ( vNormal - dot( vNormal, v ) * v ) * width * ( 1.0 + 0.04 * distance( cameraPosition, place.xyz ) ); vGlow = tint.rgb * tint.a;
  gl_Position = projectionMatrix * viewMatrix * vec4( vPlace, 1.0 );
}`;
const HALO = /* glsl */`
varying vec3 vGlow, vPlace, vNormal; uniform float strength;
void main() { float c = max( 0.0, dot( normalize( vNormal ), normalize( cameraPosition - vPlace ) ) ); gl_FragColor = vec4( vGlow * strength * c * c * c * c, 1.0 ); }`;

// The point of light of a welding arc: a small star that always looks at the visitor. The arc itself is a ball of 9 mm.
const STAR_VERTEX = /* glsl */`
attribute vec2 corner; varying vec2 vCorner; uniform float width;
void main() { vCorner = corner; vec4 place = viewMatrix * modelMatrix * vec4( position, 1.0 ); float r = width * ( 1.0 + 0.12 * length( place.xyz ) ); place.xy += corner * r; place.xyz *= 1.0 - 0.08 / length( place.xyz ); gl_Position = projectionMatrix * place; }`;
const STAR = /* glsl */`
varying vec2 vCorner;
void main() { float d = length( vCorner ), soft = max( 0.0, 1.0 - d ); vec2 a = abs( vCorner ); float rays = max( 0.0, 1.0 - 26.0 * min( a.x, a.y ) ) * soft * soft; gl_FragColor = vec4( vec3( 0.80, 0.91, 1.0 ) * ( 1.4 * exp( - 70.0 * d * d ) + 0.5 * soft * soft * soft + 0.35 * rays ), 1.0 ); }`;
// What of a painted mesh shines as hard as an arc, as one star in the middle of it; null if nothing does.
export function starOf(geometry, rows) {
  const { _mat, position } = geometry.attributes, { index } = geometry; if (!_mat || !index) return null; const at = new THREE.Vector3(), p = new THREE.Vector3(); let n = 0;
  for (let i = 0; i < index.count; i++) { const v = index.getX(i); if (rows[_mat.getX(v)]?.see > 50) { at.add(p.fromBufferAttribute(position, v)); n++; } }
  if (!n) return null; at.divideScalar(n); const star = new THREE.BufferGeometry(); star.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => at.toArray()), 3)); star.setAttribute('corner', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); star.setIndex([0, 1, 2, 0, 2, 3]); star.boundingSphere = new THREE.Sphere(at.clone(), 1e-3); return star;
}

// The tubes of a painted mesh as a shape of their own, every point once with the mean of its directions, so that the blown-up shell has no
// gaps; null if there is none. Letters and lit faces are of the same paint but not round: a piece counts as a tube when its surface looks
// to all sides, so that its directions cancel out, and when it is long enough (`least`, in the units of the corners).
export function tubesOf(geometry, rows, least = 0) {
  const { _mat, position, normal } = geometry.attributes, { index } = geometry; if (!_mat || !index) return null;
  const triangles = [], points = new Map(), at = [], look = [], mat = [], root = [], find = (i) => { while (root[i] !== i) { root[i] = root[root[i]]; i = root[i]; } return i; };
  const known = new Int32Array(position.count).fill(-1), whole = (v) => Math.round(v * 65535), one = (x, y, z) => (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > 65535 ? `${x} ${y} ${z}` : ((x + 65535) * 131071 + y + 65535) * 131071 + z + 65535); // a place as one number; text only for what lies outside of -1 to 1, because it is ten times as slow
  const point = (v) => { let i = known[v]; if (i < 0) { const x = position.getX(v), y = position.getY(v), z = position.getZ(v), key = one(whole(x), whole(y), whole(z)); i = points.get(key); if (i === undefined) { i = root.length; points.set(key, i); root.push(i); at.push(x, y, z); look.push(0, 0, 0); mat.push(_mat.getX(v)); } known[v] = i; } look[3 * i] += normal.getX(v); look[3 * i + 1] += normal.getY(v); look[3 * i + 2] += normal.getZ(v); return i; };
  for (let i = 0; i < index.count; i += 3) { if (rows[_mat.getX(index.getX(i))]?.kind !== 'neon') continue; const t = [point(index.getX(i)), point(index.getX(i + 1)), point(index.getX(i + 2))]; t.at = i; triangles.push(t); const r = find(t[0]); root[find(t[1])] = r; root[find(t[2])] = r; }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), pieces = new Map(), own = [];
  for (const t of triangles) {
    a.fromArray(at, 3 * t[0]); b.fromArray(at, 3 * t[1]).sub(a); c.fromArray(at, 3 * t[2]).sub(a); b.cross(c); const r = find(t[0]), piece = pieces.get(r) || { sum: new THREE.Vector3(), area: 0, box: new THREE.Box3(), way: new Float64Array(6) }, l = b.length() || 1e-12; piece.sum.add(b); piece.area += l; [b.x * b.x, b.y * b.y, b.z * b.z, b.x * b.y, b.x * b.z, b.y * b.z].forEach((v, k) => { piece.way[k] += v / l; }); piece.box.expandByPoint(a); pieces.set(r, piece);
  }
  // the share of the surface that looks along one line: a half for a tube, nearly all of it for a slab or a letter
  for (const piece of pieces.values()) { const w = piece.way; a.set(1, 0.9, 0.8); for (let i = 0; i < 24; i++) { a.set(w[0] * a.x + w[3] * a.y + w[4] * a.z, w[3] * a.x + w[1] * a.y + w[5] * a.z, w[4] * a.x + w[5] * a.y + w[2] * a.z); piece.main = a.length() / piece.area; a.normalize(); } piece.tube = piece.sum.length() < 0.2 * piece.area && piece.main < 0.68 && piece.box.getSize(b).length() > least; }
  const renumber = new Map(), place = [], normals = [], paint = [], taken = new Set();
  for (const t of triangles) { if (!pieces.get(find(t[0])).tube) continue; taken.add(t.at); for (const i of t) { let k = renumber.get(i); if (k === undefined) { k = place.length / 3; renumber.set(i, k); place.push(at[3 * i], at[3 * i + 1], at[3 * i + 2]); a.fromArray(look, 3 * i).normalize(); normals.push(a.x, a.y, a.z); paint.push(mat[i]); } own.push(k); } }
  if (!own.length) return null; const tubes = new THREE.BufferGeometry(); for (const [name, list, wide] of [['position', place, 3], ['normal', normals, 3], ['_mat', paint, 1]]) tubes.setAttribute(name, new THREE.Float32BufferAttribute(list, wide)); tubes.setIndex(own); tubes.computeBoundingSphere(); tubes.userData.rest = () => { const rest = []; for (let i = 0; i < index.count; i += 3) if (!taken.has(i)) rest.push(index.getX(i), index.getX(i + 1), index.getX(i + 2)); return rest; }; return tubes; // rest: the corners of everything else
}

// The upright ones among these tubes: x, z, where they begin and end (`matrix` puts them into the hall).
export function stripsOf(tubes, matrix, out) {
  const p = new THREE.Vector3(), { position } = tubes.attributes, found = []; for (let i = 0; i < position.count; i++) { p.fromBufferAttribute(position, i).applyMatrix4(matrix); let one = found.find((s) => Math.hypot(s.x / s.n - p.x, s.z / s.n - p.z) < 0.12); if (!one) found.push(one = { x: 0, z: 0, n: 0, low: p.y, high: p.y }); one.x += p.x; one.z += p.z; one.n++; one.low = Math.min(one.low, p.y); one.high = Math.max(one.high, p.y); }
  const strips = found.filter((s) => s.high - s.low > 1).slice(0, MOST_STRIPS); out.forEach((v, i) => { const s = strips[i]; if (s) v.set(s.x / s.n, s.z / s.n, s.low, s.high); else v.set(0, 99, 0, 0); }); return strips.length;
}

export const MOST_GLINTS = 4;
export function glintsOf(lamps) {
  const at = [], to = [], power = []; for (let i = 0; i < MOST_GLINTS; i++) {
    const lamp = lamps[i]; if (!lamp) { at.push(new THREE.Vector4(0, 99, 0, 0)); to.push(new THREE.Vector4(0, 1, 0, 0)); power.push(new THREE.Vector4()); continue; }
    const half = Math.min(lamp.spread / 2, 1.55), tan = Math.tan(half), e = lamp.watts / Math.PI ** 2; at.push(new THREE.Vector4(...lamp.at, lamp.size)); to.push(new THREE.Vector4(...lamp.to, tan)); power.push(new THREE.Vector4(...lamp.color.map((v) => v * e), 1 / (tan - half)));
  }
  return { glintAt: { value: at }, glintTo: { value: to }, glintPower: { value: power } };
}

// The place for a machine's screen among the values of its paint; empty until the screen is there.
export const showOf = () => ({ showPicture: { value: null }, showAt: { value: new THREE.Vector3() }, showWide: { value: new THREE.Vector3(1, 0, 0) }, showHigh: { value: new THREE.Vector3(0, 1, 0) }, showFace: { value: new THREE.Vector3(0, 0, 1) }, showHow: { value: new THREE.Vector4() } });
// Fills it from the screen's mesh: middle and half sides from where its picture lies on it (a bent screen counts as flat). The largest of several counts. Answers whether it was taken.
export function showScreen(show, geometry, matrix, screen) {
  const { position, normal, uv } = geometry.attributes, n = position.count, p = new THREE.Vector3(), face = new THREE.Vector3(), mean = new THREE.Vector3(); let u = 0, v = 0; for (let i = 0; i < n; i++) { mean.add(p.fromBufferAttribute(position, i)); u += uv.getX(i) / n; v += uv.getY(i) / n; if (normal) face.add(p.fromBufferAttribute(normal, i)); } mean.divideScalar(n);
  let uu = 0, vv = 0, uw = 0; const pu = new THREE.Vector3(), pv = new THREE.Vector3(); for (let i = 0; i < n; i++) { const a = uv.getX(i) - u, b = uv.getY(i) - v; p.fromBufferAttribute(position, i).sub(mean); uu += a * a; vv += b * b; uw += a * b; pu.addScaledVector(p, a); pv.addScaledVector(p, b); }
  const d = uu * vv - uw * uw; if (!(d > 1e-9)) return false; const wide = new THREE.Vector3().addScaledVector(pu, vv / d).addScaledVector(pv, -uw / d), high = new THREE.Vector3().addScaledVector(pv, uu / d).addScaledVector(pu, -uw / d);
  mean.addScaledVector(wide, 0.5 - u).addScaledVector(high, 0.5 - v).applyMatrix4(matrix); const turn = new THREE.Matrix3().setFromMatrix4(matrix); wide.multiplyScalar(0.5).applyMatrix3(turn); high.multiplyScalar(0.5).applyMatrix3(turn); const side = new THREE.Vector3().crossVectors(wide, high).normalize(); if (face.applyMatrix3(turn).dot(side) < 0) side.negate();
  const how = show.showHow.value; if (how.w && wide.length() * high.length() < 0.99 * show.showWide.value.length() * show.showHigh.value.length()) return false;
  show.showAt.value.copy(mean); show.showWide.value.copy(wide); show.showHigh.value.copy(high); show.showFace.value.copy(side); const { picture, power, gamma, saturation } = screen.uniforms; show.showPicture.value = picture.value; how.set(power.value, gamma.value, saturation.value, 1); return true;
}

const feetOf = (feet) => (feet ? { feetAt: { value: feet.map((f) => new THREE.Vector4(...f.at, ...f.along)) }, feetTube: { value: feet.map((f) => new THREE.Vector3(...f.tube)) }, feetSide: { value: feet.map((f) => new THREE.Vector3(...f.side)) } } : {});
const signLit = (sign) => (sign ? { signAt: { value: new THREE.Vector3(...sign.at) }, signWide: { value: new THREE.Vector3(...sign.wide) }, signHigh: { value: new THREE.Vector3(...sign.high) }, signLight: { value: new THREE.Vector3(...sign.color) } } : {});

export function createMaterials({ palette, sheen = null }) {
  const table = paletteTexture(palette), made = new Set(), blank = new THREE.CubeTexture(), even = new THREE.DataTexture(new Uint8Array([128]), 1, 1, THREE.RedFormat); even.needsUpdate = true;
  // One set of values for all shaders: change it once and every surface follows.
  const shared = {
    palette: { value: table }, behind: { value: blank }, behindAt: { value: new THREE.Vector3() }, behindSize: { value: 128 }, sky: { value: blank }, skyAt: { value: new THREE.Vector3(0, 1.8, -5.5) }, skyLow: { value: new THREE.Vector3(-8.5, 0, -22.1) }, skyHigh: { value: new THREE.Vector3(8.5, 4.5, 0) }, skySize: { value: 256 }, skyOn: { value: 0 },
    skyWas: { value: blank }, skyWasAt: { value: new THREE.Vector3() }, skyMix: { value: 1 }, behindWas: { value: blank }, behindWasAt: { value: new THREE.Vector3() }, behindMix: { value: 1 },
    lampAt: { value: Array.from({ length: MOST_LAMPS }, () => new THREE.Vector4(0, 0, 0, 1)) }, lampColor: { value: Array.from({ length: MOST_LAMPS }, () => new THREE.Color(0, 0, 0)) },
    stripAt: { value: Array.from({ length: MOST_STRIPS }, () => new THREE.Vector4(0, 99, 0, 0)) },
    touchCloth: { value: even }, touchCover: { value: even }, touchLeather: { value: even }, touchOn: { value: 0 },
    sheen: { value: null }, sheenBox: { value: new THREE.Vector4() }, sheenEyes: { value: new THREE.Vector3() }, sheenColor: { value: new THREE.Vector3() }, sheenPlan: { value: new THREE.Vector2() },
    wave: { value: new THREE.Vector2() },
    mirror: { value: null }, mirrorSize: { value: new THREE.Vector2(1, 1) }, canvasSize: { value: new THREE.Vector2(1, 1) }, mirrorLens: { value: 1 }, mirrorOn: { value: 1 }, mirrorShare: { value: 1 },
  };
  if (sheen) { const [x0, y0, x1, y1] = sheen.box; shared.sheenBox.value.set(x0, y0, 1 / (x1 - x0), 1 / (y1 - y0)); shared.sheenEyes.value.set(...sheen.eyes, sheen.plans - 1); shared.sheenColor.value.set(...sheen.color); shared.sheenPlan.value.set(0.5 / sheen.wide, sheen.range); }
  const settings = { coat: true, mirror: false, taps: 3, lamps: 0, glints: 0, gloss: 0.01, gain: 1 };
  const words = (kind, s = settings) => ({ LAMPS: s.lamps, ...(kind === 'paint' || kind === 'film' ? { GLINTS: s.glints } : {}), ...(s.coat && kind === 'paint' ? { COAT: 1 } : {}), ...(s.coat || kind === 'glass' ? { SMOOTH: 1 } : {}), ...(kind === 'floor' ? { TAPS: Math.max(1, s.taps), GLOSS: g(s.gloss), MIRROR_GAIN: g(s.gain), ...(s.mirror ? { MIRROR: 1 } : {}) } : {}) });
  function make(kind, fragmentShader, defines, uniforms = {}, more = {}) {
    const { vertexShader = VERTEX, ...rest } = more, material = new THREE.ShaderMaterial({ name: `hall-${kind}`, vertexShader, fragmentShader, uniforms: { ...shared, ...uniforms }, defines: { ...defines, ...words(kind) }, ...rest });
    material.uniforms.toneMappingExposure ??= { value: 1 }; material.userData = { kind, fixed: defines }; made.add(material); return material;
  }
  const lightOf = (light) => (light ? { defines: { BAKED: 1, ...(light.texture ? { LIGHT_MAP: 1 } : {}), ...(light.gainMap ? { LIGHT_GAIN: 1 } : {}) }, uniforms: { lightGain: { value: light.gainMap || null }, lightMap: { value: light.texture || null }, lightRange: { value: light.range }, lightCurve: { value: light.curve }, vertexRange: { value: light.vertexRange } } } : { defines: {}, uniforms: {} });
  const lit = (kind, text, defines, light, uniforms = {}, more = {}) => { const l = lightOf(light); return make(kind, text, { ...defines, ...l.defines }, { ...l.uniforms, ...uniforms }, more); };
  return {
    shared, settings,
    // lamps: the exhibit's own, strongest first; see GLINT
    // ceiling: with what the ceiling mirrors, for the room itself; live: a project's model in the hall's paints
    // sign: the machine's own lit sign, as the manifest has it; show: its screen, see showOf(); feet: what stands on this deck
    paint: (light, lamps = [], { ceiling = false, live = false, sign = null, show = null, feet = null, touch = null } = {}) => lit('paint', PAINT, { PALETTE: 1, ...(feet ? { FEET: feet.length } : {}), ...(show ? { SHOWS: 1 } : {}), ...(ceiling && sheen ? { SHEEN: 1 } : {}), ...(live ? { LIVE: 1 } : {}), ...(sign ? { SIGN: 1 } : {}), ...(touch ? { TOUCHED: 1 } : {}) }, light, { ...(touch ? { touchWay: { value: new THREE.Vector2(...touch).normalize() } } : {}), ...glintsOf(lamps), ...signLit(sign), ...feetOf(feet), ...show }),
    floor: (light) => lit('floor', FLOOR, { PALETTE: 1 }, light, {}, { depthWrite: false }), // nothing is under it, and its inlays come in the order in which they lie
    print: (light, texture, { own = 0 } = {}) => lit('print', PRINT, {}, light, { picture: { value: texture }, own: { value: own } }),
    screen: (texture, { power = 1.5, gamma = 1.25, sat = 1.2 } = {}) => make('screen', SCREEN, {}, { picture: { value: texture }, power: { value: power }, gamma: { value: gamma }, saturation: { value: sat } }),
    glass: () => make('glass', GLASS, {}, {}, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor }),
    beam: () => make('beam', BEAM, { PALETTE: 1 }, {}, { transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }),
    film: (light, lamps = []) => lit('film', FILM, { PALETTE: 1 }, light, glintsOf(lamps), { transparent: true, depthWrite: false, side: THREE.DoubleSide }), // its far wall first, then the near one
    cloth: (light, lamps = [], sign = null) => lit('paint', PAINT, { PALETTE: 1, CLOTH: g(CLOTH / 0.006), ...(sign ? { SIGN: 1 } : {}) }, light, { ...glintsOf(lamps), ...signLit(sign) }, { side: THREE.DoubleSide }), // at its hem one sees it from below: black
    far: (texture = null) => (texture ? make('far', FAR, { SEEN: 1, PICTURE: 1 }, { picture: { value: texture } }) : make('far', FAR, { SEEN: 1 })),
    backdrop: () => make('backdrop', BACKDROP, { PANES: 1, ...(sheen ? { SHEEN: 1 } : {}) }, {}, { side: THREE.BackSide, depthWrite: false }),
    star: (width = 0.15) => make('star', STAR, {}, { width: { value: width } }, { vertexShader: STAR_VERTEX, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    halo: (width = 0.055, strength = 0.027) => make('halo', HALO, {}, { width: { value: width }, strength: { value: strength } }, { vertexShader: HALO_VERTEX, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    // The same surface once more, for the floor's picture.
    twin(material) { const { kind, fixed } = material.userData; return make(kind, material.fragmentShader, { ...fixed, UNDER: 1 }, material.uniforms, { side: THREE.DoubleSide }); },
    // Another level: only what changes in the text of a shader makes it compile again.
    change(next) {
      Object.assign(settings, next); for (const material of made) { const defines = { ...material.userData.fixed, ...words(material.userData.kind) }; if (JSON.stringify(defines) !== JSON.stringify(material.defines)) { material.defines = defines; material.needsUpdate = true; } }
    },
    // The surfaces as they will be after change(next), each beside its own: to have their programs built while the old ones are still drawn. Whoever asks disposes of them.
    ahead(next) {
      const all = new Map(); for (const material of made) { const defines = { ...material.userData.fixed, ...words(material.userData.kind, { ...settings, ...next }) }; if (JSON.stringify(defines) === JSON.stringify(material.defines)) continue; const { uniforms, userData } = material; Object.assign(material, { uniforms: {}, userData: {} }); const copy = material.clone(); Object.assign(material, { uniforms, userData }); Object.assign(copy, { uniforms, defines }); all.set(material, copy); } return all;
    },
    held: false, // true: what is dropped waits for dispose()
    drop(material) { if (!this.held && made.delete(material)) material.dispose(); },
    dispose() { this.held = false; for (const material of made) material.dispose(); made.clear(); table.dispose(); blank.dispose(); even.dispose(); for (const name of ['touchCloth', 'touchCover', 'touchLeather']) shared[name].value.dispose(); },
  };
}
