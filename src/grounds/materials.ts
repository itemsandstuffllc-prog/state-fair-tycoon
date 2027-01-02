import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, FloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, MeshDepthMaterial, MeshLambertMaterial, RGBADepthPacking, RGBAFormat, RepeatWrapping, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import type { Texture } from 'three';
import type { Parts } from './buildings.ts';
import { EFFECTS } from './effects.ts';
import type { Effect } from './effects.ts';
import type { Layer } from './ground.ts';
import type { Hide } from './livestock.ts';
import type { Model } from './model.ts';
import { RAIN } from './rain.ts';
import { MAIN, SECOND } from './rides.ts';
import { random } from './shapes.ts';
import { STYLE } from './style.ts';

const softs = noises();

/** Values every material shares. Night runs from 0 to 1. Worn is 1 at a fair in poor repair, 0 at a tidy one, and below zero where there is no picture of the ground's wear. Away is the side the soft light comes from, across from the sun. */
export const shared = { night: { value: 0 }, lamps: { value: null as DataTexture | null }, noise: { value: softs.soft }, grain: { value: softs.grain }, size: { value: new Vector2(1, 1) }, pixels: { value: 1 }, fill: { value: new Color() }, away: { value: new Vector3() }, bones: { value: null as DataTexture | null }, looks: { value: null as DataTexture | null }, clock: { value: 0 }, big: { value: 1 }, haze: { value: new Vector4() }, reach: { value: new Vector2(0, 1) }, wet: { value: 0 }, glow: { value: new Color(0, 0, 0) }, wear: { value: null as DataTexture | null }, cracks: { value: null as DataTexture | null }, worn: { value: -1 }, fine: { value: 1 }, gain: { value: new Vector2(EFFECTS.lamps.plain.power, EFFECTS.lamps.plain.color) }, dome: { value: Array.from({ length: 9 }, () => new Vector3()) }, sky: { value: null as DataTexture | null }, contact: { value: null as DataTexture | null }, soft: { value: new Vector3() }, tone: { value: new Vector4(1, 1, 1, 1) }, mirror: { value: null as Texture | null }, mirrorAt: { value: new Matrix4() } };

/** One layer of soft noise that repeats without a seam, from 0 to 1, made of ever finer parts that each have a weight. */
function noise(n: number, next: () => number, parts: readonly (readonly number[])[]): Float32Array {
  const sum = new Float32Array(n * n);
  for (const [cells, weight] of parts as readonly (readonly [number, number])[]) {
    const grid = Array.from({ length: cells * cells }, next), at = (x: number, y: number): number => grid[(y % cells) * cells + (x % cells)]!, ease = (t: number): number => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x * cells) / n, v = (y * cells) / n, i = Math.floor(u), j = Math.floor(v), a = ease(u - i), b = ease(v - j);
      sum[y * n + x]! += weight * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b);
    }
  }
  return sum;
}

/** The soft noise in three channels, and the grain of surfaces made of the same noise but finer, both as bytes. The grain holds its slope both ways, how rough it is and how high. */
export function noiseBytes(): { soft: Uint8Array; grain: Uint8Array; size: number } {
  const n = 128, soft = new Uint8Array(n * n * 4), next = random(9), { size, seed, slope, octaves } = EFFECTS.grain, grain = new Uint8Array(size * size * 4), byte = (v: number): number => Math.min(255, Math.max(0, v * 255));
  for (let channel = 0; channel < 3; channel++) noise(n, next, [[4, 0.45], [8, 0.28], [16, 0.17], [32, 0.1]]).forEach((v, i) => { soft[i * 4 + channel] = byte((v - 0.5) * 1.7 + 0.5); });
  for (let i = 0; i < n * n; i++) soft[i * 4 + 3] = 255;
  const own = random(seed), high = noise(size, own, octaves), rough = noise(size, own, [[4, 0.4], [16, 0.35], [64, 0.25]]), at = (x: number, y: number): number => high[((y + size) % size) * size + ((x + size) % size)]!;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) grain.set([0.5 + (at(x + 1, y) - at(x - 1, y)) * slope / 2, 0.5 + (at(x, y + 1) - at(x, y - 1)) * slope / 2, (rough[y * size + x]! - 0.5) * 1.8 + 0.5, (at(x, y) - 0.5) * 2 + 0.5].map(byte), (y * size + x) * 4);
  return { soft, grain, size };
}

/** Both as pictures for the graphics card, and the bytes of the first for whoever draws with it here. */
function noises(): { soft: DataTexture; grain: DataTexture; bytes: Uint8Array } {
  const { soft, grain, size } = noiseBytes();
  return { bytes: soft, soft: tiled(new DataTexture(soft, 128, 128)), grain: tiled(new DataTexture(grain, size, size)) };
}

/** A picture that repeats, and softens with distance. */
function tiled(texture: DataTexture): DataTexture { return Object.assign(texture, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true }); }

/** The soft noise as bytes. */
export const SOFT_BYTES = { size: 128, bytes: softs.bytes };

// What the levels above Low add to the ground: the grain of grass and paving, with a slope that the light takes, and the shade that buildings, stands and things throw right round their foot.
const GRAIN_GROUND = `vec2 slope = vec2(0.); float rough = .9;
#ifdef FX_GRAIN
if (kind != 4) {
  float much = kind == 0 ? 1. : .5; vec4 grain = texture2D(uGrain, q / 4.3); slope = (grain.rg * 2. - 1.) * (kind == 0 ? 1. : .2); rough = .55 + .4 * grain.b; float tall = grain.a - .5;
  #ifdef FX_FINE
  grain = texture2D(uGrain, (q.yx + q * vec2(.3, -.3)) / 1.7); slope = slope * .7 + (grain.gr * 2. - 1.) * much * .5; tall = tall * .5 + (grain.a - .5) * .6;
  #endif
  diffuseColor.rgb *= 1. + tall * (kind == 0 ? .62 : .26);
  // Each brick lies a little askew.
  if (kind == 3) { vec2 lay = q.yx * vec2(1.1, 2.2); lay.x += .5 * mod(floor(lay.y), 2.); lay = floor(lay); slope += (fract(sin(vec2(dot(lay, vec2(12.99, 78.23)), dot(lay, vec2(39.35, 11.14)))) * 43758.5) - .5) * .16 * clamp(1.4 - px * 3., 0., 1.); }
} else { float s1 = texture2D(uNoise, q * vec2(.021, .037) + .02).g, s2 = texture2D(uNoise, (q.yx + q * .3) * vec2(.09, .045)).r; slope = (texture2D(uGrain, q / 9.).rg * 2. - 1.) * .16 + (vec2(s1, s2) - .5) * .14; rough = .12; }
#endif
#ifdef FX_CONTACT
if (kind != 4) diffuseColor.rgb *= 1. - ${EFFECTS.contact.power.toFixed(3)} * texture2D(uContact, q / uSize + .5).r;
#endif`;

// How each material changes the plain colour. The style test's look: noise in every surface, darker toward the ground.
const SURFACES = {
  solid: 'diffuseColor.rgb *= mix(.68, 1., smoothstep(0., 1.8, vWorld.y)) * (.88 + .24 * texture2D(uNoise, vec2(vWorld.x + vWorld.z * .7, vWorld.y * .8 + vWorld.z * .2) * .08).r);',
  leaf: 'float lf = texture2D(uNoise, vWorld.xz * .09 + vWorld.y * vec2(.13, .09)).b; diffuseColor.rgb *= .55 + .85 * lf;\n#ifdef FX_GREENS\nif (diffuseColor.g > diffuseColor.r * 1.08) diffuseColor.rgb *= mix(vec3(.84, .9, 1.), vec3(1.26, 1.02, .78), vGreen);\n#endif\n',
  glass: 'vec3 pane = diffuseColor.rgb; float sky = texture2D(uNoise, vec2(vWorld.x + vWorld.z, vWorld.y * 1.7) * .03).r; diffuseColor.rgb = mix(vec3(.03, .055, .07), vec3(.2, .3, .36), smoothstep(.35, .7, sky)); if (diffuseColor.a < .99) diffuseColor.rgb = pane * (.72 + .5 * sky); else if (diffuseColor.a < .998) diffuseColor.rgb *= .42;',
  glow: '',
  // Animals: a little darker toward the ground. The noise is left out, or it would slide over them as they walk.
  beast: 'diffuseColor.rgb *= mix(.8, 1., smoothstep(0., .8, vWorld.y));',
  // People: a little darker toward the ground, and two dark dots for eyes.
  guest: 'diffuseColor.rgb *= mix(.7, 1., smoothstep(0., 1.1, vWorld.y)); if (vOwn.z > .085 && abs(vOwn.y - 1.625) < .04) diffuseColor.rgb *= mix(.18, 1., smoothstep(.013, .026, length(vec2(abs(vOwn.x) - .047, vOwn.y - 1.625))));',
  thing: '',
  // Everything in one: plain (0), light (1) and window (2) surfaces, told apart corner by corner. A stand or a ride then takes one draw call.
  mixed: 'diffuseColor.rgb *= vInk; vec3 pane = diffuseColor.rgb; int part = int(vPart + .5); if (part == 3) { part = 0; diffuseColor.rgb *= .4; } float sky = texture2D(uNoise, vec2(vWorld.x + vWorld.z, vWorld.y * 1.7) * .03).r; if (part == 0) diffuseColor.rgb *= mix(.68, 1., smoothstep(0., 1.8, vWorld.y)) * (.88 + .24 * texture2D(uNoise, vec2(vOwn.x + vOwn.z * .7, vOwn.y * .8 + vOwn.z * .2) * .08).r); else if (part == 2) diffuseColor.rgb = mix(vec3(.03, .055, .07), vec3(.2, .3, .36), smoothstep(.35, .7, sky));',
  ground: `vec2 q = vWorld.xz; vec3 n1 = texture2D(uNoise, q / 23.).rgb, n2 = texture2D(uNoise, vec2(q.y, -q.x) / 190. + .37).rgb, n3 = texture2D(uNoise, q.yx / 5.).rgb; int kind = int(vSurface + .5); vec3 tint = diffuseColor.rgb; float px = max(fwidth(q.x), fwidth(q.y)); n3 = mix(n3, vec3(.5), clamp(px * .9 - .3, 0., 1.));
// How the spot is worn: paved, bare, spilled on and dry. Past the edge of the map there is no picture of it.
vec4 wear = texture2D(uWear, q / uSize + .5); float old = max(uWorn, 0.); if (uWorn < 0. || max(abs(q.x) / uSize.x, abs(q.y) / uSize.y) > .499) wear = vec4(kind == 0 ? 0. : 1., 0., 0., uWorn < 0. ? 0. : .45);
vec3 n4 = texture2D(uNoise, (q + q.yx * vec2(.4, -.4)) / 71.).rgb, n5 = texture2D(uNoise, (q.yx + q * vec2(.3, -.3)) / 9.).rgb; float edge = wear.r + (n5.r - .5) * .5 + (n1.b - .5) * .3 + (n3.r - .5) * .14;
vec3 dirt = mix(vec3(.266, .178, .08), vec3(.392, .275, .133), n5.g) * (.78 + .44 * n3.b); float bare = smoothstep(.36, .6, wear.g + (n5.g - .5) * .5 + (n3.r - .5) * .24);
if (kind == 0) {
  vec3 grass = mix(vec3(.062, .122, .023), vec3(.159, .262, .045), clamp(n1.r * .8 + n2.g * .6 - .2, 0., 1.));
  grass = mix(grass, vec3(.29, .29, .078), smoothstep(.5, .8, n2.r * .6 + n1.b * .4) * .4) * (.78 + .44 * n3.r);
  grass = grass * mix(vec3(1.), tint / dot(tint, vec3(.3, .6, .1)), .6) * 1.02;
  // Mottled: darker, cooler patches some metres wide, and close up small tufts with a dark side.
  grass *= mix(vec3(.63, .74, .77), vec3(1.08, 1.04, 1.), smoothstep(.36, .6, n5.r * .5 + n1.b * .3 + n4.r * .2)); grass *= mix(1., .66, smoothstep(.6, .7, n3.g * .6 + n3.b * .4)) + .22 * smoothstep(.56, .66, n3.r);
  // Dry where nobody waters it, and at a fair in poor repair faded all over, with bald spots.
  grass = mix(grass, mix(vec3(.258, .238, .061), vec3(.397, .323, .107), n3.r), smoothstep(.3, .9, wear.a + (n1.r - .5) * .7) * .7);
  grass = mix(grass, mix(vec3(.309, .25, .078), vec3(.205, .212, .054), n5.g) * (.75 + .5 * n3.b), old * .5);
  grass = mix(grass, dirt, old * .78 * smoothstep(.53, .61, n4.g * .55 + n1.r * .33 + n5.b * .12 + (n3.g - .5) * .06));
  grass = mix(grass, dirt, bare * .88);
  diffuseColor.rgb = mix(grass, dirt * .9, smoothstep(.16, .44, edge) * .75);
} else {
  // Paving has no straight edge: dirt and grass have come in over it.
  bool loose = kind == 1 || kind == 2 || kind == 6; if (loose && edge < .5 || kind == 3 && edge < .46) discard;
  // Paths are a little greyer than their colour on the map.
  if (kind == 1) tint = mix(tint, vec3(1.02, 1., .95) * dot(tint, vec3(.3, .6, .1)), .4);
  diffuseColor.rgb = tint * (.84 + .2 * n1.r + .14 * n3.b) * (.9 + .2 * n2.b);
  if (loose) {
    float blot = smoothstep(.56, .66, n1.r * .5 + n5.r * .34 + n3.g * .16); diffuseColor.rgb *= mix(1.06, .86, blot);
    diffuseColor.rgb = mix(diffuseColor.rgb, dirt, (1. - smoothstep(.56, .86, edge)) * .55);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.56, .52, .47), smoothstep(.3, .62, wear.b + (n5.r - .5) * .3));
    diffuseColor.rgb = mix(diffuseColor.rgb, dirt, smoothstep(.56, .74, wear.g + (n5.g - .5) * .3 + (n3.r - .5) * .2) * .86);
    diffuseColor.rgb *= 1. - old * .34 * smoothstep(.6, .68, n1.b * .55 + n4.r * .45 + (n3.r - .5) * .15);
    if (uFine > .5 && kind != 6) {
      // Cracks, here and there at a tidy fair and nearly everywhere at a worn one, where grass has come up in them.
      float crack = texture2D(uCracks, q.yx / 29. + (n5.rb - .5) * .012).r * smoothstep(.44 - .16 * old, .62 - .14 * old, n4.b * .6 + n2.g * .4);
      diffuseColor.rgb *= 1. - crack * mix(.44, .62, old);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.11, .175, .04), old * crack * smoothstep(.42, .56, n4.r + (n3.r - .5) * .4) * .8);
    }
  }
  if (kind == 3) {
    vec2 b = q.yx * vec2(1.1, 2.2); b.x += .5 * mod(floor(b.y), 2.); vec2 f = min(fract(b), 1. - fract(b)); float far = clamp(px * 2.4, 0., 1.);
    float each = fract(sin(dot(floor(b), vec2(12.99, 78.23))) * 43758.5);
    diffuseColor.rgb *= mix((.78 + .44 * each) * mix(.62, 1., smoothstep(0., .1 + px, min(f.x, f.y))), .96, far);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.115, .165, .045), dirt, n5.b * .6), old * smoothstep(.55, .68, n4.g * .55 + n1.r * .35 + n3.r * .1) * mix(.85, .4, smoothstep(0., .1 + px, min(f.x, f.y))) * .7);
  } else if (kind == 7) {
    // Bricks two long and one wide, laid in a zigzag: every step along a row starts the pattern one brick later.
    vec2 b = vec2(q.x + q.y, q.y - q.x) * 1.45, i = floor(b), f = b - i; float k = mod(i.x - i.y, 4.), far = clamp(px * 2.4, 0., 1.); vec2 g = min(f, 1. - f);
    float flat_ = step(k, 1.5), seam = min(k < .5 ? f.x : k < 1.5 ? 1. - f.x : g.x, k > 2.5 ? f.y : k > 1.5 ? 1. - f.y : g.y);
    vec2 own = i - (k < .5 ? vec2(0.) : k < 1.5 ? vec2(1., 0.) : k < 2.5 ? vec2(0., 1.) : vec2(0.)); float each = fract(sin(dot(own, vec2(12.99, 78.23))) * 43758.5);
    diffuseColor.rgb *= mix((.8 + .3 * each) * mix(.9, 1.12, flat_) * mix(.6, 1., smoothstep(0., .12 + px, seam)), .95 , far);
  } else if (kind == 4) {
    float wave = texture2D(uNoise, q * vec2(.021, .037)).g * .6 + texture2D(uNoise, (q.yx + q * .3) * vec2(.09, .045)).r * .4; diffuseColor.rgb = tint * (.6 + .85 * wave) + smoothstep(.62, .78, wave) * .05;
  } else if (kind == 5) {
    vec2 p = vec2(abs(fract(q.x / 2.8) - .5) * 2.8, mod(q.y, 17.)); float in_ = step(p.y, 10.4), w = .09 + px * .5;
    float line = max(smoothstep(w + px * .5, w, abs(p.x - 0.)) * in_, smoothstep(w + px * .5, w, abs(p.y - 5.2)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .7, .64), line * .75 * clamp(.35 / px, 0., 1.));
  }
}
${GRAIN_GROUND}`,
};
export type SurfaceName = keyof typeof SURFACES;

// Lamps light whatever is near them, and less the higher up it is. They hang below the roofs, so the stronger lamps of the levels above Low leave those dark.
const LAMP_ROOF = '\n#ifdef LID\n* (1. - .78 * smoothstep(2.9, 3.6, vWorld.y) * smoothstep(.3, .8, inverseTransformDirection(normalize(normal), viewMatrix).y))\n#endif\n';
const LAMPLIGHT = 'if (uNight > 0.) outgoingLight += diffuseColor.rgb * lampOn(texture2D(uLamps, vWorld.xz / uSize + .5).rgb) * uNight * 1.7 * smoothstep(16., 1., vWorld.y)' + LAMP_ROOF + ';';
const LIGHT: Record<SurfaceName, string> = {
  solid: LAMPLIGHT, leaf: LAMPLIGHT, ground: LAMPLIGHT, beast: LAMPLIGHT, guest: LAMPLIGHT, thing: LAMPLIGHT,
  // Clear glass is lit by the lanterns behind it.
  glass: 'outgoingLight = mix(outgoingLight + pane * .05, pane * (.65 + .8 * sky) * (diffuseColor.a < .99 ? vec3(.95, .74, .4) : vec3(1.)), uNight);\n#ifdef FX_MIRROR\noutgoingLight += skyIn(reflect(-inverseTransformDirection(geometryViewDir, viewMatrix), inverseTransformDirection(normalize(normal), viewMatrix))) * .22 * (1. - uNight);\n#endif\n',
  // Butter is lit, but light goes some way into it, so its dark side is never dark.
  glow: 'vec3 flame = diffuseColor.rgb;\n#ifdef FX_THIN\nif (diffuseColor.a < .995) flame *= .74 + .34 * dot(inverseTransformDirection(normalize(normal), viewMatrix), vec3(-.45, .7, .55));\n#endif\noutgoingLight = mix(max(outgoingLight, flame * .7), flame * 1.3, uNight);',
  mixed: `if (part == 1) outgoingLight = mix(max(outgoingLight, diffuseColor.rgb * .7), diffuseColor.rgb * 1.3, uNight); else if (part == 2) outgoingLight = mix(outgoingLight + pane * .05, pane * (.65 + .8 * sky), uNight); else ${LAMPLIGHT}`,
};

// Soft light from the side away from the sun and up from the warm ground, so shaded walls keep their colour. Then the haze, which is thicker the further off a thing is.
const FILL = 'vec3 wn = inverseTransformDirection(normalize(normal), viewMatrix); outgoingLight += diffuseColor.rgb * (uFill * max(0., dot(wn, uAway)) + vec3(.1, .085, .05) * (1. - uNight) * max(0., .5 - wn.y) * smoothstep(7., 0., vWorld.y));';
// The clouds of a storm glow far off, so only the far part of a wide view brightens a little, and never what is near.
const HAZE = `outgoingLight = mix(outgoingLight, uHaze.rgb, uHaze.a * smoothstep(uReach.x, uReach.y, vViewPosition.z)); outgoingLight += uGlow * smoothstep(${RAIN.glow.from.toFixed(3)}, 1., (vViewPosition.z - uReach.x) / (uReach.y - uReach.x));`;

// Wet ground is darker and shines softly with the light of the sky, more so in the low spots where water stands, and at night with the lamps. The fourth channel of the
// picture of the lamps says where it stays dry: under eaves and awnings. Roofs get wet too, and nothing below their height does, so no person and no counter is ever wet.
const G = RAIN.ground;
// Above Low wet paving and brick are glossy: the sky shows in them, the lamps stretch out toward the viewer, and where water stands it is as smooth as a mirror. The slope of the grain breaks it up.
const WET_SHINE = `outgoingLight *= 1. - wet * (kind == 0 ? ${G.grass.toFixed(3)} : ${G.dark.toFixed(3)} * (.95 + .22 * rim + 1.1 * pool));
  if (kind != 0) { vec3 see = inverseTransformDirection(geometryViewDir, viewMatrix), skin = normalize(vec3(-slope.x * mix(.55, .2, pool), 1., -slope.y * mix(.55, .2, pool))), back = reflect(-see, skin); vec4 fair = fairIn(slope * .05); float face = 1. - max(0., dot(see, skin)), shiny = .1 + 1.5 * face * face * face * face + .06 * pool;
    vec3 lamp = texture2D(uLamps, (vWorld.xz + back.xz / max(.3, back.y) * 2.4) / uSize + .5).rgb;
    outgoingLight += wet * (mix(shiny * skyIn(back) * 1.5, fair.rgb * (.3 + .5 * face), fair.a * pool) + (.12 + .95 * pool) * lampOn(lamp) * lamp.r * lamp.r * uNight) + wet * directLight.color * .16 * pow(max(0., dot(skin, normalize(directLight.direction * mat3(viewMatrix) + see))), mix(60., 220., pool)); }`;
// Water shows the sky. Dry paving has next to no shine.
const DRY_SHINE = `
#ifdef FX_MIRROR
if (kind == 4) { vec3 see = inverseTransformDirection(geometryViewDir, viewMatrix), skin = normalize(vec3(-slope.x, 1., -slope.y)), back = reflect(-see, skin); float face = 1. - max(0., dot(see, skin)); vec4 fair = fairIn(slope * .12); float shiny = .3 + 1.6 * face * face * face * face; outgoingLight = outgoingLight * mix(.72, .5, fair.a) + mix(skyIn(back) * shiny, fair.rgb * max(.62, shiny), fair.a) + directLight.color * .25 * pow(max(0., dot(skin, normalize(directLight.direction * mat3(viewMatrix) + see))), 160.); }
#endif`;
const WET_GROUND = `if (uWet > 0. && kind != 4) { vec4 lit = texture2D(uLamps, vWorld.xz / uSize + .5); float wet = uWet * lit.a, low = texture2D(uNoise, q / 11.).g * .55 + n1.b * .3 + n3.r * .15, pool = kind == 0 ? 0. : smoothstep(.59, .66 + px * .06, low), rim = kind == 0 ? 0. : smoothstep(.47, .59, low) - pool;
  #ifdef FX_GRAIN
  ${WET_SHINE}
  #else
  outgoingLight *= 1. - wet * (kind == 0 ? ${G.grass.toFixed(3)} : ${G.dark.toFixed(3)} * (.82 + .22 * rim + .12 * pool)); if (kind != 0) outgoingLight += wet * (.24 + .5 * pool) * (uHaze.rgb * ${G.sheen.toFixed(3)} + lit.rgb * uNight * ${G.lamps.toFixed(3)} * .3);
  #endif
}
${DRY_SHINE}`;
const WET_ROOF = `if (uWet > 0.) { float up = uWet * smoothstep(.25, .7, wn.y) * smoothstep(2.2, 2.9, vWorld.y); outgoingLight = outgoingLight * (1. - ${G.roof.toFixed(3)} * up) + uHaze.rgb * ${G.roofSheen.toFixed(3)} * up; }`;
const AIR = { uGlow: shared.glow,  uFill: shared.fill, uAway: shared.away, uHaze: shared.haze, uReach: shared.reach, uGain: shared.gain, uDome: { value: shared.dome.value }, uSky: shared.sky, uContact: shared.contact, uGrain: shared.grain, uSoft: shared.soft, uTone: shared.tone, uMirror: shared.mirror, uMirrorAt: shared.mirrorAt };

// What the levels above Low share between all surfaces: the light of the sky's picture from any side, the sky as it shows in something shiny, and shadows whose
// edge is sharp at the foot of what throws them and wider the further they fall. The picture of the sky is round: overhead in its middle, the horizon at its rim.
const MORE = `uniform vec2 uGain; uniform vec3 uDome[9], uSoft; uniform vec4 uTone; uniform sampler2D uSky, uContact, uGrain;
#ifdef FX_REFLECT
uniform sampler2D uMirror; uniform mat4 uMirrorAt;
#endif
// Lamps are as strong as the level has them. Faint light counts for less and strong light for more, so that it lies in pools with the dark of the night between them. Low has nearly the same in fewer steps. Above Low the colour of lamps is fuller, warm ones and cold ones alike.
vec3 lampOn(vec3 c) {
#ifdef FX_LAMPS
float much = dot(c, vec3(.2126, .7152, .0722)); float warm = smoothstep(.1, .45, (c.g - c.b) / max(much, .001)); c = max(vec3(0.), mix(vec3(much), c, mix(1., uGain.y, warm))); c.g -= .17 * warm * max(0., c.r - c.b);
return c * uGain.x * ${EFFECTS.lamps.pool.most.toFixed(3)} * much * much / (much * much + ${(EFFECTS.lamps.pool.half ** 2).toFixed(4)});
#else
return c * c.g * ${EFFECTS.lamps.pool.low.toFixed(3)};
#endif
}
#ifdef FX_SKY
vec3 domeLight(vec3 d) { return max(vec3(0.), uDome[0] * .282095 + (uDome[1] * d.y + uDome[2] * d.z + uDome[3] * d.x) * .488603 + (uDome[4] * d.x * d.y + uDome[5] * d.y * d.z + uDome[7] * d.x * d.z) * 1.092548 + uDome[6] * .315392 * (3. * d.z * d.z - 1.) + uDome[8] * .546274 * (d.x * d.x - d.y * d.y)); }
#endif
vec3 skyIn(vec3 d) {
#ifdef FX_MIRROR
d.y = max(d.y, .02); d = normalize(d); vec3 v = texture2D(uSky, d.xz / (1. + d.y) * .5 + .5).rgb; return v * v * ${EFFECTS.sky.most.toFixed(1)};
#else
return uHaze.rgb * .6;
#endif
}
// The fair as it stands upside down in still water, a little pushed about by the waves. Nothing where no thing shows, and at every level but Ultra.
vec4 fairIn(vec2 push) {
#ifdef FX_REFLECT
vec4 at = uMirrorAt * vec4(vWorld.x, 0., vWorld.z, 1.), v = texture2D(uMirror, at.xy + push * .1); return vec4(v.rgb * v.rgb * (v.rgb * .3 + .7), v.a);
#else
return vec4(0.);
#endif
}`;
// Eight looks for what stands between a spot and the sun, and then sixteen for how much of the sun is left. How far off that is sets how wide they reach. Each pixel turns
// its looks by its own amount, so that few of them still make a smooth edge.
const SOFT_SHADE = `#if defined(FX_SOFT) && defined(USE_SHADOWMAP)
float softShade(sampler2D map, vec2 size, float power, float bias, float radius, vec4 at) {
  at.xyz /= at.w; at.z += bias; if (at.x < 0. || at.x > 1. || at.y < 0. || at.y > 1. || at.z > 1.) return 1.;
  float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853, sum = 0., many = 0., least = 1.1 / size.x, widest = max(uSoft.y, least * 1.5);
  for (int i = 0; i < 8; i++) { float a = float(i) * 2.3999632 + turn, out_ = float(i) / 7.; float d = unpackRGBAToDepth(texture2D(map, at.xy + vec2(cos(a), sin(a)) * out_ * out_ * widest)); if (d < at.z) { sum += d; many += 1.; } }
  if (many < .5) return 1.;
  float wide = clamp((at.z - sum / many) * uSoft.x, least, widest), lit = 0.;
  for (int i = 0; i < 16; i++) { float a = float(i) * 2.3999632 + turn; lit += step(at.z - wide * uSoft.z, unpackRGBAToDepth(texture2D(map, at.xy + vec2(cos(a), sin(a)) * sqrt((float(i) + .5) / 16.) * wide))); }
  return mix(1., lit / 16., power);
}
#endif`;
const SUNLIT = '#if defined(FX_SOFT) && defined(USE_SHADOWMAP)\n#define getShadow softShade\n#endif\n#include <lights_fragment_begin>\n#undef getShadow', DOMED = '#ifdef FX_SKY\nirradiance = domeLight(inverseTransformDirection(normal, viewMatrix));\n#endif\n#include <lights_fragment_end>';
const TONED = '#ifdef FX_GRADE\n{ float plain = dot(outgoingLight, vec3(.2126, .7152, .0722)); outgoingLight = max(vec3(0.), mix(vec3(plain), outgoingLight, uTone.w)) * uTone.rgb; outgoingLight *= pow(max(plain, .0005) / ' + EFFECTS.grade.about.toFixed(3) + ', ' + (EFFECTS.grade.contrast - 1).toFixed(3) + '); }\n#endif\n';

/** What paint and boards get above Low. At a fair in poor repair the paint is faded and rusty, and cloth is only faded. What stands still also has a grain with a slope that the light takes, laid on by its place in the fair: along a wall and up it, or flat over a roof. Cloth is smoother than wood and plaster and takes less of it. */
const painted = (at: string, still: boolean, only: string): string => `#ifdef FX_PAINT
if (uWorn > 0.${only}) { float plain = dot(diffuseColor.rgb, vec3(.3, .6, .1)); vec2 spot = vec2(${at}.x + ${at}.z * .7, ${at}.y * .8 + ${at}.z * .2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(plain) * vec3(.94, .89, .8) + .02, uWorn * (.18 + .4 * texture2D(uNoise, spot * .055).g));
if (diffuseColor.a > .995) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.15, .068, .03), uWorn * (abs(inverseTransformDirection(normalize(normal), viewMatrix).y) > .5 ? .42 * smoothstep(.58, .78, texture2D(uNoise, ${at}.xz * vec2(.043, .037)).r + (texture2D(uNoise, spot * .31).b - .5) * .16) : .5 * smoothstep(.56, .8, texture2D(uNoise, vec2((${at}.x + ${at}.z) * .09, ${at}.y * .014)).b * .7 + texture2D(uNoise, spot * vec2(.37, .05)).g * .3))); }
#endif
${still ? `#ifdef FX_GRAIN
vec3 face = inverseTransformDirection(normalize(normal), viewMatrix); bool lid = abs(face.y) > .5; vec3 along = lid ? vec3(1., 0., 0.) : normalize(vec3(face.z, 0., -face.x)), up = lid ? vec3(0., 0., 1.) : vec3(0., 1., 0.);
vec2 spotOn = vec2(dot(vWorld, along), dot(vWorld, up)); vec4 grain = texture2D(uGrain, spotOn / 2.9); vec2 slope = (grain.rg * 2. - 1.) * .34; float tall = grain.a - .5, weave = diffuseColor.a > .995 ? 1. : .3;
#ifdef FX_FINE
grain = texture2D(uGrain, spotOn.yx / vec2(7.3, 1.3)); slope += (grain.gr * 2. - 1.) * .2; tall = tall * .7 + (grain.a - .5) * .5;
#endif
slope *= weave; diffuseColor.rgb *= 1. + tall * .26 * weave; normal = normalize(normal + (viewMatrix * vec4(along * slope.x + up * slope.y, 0.)).xyz);
#endif` : ''}`;
// Roofs of tin and painted walls shine a little where the sun strikes them right, and a wet roof more.
const SHEEN = `#ifdef FX_GRAIN
{ float tin = (lid ? smoothstep(2.4, 3., vWorld.y) * .32 : .07) * (diffuseColor.a > .995 ? 1. : .15), rough = mix(.5, .95, grain.b); outgoingLight += directLight.color * tin * (1. + uWet) * (1. - rough * .6) * pow(max(0., dot(normal, normalize(directLight.direction + geometryViewDir))), mix(46., 9., rough)) * .3; }
#endif\n`;
// Light that comes through canvas, umbrellas and leaves: their far side glows softly with the colour of the cloth, by day with the sun and at night with the lamps under it.
const through = (much: number, all: boolean): string => `#ifdef FX_THIN
${all ? '' : 'if (diffuseColor.a < .995) '}{ float behind = clamp(.45 - .75 * dot(normal, directionalLights[0].direction), 0., 1.); outgoingLight += diffuseColor.rgb * (directionalLights[0].color * behind * ${much.toFixed(3)} + texture2D(uLamps, vWorld.xz / uSize + .5).rgb * uNight * ${all ? '.12' : '.55'}); }
#endif\n`;

// An animal's corners follow their bones. The picture holds a row for each frame, and for each bone a place and a turn. Each copy says which two rows it is between
// (x and y), how far it has gone over from one to the other (z), and its look (w). A corner holds to two bones, with its place from each, and says how much it follows the first, in hundredths.
const BONES = `attribute vec3 other; attribute vec4 hold, play; uniform highp sampler2D uBones;
void boneAt(float row, int bone, out vec3 place, out vec4 turn) {
  int r = int(row); float t = row - float(r);
  place = mix(texelFetch(uBones, ivec2(bone * 2, r), 0).xyz, texelFetch(uBones, ivec2(bone * 2, r + 1), 0).xyz, t);
  turn = normalize(mix(texelFetch(uBones, ivec2(bone * 2 + 1, r), 0), texelFetch(uBones, ivec2(bone * 2 + 1, r + 1), 0), t));
}
vec3 spun(vec3 v, vec4 q) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void follow(int bone, vec3 own, vec3 slope, out vec3 at, out vec3 up) {
  vec3 place, was; vec4 turn, old; boneAt(play.y, bone, place, turn);
  if (play.z < 1.) { boneAt(play.x, bone, was, old); place = mix(was, place, play.z); turn = normalize(mix(dot(old, turn) < 0. ? -old : old, turn, play.z)); }
  at = place + spun(own, turn); up = spun(slope, turn);
}`;
const POSED = `vec3 posed, objectNormal; follow(int(hold.x + .5), position, normal, posed, objectNormal);
if (hold.z < 99.5) { vec3 at, up; follow(int(hold.y + .5), other, normal, at, up); float share = hold.z * .01; posed = mix(at, posed, share); objectNormal = mix(up, objectNormal, share); }`;
const COAT = '#include <color_vertex>\nvColor = play.w > 1.5 ? coatC : play.w > .5 ? coatB : vColor;';

// People. How a person stands and steps is worked out here, corner by corner, as in the 3D style test. A copy says where somebody is, which way they look and where
// they are in their step (pose), how far their feet swing, the turn of the head, what the arms do and their number (move). The number finds their looks in a
// picture: skin, hair, top and legs, then height, width, marks for the clothes and the colour of the hat.
const FOLK = `attribute vec4 pose, move; attribute vec3 limb; uniform highp sampler2D uLooks; uniform float uTime, uBig; vec4 iPos, iCol, iShp, iMov;
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec3 upk(float c) { vec3 v = vec3(floor(c / 65536.), mod(floor(c / 256.), 256.), mod(c, 256.)) / 255.; return v * v * (v * .3 + .7); }
float hs(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float held(float t, float s) { float k = floor(t); return mix(hs(k + s), hs(k + 1. + s), smoothstep(0., .2, fract(t))) * 2. - 1.; }
void meet() { iPos = pose; iMov = vec4(move.x, 0., move.y, move.z); int n = int(move.w + .5), w = textureSize(uLooks, 0).x / 2; ivec2 at = ivec2((n % w) * 2, n / w); iCol = texelFetch(uLooks, at, 0); iShp = texelFetch(uLooks, at + ivec2(1, 0), 0); }
// Whoever stands is never quite still. The step is below zero then: a number of their own, and how settled they are.
vec4 life(float w, float size) { if (w >= 0.) return vec4(0.); float s = floor(-w), kid = step(size, .88), t = uTime * (.8 + .4 * hs(s)) * (1. + .7 * kid) + s * 3.7, k = floor(t * .1), f = fract(t * .1);
return fract(-w) * vec4((sin(t * .9) * .6 + sin(t * .37 + s) * .6) * (1. + .8 * kid), held(t * .13, s) * (.34 + .3 * kid), held(t * .29, s + 9.) * .75, step(.45, hs(k + s * 1.3)) * smoothstep(0., .07, f) * (1. - smoothstep(.2, .28, f))); }`;
const DRESSED = `meet(); int pt = int(limb.z + .5), fl = int(iShp.z + .5); bool cap = (fl & 8) > 0, sunh = (fl & 16) > 0, cow = (fl & 32) > 0, dress = (fl & 2) > 0, hatOn = cap || sunh || cow;
vec3 sn = upk(iCol.x), tp = upk(iCol.z), bt = upk(iCol.w), ht = upk(iShp.w), pc = tp;
if (pt == 0) pc = sn; else if (pt == 1 || pt == 2) pc = upk(iCol.y); else if (pt == 4) pc = (fl & 2048) > 0 ? sn : tp; else if (pt == 5) pc = (fl & 64) > 0 ? tp : sn; else if (pt == 6) pc = dress ? (limb.x == 0. ? tp : sn) : bt; else if (pt == 7) pc = (fl & 1) > 0 || dress ? sn : bt; else if (pt == 8) pc = mix(vec3(.62, .6, .56), vec3(.06, .05, .045), step(.5, fract(iCol.w * .137))); else if (pt == 13) pc = vec3(.83, .8, .72); else if (pt > 9) pc = ht;
vColor = color * pc;`;
// A foot on the ground moves back exactly as fast as the person goes forward, so it stays put. It is down for six tenths of the step.
const STANCE = `vec4 lf = life(iPos.w, iShp.x); bool still = iPos.w < 0., arm = pt == 4 || pt == 5 || pt == 13, leg = pt == 6 && limb.x != 0. || pt == 7 || pt == 8;
float hd = floor(iMov.w + .5), hL = mod(hd, 16.) / 15., hR = mod(floor(hd / 16.), 16.) / 15., sd = sign(position.x); int pf = int(floor(hd / 4096.));
float st = still ? 0. : iMov.x, u = fract(iPos.w * .159155 + (limb.x > 0. ? 0. : .5)), cu = cos(6.28318 * u), kn = 0., el = 0., sw = 0., rh = (pf & 11) > 0 ? 0. : lf.w;
if (leg) { float x = u < .6 ? st * (1. - u / .3) : -st * cos(7.85398 * (u - .6)), b = sin(3.14159 * clamp((u - .5) / .44, 0., 1.)); b *= b * st * 2.4; sw = asin(clamp(x / .86, -1., 1.)) + b * .4; if (pt != 6) kn = b; }
else if (arm) { if (still) { bool phone = fract(floor(-iPos.w) * .7548) > .76; if (phone && limb.x > 0.) { sw = .3; el = 1.7; } if (limb.x < 0.) { sw = mix(sw, .75, rh); el = mix(el, 2., rh); } sw *= fract(-iPos.w); el *= fract(-iPos.w); } else { sw = cu * st * 1.1; el = st * (.6 + .8 * max(0., cu)); }
float hw = sd > 0. ? hR : hL; if ((pf & 1) > 0) { sw = .25; el = .75; } else if ((pf & 10) > 0 && sd > 0.) { sw = .1; el = (pf & 8) > 0 ? 1.25 : .5; } else { bool ch = (pf & 4) > 0; sw = mix(sw, ch ? .5 : .2, hw); el = mix(el, ch ? 1. : .12, hw); } if (pt == 4) el = 0.; }
mat2 RL = rot(sw), RY = rot(iPos.z + lf.y * (pt > 5 && pt < 10 ? .2 : 1.)); vec3 objectNormal = normal; if (el != 0.) objectNormal.yz = rot(el) * objectNormal.yz; if (kn != 0.) objectNormal.yz = rot(-kn) * objectNormal.yz; objectNormal.yz = RL * objectNormal.yz; objectNormal.xz = RY * objectNormal.xz;`;
const PLACED = `vec3 transformed = position; if (el != 0.) { transformed.y -= 1.135; transformed.yz = rot(el) * transformed.yz; transformed.y += 1.135; transformed.x -= sd * .19 * rh * clamp((1.16 - position.y) * 2.8, 0., 1.); }
if (kn != 0.) { transformed.y -= .45; transformed.yz = rot(-kn) * transformed.yz; transformed.y += .45; } transformed.y -= limb.y; transformed.yz = RL * transformed.yz; transformed.y += limb.y;
if ((pt == 2 && (fl & 4) == 0) || (pt == 9 && !dress) || (pt == 10 && !hatOn) || (pt == 11 && !cap) || (pt == 12 && !sunh && !cow) || (pt == 13 && (pf & 8) == 0)) transformed = vec3(0., 1.45, 0.);
if (cow) { if (pt == 10) transformed.y += (transformed.y - 1.68) * .7; if (pt == 12) { transformed.x *= .95; transformed.y += abs(position.x) * .32; } }
if (pt == 0 || pt == 1 || pt == 2 || pt > 9 && pt < 13) { if (limb.x == 0.) { transformed.xz = rot(lf.z + iMov.z) * transformed.xz; transformed = (transformed - vec3(0., 1.45, 0.)) * (1. + .55 * clamp(.92 - iShp.x, 0., .4)) + vec3(0., 1.45, 0.); } } else transformed.xz *= iShp.y;
if (st > 0.) { if (pt == 3 || arm) transformed.xz = rot(.3 * st * cos(iPos.w)) * transformed.xz; transformed.x += st * .06 * cos(iPos.w - 1.885) * min(1., transformed.y); transformed.z += .08 * st * transformed.y; transformed.y -= .19 * st * st * (1. + cos(2. * iPos.w)); }
transformed *= iShp.x * uBig; transformed.x += lf.x * .038 * transformed.y; transformed.xz = RY * transformed.xz + iPos.xy;`;
// What people have with them goes where they go, and is hidden but for the one thing that is theirs. The last two numbers of the move are the thing and its colour.
const CARRIED = 'iPos = pose; vColor = color * mix(vec3(1.), upk(floor(move.z)), limb.x);';
// Two shapes of different detail take turns pixel by pixel while the view goes from one to the other, so that nobody jumps.
const TURNS = 'float turn = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (turn < uTurn.x || turn >= uTurn.y) discard;\n';

/** How thick the haze is at a view height: none close up, and its most when zoomed well out. */
export function hazeAt(height: number): number { const { most, from, over } = STYLE.air.haze, t = Math.min(1, Math.max(0, (height - from) / over)); return most * t * t * (3 - 2 * t); }

// What is turned on. Every shader is made with a word for each effect it has, so a change of them means making its program anew.
type Worded = MeshLambertMaterial & { defines: Record<string, string> };
const made = new Map<Worded, SurfaceName>();
let drawn: readonly Effect[] = [];
/** The effects that only some surfaces have. The others need no new program when one of these changes. */
const ONLY: Partial<Record<Effect, readonly SurfaceName[]>> = { CONTACT: ['ground'], REFLECT: ['ground'], GREENS: ['leaf'] };
/** The words that a surface's shaders are made with. */
const wordsOf = (kind: SurfaceName): Record<string, string> => Object.fromEntries(drawn.filter((e) => ONLY[e]?.includes(kind) ?? true).map((e) => [`FX_${e}`, '']));

/** Turns on these effects and no others, for everything that is drawn. With none of them the shaders are the plain ones of the level Low. */
export function setEffects(on: readonly Effect[]): void {
  const { plain, warm, worn } = EFFECTS.lamps, lamps = on.includes('LAMPS');
  shared.gain.value.set(lamps ? warm.power * (shared.worn.value > 0 ? worn : 1) : plain.power, lamps ? warm.color : plain.color);
  drawn = on;
  for (const [m, kind] of made) { const words = wordsOf(kind), old = m.defines; if (Object.keys(words).length !== Object.keys(old).length || Object.keys(words).some((w) => !(w in old))) { m.defines = words; m.needsUpdate = true; } }
}

/** Makes one of the fair's materials: soft matte light, vertex colours, and the shared noise and lamps. `turn` is the part of the pixels that people of this shape take, from 0 to 1. An animal with a `picture` of its hide takes that instead of vertex colours, and is smooth. What can get `wet` is what the rain falls on and is no person. `paint` is for what somebody has painted, and is `still` when it also never moves: it fades at a fair in poor repair, and what is still has a grain. Nobody's clothes or skin and no animal is ever paint. */
export function material(kind: SurfaceName, { turn = { value: new Vector2(0, 1) }, picture, wet = kind === 'ground' || kind === 'mixed', paint }: { turn?: { value: Vector2 }; picture?: Texture; wet?: boolean; paint?: 'still' | 'moving' } = {}): MeshLambertMaterial {
  const flat = kind === 'ground', mixed = kind === 'mixed', beast = kind === 'beast', guest = kind === 'guest', folk = guest || kind === 'thing', m = new MeshLambertMaterial({ vertexColors: !picture, flatShading: beast && !picture, ...(picture ? { map: picture } : {}), shadowSide: DoubleSide, ...(flat ? { depthTest: false, depthWrite: false } : {}), transparent: kind === 'glass' });
  const own = Object.assign(m, { defines: wordsOf(kind) });
  made.set(own, kind); m.addEventListener('dispose', () => made.delete(own));
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNight: shared.night, uLamps: shared.lamps, uNoise: shared.noise, uSize: shared.size, uWet: shared.wet, uWorn: shared.worn, ...(flat ? { uWear: shared.wear, uCracks: shared.cracks, uFine: shared.fine } : {}), ...(beast ? { uBones: shared.bones } : {}), ...(folk ? { uLooks: shared.looks, uTime: shared.clock, uBig: shared.big, uTurn: turn } : {}), ...AIR });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWorld;${flat ? 'attribute float surface; varying float vSurface;' : ''}${kind === 'leaf' ? 'varying float vGreen;' : ''}${mixed ? 'attribute vec3 tintA, tintB; attribute float part; varying float vPart; varying vec3 vInk, vOwn;' : ''}${beast ? BONES : ''}${beast && !picture ? 'attribute vec3 coatB, coatC;' : ''}${folk ? `${FOLK}${guest ? 'varying vec3 vOwn;' : ''}` : ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\nvec4 atWorld = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\natWorld = instanceMatrix * atWorld;\n#endif\nvWorld = (modelMatrix * atWorld).xyz;${flat ? 'vSurface = surface;' : ''}${kind === 'leaf' ? '\nvec2 root = vec2(0.);\n#ifdef USE_INSTANCING\nroot = instanceMatrix[3].xz;\n#endif\nvGreen = fract(sin(dot(floor(root), vec2(12.99, 78.23))) * 437.5);' : ''}${guest ? 'vOwn = position;' : ''}${mixed ? 'vOwn = position; vPart = mod(part, 4.); vInk = part > 7.5 ? tintB : part > 3.5 ? tintA : vec3(1.);' : ''}`);
    // The light on a painted animal takes the slope of each face as it is drawn. On one with a picture it goes softly from corner to corner.
    if (beast) shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', POSED).replace('#include <begin_vertex>', 'vec3 transformed = posed;');
    if (beast && !picture) shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', COAT);
    if (guest) shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', STANCE).replace('#include <begin_vertex>', PLACED).replace('#include <color_vertex>', DRESSED);
    if (kind === 'thing') shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', 'mat2 RY = rot(iPos.z); vec3 objectNormal = normal; objectNormal.xz = RY * objectNormal.xz;').replace('#include <begin_vertex>', 'vec3 transformed = abs(limb.z - move.y) > .5 ? vec3(0.) : position * move.x; transformed.xz = RY * transformed.xz + iPos.xy;').replace('#include <color_vertex>', CARRIED);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWorld;${flat ? 'varying float vSurface;' : ''}${mixed ? 'varying float vPart; varying vec3 vInk, vOwn;' : ''}${folk ? 'uniform vec2 uTurn;' : ''}${guest ? 'varying vec3 vOwn;' : ''} uniform float uNight; uniform sampler2D uLamps, uNoise; uniform vec2 uSize, uReach; uniform vec3 uFill, uAway, uGlow; uniform vec4 uHaze; uniform float uWet;${flat ? 'uniform sampler2D uWear, uCracks; uniform float uFine;' : ''}${kind === 'leaf' ? 'varying float vGreen;' : ''} uniform float uWorn;\n${paint === 'still' ? '#ifdef FX_LAMPS\n#define LID\n#endif\n' : ''}${MORE}`)
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${SOFT_SHADE}`).replace('#include <lights_fragment_begin>', SUNLIT).replace('#include <lights_fragment_end>', DOMED)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${flat ? '#ifdef FX_GRAIN\nnormal = normalize((viewMatrix * vec4(-slope.x, 1., -slope.y, 0.)).xyz);\n#endif' : paint ? painted(mixed ? 'vOwn' : 'vWorld', paint === 'still', mixed ? ' && part == 0' : '') : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${folk ? TURNS : ''}${SURFACES[kind]}`).replace('#include <opaque_fragment>', `${paint && !mixed && kind !== 'glow' ? through(0.3, false) : kind === 'leaf' ? through(0.17, true) : ''}${LIGHT[kind]}\n${kind === 'solid' || kind === 'leaf' || beast || folk ? `${paint === 'still' ? SHEEN : ''}${FILL}${wet ? WET_ROOF : ''}` : mixed ? `if (part == 0) {\n${paint ? through(0.3, false) : ''}${paint === 'still' ? SHEEN : ''}${FILL}${wet ? WET_ROOF : ''} }` : flat && wet ? WET_GROUND : ''}\n${HAZE}\n${kind === 'glow' ? '' : TONED}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `grounds-${kind}${picture ? '-hide' : ''}${wet ? '-wet' : ''}${paint ? `-${paint}` : ''}`;
  return m;
}

/** The painted signs, from their one shared picture. They stay readable by day and light up at night. */
export function signMaterial(picture: Texture): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ map: picture, alphaTest: 0.5, shadowSide: DoubleSide });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNight: shared.night, uHaze: shared.haze, uReach: shared.reach, uGlow: shared.glow });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float lit; varying float vLit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit; uniform float uNight; uniform vec2 uReach; uniform vec3 uGlow; uniform vec4 uHaze;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * mix(.3 * min(1., vLit), .85 * vLit, uNight);\n' + HAZE + '\n#include <opaque_fragment>');
  };
  return m;
}

/** Soft round glows around the lamps, and above Medium round bulbs and signs, seen only at night. Each has its colour, how wide it is, and how far behind its place it lies, so that a sign hides the middle of its own and stays as easy to read. */
export function haloMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uNight: shared.night, uPixels: shared.pixels }, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `attribute vec3 tint; attribute vec2 size; uniform float uPixels; varying vec3 vTint; void main() { vec4 at = modelViewMatrix * vec4(position, 1.); at.z -= size.y; gl_Position = projectionMatrix * at; float wide = size.x * uPixels; vTint = tint * (size.y == 0. ? 1. : smoothstep(${EFFECTS.glow.least[0]!.toFixed(2)}, ${EFFECTS.glow.least[1]!.toFixed(2)}, wide)); gl_PointSize = clamp(wide, 1.5, 160.); }`,
    fragmentShader: 'uniform float uNight; varying vec3 vTint; void main() { float d = 1. - min(1., length(gl_PointCoord - .5) * 2.); gl_FragColor = vec4(vTint * d * d * uNight, 1.); }',
  });
}

/** The shade of people: a patch in the shape of somebody who lies on the ground away from the sun, as long as the sun stands low. At night it is a soft round patch. */
export function personShade(power: number, sun: { value: Vector3 }): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uNight: shared.night, uPower: { value: power }, uLooks: shared.looks, uBig: shared.big, uSun: sun }, transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: `attribute vec4 pose, move; uniform highp sampler2D uLooks; uniform float uNight, uBig; uniform vec3 uSun; varying vec2 q; varying float vRound, vDark;
void main() { int n = int(move.w + .5), w = textureSize(uLooks, 0).x / 2; vec4 shape = texelFetch(uLooks, ivec2((n % w) * 2 + 1, n / w), 0); float flatly = max(length(uSun.xz), .001), slant = min(2.4, flatly / max(.2, uSun.y)); vec2 d = -uSun.xz / flatly;
float tall = 1.72 * shape.x * uBig, night = step(.5, uNight), lying = mix(tall * slant * .5 + .1, .36 * shape.x * uBig, night), wide = mix(.31, .36, night) * shape.x * shape.y * uBig, ahead = mix(tall * slant * .5 - .03, .05, night); q = position.xz * 1.12; vRound = night; vDark = mix(1. - smoothstep(0., .5, uNight), .45, night);
vec2 p = pose.xy + d * (q.x * lying + ahead) + vec2(-d.y, d.x) * q.y * wide; gl_Position = projectionMatrix * viewMatrix * vec4(p.x, .05, p.y, 1.); }`,
    fragmentShader: `uniform float uPower; varying vec2 q; varying float vRound, vDark; void main() { float t = (q.x + 1.) * .5, a; if (vRound > .5) a = 1. - smoothstep(.45, 1.05, length(q)); else {
float w = mix(.44, .82, smoothstep(.32, .5, t)); w = mix(w, .42, smoothstep(.76, .84, t)); float r = (t - .89) / .11; if (r > 0.) w *= sqrt(max(0., 1. - r * r)); float s = .1 + .16 * t; a = (1. - smoothstep(w - s, w + s, abs(q.y))) * smoothstep(-.06, .03, t) * (1. - smoothstep(.96, 1.05, t)); }
gl_FragColor = vec4(.03, .04, .055, a * vDark * uPower); }`,
  });
}

/** Soft patches of shade under things that move, since the picture of the shadows does not follow them. They fade at night. */
export function shadeMaterial(power: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uNight: shared.night, uPower: { value: power } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vSpot; varying float vDark; void main() { vSpot = uv * 2. - 1.; vDark = instanceMatrix[1][1]; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uNight, uPower; varying vec2 vSpot; varying float vDark; void main() { gl_FragColor = vec4(.03, .05, .06, uPower * vDark * (1. - .75 * uNight) * smoothstep(1., .55, length(vSpot))); }',
  });
}

const paint = new Color();

/** How things are drawn into the picture of the shadows when what is higher than so many metres shall throw none at night: from up there the moon's low light lays a hard dark patch far off on open ground. */
export function lowShade(high: number): MeshDepthMaterial {
  const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = shared.night;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <project_vertex>', `#include <project_vertex>\nif (uNight > .5 && position.y > ${high.toFixed(2)}) gl_Position.z = gl_Position.w * 2.;`);
  };
  return m;
}

/** The colour of a pane of tinted glass. By day it is darker than other windows, and at night it lights up like them. The glass shader knows it by a last step short of solid, which nobody can see. */
export const tinted = (color: string): string => `${color}fe`;

/** Turns models into one piece of geometry with flat normals. Ground layers also carry their surface. A colour written as #rrggbbaa can be seen through, and then every corner carries how much of it shows. */
export function geometryOf(models: readonly Pick<Model, 'points' | 'colors'>[], layers?: readonly Layer[]): BufferGeometry {
  const count = models.reduce((n, m) => n + m.colors.length, 0), points = new Float32Array(count * 3), size = models.some((m) => m.colors.some((c) => c.length === 9 && c[0] === '#')) ? 4 : 3, colors = new Uint8Array(count * size), surface = new Float32Array(layers ? count : 0);
  const known = new Map<string, readonly number[]>();
  let i = 0;
  models.forEach((m, k) => {
    points.set(m.points, i * 3);
    for (const c of m.colors) {
      let rgb = known.get(c);
      if (!rgb) { paint.set(c.length === 9 ? c.slice(0, 7) : c); known.set(c, rgb = [paint.r * 255, paint.g * 255, paint.b * 255, c.length === 9 ? parseInt(c.slice(7), 16) : 255].slice(0, size)); }
      colors.set(rgb, i * size);
      if (layers) surface[i] = layers[k]!.surface;
      i++;
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(points, 3));
  g.setAttribute('color', new BufferAttribute(colors, size, true));
  if (layers) g.setAttribute('surface', new BufferAttribute(surface, 1));
  g.computeVertexNormals();
  return g;
}

/** Makes the light run smoothly over a shape: corners in the same place share one normal. For the crowns of trees, which else look cut from stone. */
export function rounded(g: BufferGeometry): BufferGeometry {
  const at = g.getAttribute('position'), normal = g.getAttribute('normal'), sums = new Map<string, [number, number, number]>(), where = (i: number): string => `${at.getX(i).toFixed(3)},${at.getY(i).toFixed(3)},${at.getZ(i).toFixed(3)}`;
  for (let i = 0; i < at.count; i++) { const key = where(i), s = sums.get(key); if (s) { s[0] += normal.getX(i); s[1] += normal.getY(i); s[2] += normal.getZ(i); } else sums.set(key, [normal.getX(i), normal.getY(i), normal.getZ(i)]); }
  for (let i = 0; i < at.count; i++) { const s = sums.get(where(i))!, l = Math.hypot(...s) || 1; normal.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
  return g;
}

/** The bones of every animal in every frame, as a picture the graphics card can read. */
export function bonesTexture({ width, height, values }: { width: number; height: number; values: Float32Array }): DataTexture {
  const texture = new DataTexture(values, width, height, RGBAFormat, FloatType);
  texture.needsUpdate = true;
  return texture;
}

/** The shape of one animal body for the beast material: corners shared by their triangles, each with its two bones and its place on the picture, or its colour in three looks. */
export function hideGeometry(h: Hide): BufferGeometry {
  const n = h.of.length, hold = new Uint8Array(n * 4), g = new BufferGeometry();
  for (let i = 0; i < n; i++) hold.set([h.of[i]!, h.two[i]!, Math.round(h.share[i]! * 100), 0], i * 4);
  ([['position', h.points], ['other', h.other], ['normal', h.slopes]] as const).forEach(([name, list]) => g.setAttribute(name, new BufferAttribute(list, 3)));
  g.setAttribute('hold', new BufferAttribute(hold, 4));
  if (h.uvs) g.setAttribute('uv', new BufferAttribute(h.uvs, 2));
  if (h.colors) (['color', 'coatB', 'coatC'] as const).forEach((name, k) => { const list = new Uint8Array(n * 3); h.colors!.forEach((looks, i) => { paint.set(looks[k]!); list.set([paint.r * 255, paint.g * 255, paint.b * 255], i * 3); }); g.setAttribute(name, new BufferAttribute(list, 3, true)); });
  g.setIndex(new BufferAttribute(h.faces, 1));
  return g;
}

/** Turns sets of parts, one after another, into one piece of geometry for the mixed material. The words for a copy's own colours are kept as a mark on the corner. */
export function kitGeometry(...kits: Parts[]): BufferGeometry {
  const models = kits.flatMap((p) => [p.solid, p.glow, p.glass]), own = (c: string): number => (c[0] === '#' ? 0 : c.startsWith(MAIN) ? 4 : c.startsWith(SECOND) ? 8 : 0), parts = new Float32Array(models.reduce((n, m) => n + m.colors.length, 0));
  let i = 0;
  models.forEach((m, k) => { for (const c of m.colors) parts[i++] = own(c) + (k % 3); });
  const g = geometryOf(models.map((m) => (m.colors.some(own) ? { points: m.points, colors: m.colors.map((c) => (own(c) ? c.includes('#') ? c.slice(c.indexOf('#')) : '#ffffff' : c)) } : m)));
  g.setAttribute('part', new BufferAttribute(parts, 1));
  return g;
}
