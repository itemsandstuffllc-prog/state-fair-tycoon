import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, FloatType, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, RGBAFormat, RepeatWrapping, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import type { Texture } from 'three';
import type { Parts } from './buildings.ts';
import type { Layer } from './ground.ts';
import type { Hide } from './livestock.ts';
import type { Model } from './model.ts';
import { MAIN, SECOND } from './rides.ts';
import { random } from './shapes.ts';
import { STYLE } from './style.ts';

/** Values every material shares. Night runs from 0 to 1. Away is the side the soft light comes from, across from the sun. */
export const shared = { night: { value: 0 }, lamps: { value: null as DataTexture | null }, noise: { value: noise() }, size: { value: new Vector2(1, 1) }, pixels: { value: 1 }, fill: { value: new Color() }, away: { value: new Vector3() }, bones: { value: null as DataTexture | null }, haze: { value: new Vector4() }, reach: { value: new Vector2(0, 1) } };

/** Soft noise that repeats without a seam, in three channels. */
function noise(): DataTexture {
  const n = 128, data = new Uint8Array(n * n * 4), next = random(9);
  for (let channel = 0; channel < 3; channel++) {
    const sum = new Float32Array(n * n);
    for (const [cells, weight] of [[4, 0.45], [8, 0.28], [16, 0.17], [32, 0.1]] as const) {
      const grid = Array.from({ length: cells * cells }, next), at = (x: number, y: number): number => grid[(y % cells) * cells + (x % cells)]!, ease = (t: number): number => t * t * (3 - 2 * t);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = (x * cells) / n, v = (y * cells) / n, i = Math.floor(u), j = Math.floor(v), a = ease(u - i), b = ease(v - j);
        sum[y * n + x]! += weight * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b);
      }
    }
    sum.forEach((v, i) => { data[i * 4 + channel] = Math.min(255, Math.max(0, (v - 0.5) * 1.7 + 0.5) * 255); });
  }
  for (let i = 0; i < n * n; i++) data[i * 4 + 3] = 255;
  const texture = new DataTexture(data, n, n);
  Object.assign(texture, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  return texture;
}

// How each material changes the plain colour. The style test's look: noise in every surface, darker toward the ground.
const SURFACES = {
  solid: 'diffuseColor.rgb *= mix(.68, 1., smoothstep(0., 1.8, vWorld.y)) * (.88 + .24 * texture2D(uNoise, vec2(vWorld.x + vWorld.z * .7, vWorld.y * .8 + vWorld.z * .2) * .08).r);',
  leaf: 'float lf = texture2D(uNoise, vWorld.xz * .09 + vWorld.y * vec2(.13, .09)).b; diffuseColor.rgb *= .55 + .85 * lf;',
  glass: 'vec3 pane = diffuseColor.rgb; float sky = texture2D(uNoise, vec2(vWorld.x + vWorld.z, vWorld.y * 1.7) * .03).r; diffuseColor.rgb = mix(vec3(.03, .055, .07), vec3(.2, .3, .36), smoothstep(.35, .7, sky)); if (diffuseColor.a < .99) diffuseColor.rgb = pane * (.72 + .5 * sky);',
  glow: '',
  // Animals: a little darker toward the ground. The noise is left out, or it would slide over them as they walk.
  beast: 'diffuseColor.rgb *= mix(.8, 1., smoothstep(0., .8, vWorld.y));',
  // Everything in one: plain (0), light (1) and window (2) surfaces, told apart corner by corner. A stand or a ride then takes one draw call.
  mixed: 'diffuseColor.rgb *= vInk; vec3 pane = diffuseColor.rgb; int part = int(vPart + .5); float sky = texture2D(uNoise, vec2(vWorld.x + vWorld.z, vWorld.y * 1.7) * .03).r; if (part == 0) diffuseColor.rgb *= mix(.68, 1., smoothstep(0., 1.8, vWorld.y)) * (.88 + .24 * texture2D(uNoise, vec2(vOwn.x + vOwn.z * .7, vOwn.y * .8 + vOwn.z * .2) * .08).r); else if (part == 2) diffuseColor.rgb = mix(vec3(.03, .055, .07), vec3(.2, .3, .36), smoothstep(.35, .7, sky));',
  ground: `vec2 q = vWorld.xz; vec3 n1 = texture2D(uNoise, q / 23.).rgb, n2 = texture2D(uNoise, vec2(q.y, -q.x) / 190. + .37).rgb, n3 = texture2D(uNoise, q.yx / 5.).rgb; int kind = int(vSurface + .5); vec3 tint = diffuseColor.rgb; float px = max(fwidth(q.x), fwidth(q.y)); n3 = mix(n3, vec3(.5), clamp(px * .9 - .3, 0., 1.));
if (kind == 0) {
  vec3 grass = mix(vec3(.062, .122, .023), vec3(.159, .262, .045), clamp(n1.r * .8 + n2.g * .6 - .2, 0., 1.));
  grass = mix(grass, vec3(.29, .29, .078), smoothstep(.5, .8, n2.r * .6 + n1.b * .4) * .4) * (.78 + .44 * n3.r);
  diffuseColor.rgb = grass * tint * 1.1 / dot(tint, vec3(.3, .6, .1));
} else {
  diffuseColor.rgb = tint * (.84 + .2 * n1.r + .14 * n3.b) * (.9 + .2 * n2.b);
  if (kind == 3) {
    vec2 b = q.yx * vec2(1.1, 2.2); b.x += .5 * mod(floor(b.y), 2.); vec2 f = min(fract(b), 1. - fract(b)); float far = clamp(px * 2.4, 0., 1.);
    float each = fract(sin(dot(floor(b), vec2(12.99, 78.23))) * 43758.5);
    diffuseColor.rgb *= mix((.78 + .44 * each) * mix(.62, 1., smoothstep(0., .1 + px, min(f.x, f.y))), .96, far);
  } else if (kind == 4) {
    float wave = texture2D(uNoise, q * vec2(.021, .037)).g * .6 + texture2D(uNoise, (q.yx + q * .3) * vec2(.09, .045)).r * .4; diffuseColor.rgb = tint * (.6 + .85 * wave) + smoothstep(.62, .78, wave) * .05;
  } else if (kind == 5) {
    vec2 p = vec2(abs(fract(q.x / 2.8) - .5) * 2.8, mod(q.y, 17.)); float in_ = step(p.y, 10.4), w = .09 + px * .5;
    float line = max(smoothstep(w + px * .5, w, abs(p.x - 0.)) * in_, smoothstep(w + px * .5, w, abs(p.y - 5.2)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .7, .64), line * .75 * clamp(.35 / px, 0., 1.));
  }
}`,
};
export type SurfaceName = keyof typeof SURFACES;

// Lamps light whatever is near them, and less the higher up it is.
const LAMPLIGHT = 'outgoingLight += diffuseColor.rgb * texture2D(uLamps, vWorld.xz / uSize + .5).rgb * uNight * 1.7 * smoothstep(16., 1., vWorld.y);';
const LIGHT: Record<SurfaceName, string> = {
  solid: LAMPLIGHT, leaf: LAMPLIGHT, ground: LAMPLIGHT, beast: LAMPLIGHT,
  // Clear glass is lit by the lanterns behind it.
  glass: 'outgoingLight = mix(outgoingLight + pane * .05, pane * (.65 + .8 * sky) * (diffuseColor.a < .99 ? vec3(.95, .74, .4) : vec3(1.)), uNight);',
  glow: 'outgoingLight = mix(max(outgoingLight, diffuseColor.rgb * .7), diffuseColor.rgb * 1.3, uNight);',
  mixed: `if (part == 1) outgoingLight = mix(max(outgoingLight, diffuseColor.rgb * .7), diffuseColor.rgb * 1.3, uNight); else if (part == 2) outgoingLight = mix(outgoingLight + pane * .05, pane * (.65 + .8 * sky), uNight); else ${LAMPLIGHT}`,
};

// Soft light from the side away from the sun and up from the warm ground, so shaded walls keep their colour. Then the haze, which is thicker the further off a thing is.
const FILL = 'vec3 wn = inverseTransformDirection(normalize(normal), viewMatrix); outgoingLight += diffuseColor.rgb * (uFill * max(0., dot(wn, uAway)) + vec3(.1, .085, .05) * (1. - uNight) * max(0., .5 - wn.y) * smoothstep(7., 0., vWorld.y));';
const HAZE = 'outgoingLight = mix(outgoingLight, uHaze.rgb, uHaze.a * smoothstep(uReach.x, uReach.y, vViewPosition.z));';
const AIR = { uFill: shared.fill, uAway: shared.away, uHaze: shared.haze, uReach: shared.reach };

// An animal's corners follow their bones. The picture holds a row for each frame, and for each bone a place and a turn. Each copy says which two rows it is between
// (x and y), how far it has gone over from one to the other (z), and its look and whether it wears its bell (w). A corner marks its bone, and the bell's corners are told by a mark of their own.
const BONES = `attribute vec4 coatB; attribute vec3 coatC; attribute float extra; attribute vec4 play; uniform highp sampler2D uBones;
void boneAt(float row, int bone, out vec3 place, out vec4 turn) {
  int r = int(row); float t = row - float(r);
  place = mix(texelFetch(uBones, ivec2(bone * 2, r), 0).xyz, texelFetch(uBones, ivec2(bone * 2, r + 1), 0).xyz, t);
  turn = mix(texelFetch(uBones, ivec2(bone * 2 + 1, r), 0), texelFetch(uBones, ivec2(bone * 2 + 1, r + 1), 0), t);
}`;
const POSED = `int bone = int(coatB.w * 255. + .5); vec3 place, other; vec4 turn, spun; boneAt(play.y, bone, place, turn); turn = normalize(turn);
if (play.z < 1.) { boneAt(play.x, bone, other, spun); spun = normalize(spun); place = mix(other, place, play.z); turn = normalize(mix(dot(spun, turn) < 0. ? -spun : spun, turn, play.z)); }
vec3 own = extra > .5 && play.w < 3.5 ? vec3(0.) : position; vec3 transformed = place + own + 2. * cross(turn.xyz, cross(turn.xyz, own) + turn.w * own);`;
const COAT = '#include <color_vertex>\nfloat look = mod(play.w, 4.); vColor = look > 1.5 ? coatC : look > .5 ? coatB.rgb : vColor;';

/** How thick the haze is at a view height: none close up, and its most when zoomed well out. */
export function hazeAt(height: number): number { const { most, from, over } = STYLE.air.haze, t = Math.min(1, Math.max(0, (height - from) / over)); return most * t * t * (3 - 2 * t); }

/** Makes one of the fair's materials: soft matte light, vertex colours, and the shared noise and lamps. */
export function material(kind: SurfaceName): MeshLambertMaterial {
  const flat = kind === 'ground', mixed = kind === 'mixed', beast = kind === 'beast', m = new MeshLambertMaterial({ vertexColors: true, flatShading: beast, shadowSide: DoubleSide, ...(flat ? { depthTest: false, depthWrite: false } : {}), transparent: kind === 'glass' });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNight: shared.night, uLamps: shared.lamps, uNoise: shared.noise, uSize: shared.size, ...(beast ? { uBones: shared.bones } : {}), ...AIR });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWorld;${flat ? 'attribute float surface; varying float vSurface;' : ''}${mixed ? 'attribute vec3 tintA, tintB; attribute float part; varying float vPart; varying vec3 vInk, vOwn;' : ''}${beast ? BONES : ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\nvec4 atWorld = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\natWorld = instanceMatrix * atWorld;\n#endif\nvWorld = (modelMatrix * atWorld).xyz;${flat ? 'vSurface = surface;' : ''}${mixed ? 'vOwn = position; vPart = mod(part, 4.); vInk = part > 7.5 ? tintB : part > 3.5 ? tintA : vec3(1.);' : ''}`);
    // The light on an animal takes the slope of each face as it is drawn, so its corners carry none.
    if (beast) shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);').replace('#include <begin_vertex>', POSED).replace('#include <color_vertex>', COAT);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWorld;${flat ? 'varying float vSurface;' : ''}${mixed ? 'varying float vPart; varying vec3 vInk, vOwn;' : ''} uniform float uNight; uniform sampler2D uLamps, uNoise; uniform vec2 uSize, uReach; uniform vec3 uFill, uAway; uniform vec4 uHaze;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${SURFACES[kind]}`).replace('#include <opaque_fragment>', `${LIGHT[kind]}\n${kind === 'solid' || kind === 'leaf' || beast ? FILL : mixed ? `if (part == 0) { ${FILL} }` : ''}\n${HAZE}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `grounds-${kind}`;
  return m;
}

/** The painted signs, from their one shared picture. They stay readable by day and light up at night. */
export function signMaterial(picture: Texture): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ map: picture, alphaTest: 0.5, shadowSide: DoubleSide });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNight: shared.night, uHaze: shared.haze, uReach: shared.reach });
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; uniform vec2 uReach; uniform vec4 uHaze;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * mix(.3, .85, uNight);\n' + HAZE + '\n#include <opaque_fragment>');
  };
  return m;
}

/** Soft round glows around the lamps, seen only at night. */
export function haloMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uNight: shared.night, uPixels: shared.pixels }, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'uniform float uPixels; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = clamp(5.5 * uPixels, 1.5, 160.); }',
    fragmentShader: 'uniform float uNight; void main() { float d = 1. - min(1., length(gl_PointCoord - .5) * 2.); gl_FragColor = vec4(vec3(1., .72, .34) * d * d * .55 * uNight, 1.); }',
  });
}

/** Soft patches of shade under things that move, since the picture of the shadows does not follow them. They fade at night. */
export function shadeMaterial(power: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uNight: shared.night, uPower: { value: power } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vSpot; void main() { vSpot = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uNight, uPower; varying vec2 vSpot; void main() { gl_FragColor = vec4(.03, .05, .06, uPower * (1. - .75 * uNight) * smoothstep(1., .55, length(vSpot))); }',
  });
}

const paint = new Color();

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

/** The bones of every animal in every frame, as a picture the graphics card can read. */
export function bonesTexture({ width, height, values }: { width: number; height: number; values: Float32Array }): DataTexture {
  const texture = new DataTexture(values, width, height, RGBAFormat, FloatType);
  texture.needsUpdate = true;
  return texture;
}

/** The shape of one kind of animal for the beast material: corners shared by their triangles, each with its bone and its colour in three looks. */
export function hideGeometry(h: Hide): BufferGeometry {
  const n = h.of.length, coats = [new Uint8Array(n * 3), new Uint8Array(n * 4), new Uint8Array(n * 3)], g = new BufferGeometry();
  h.colors.forEach((looks, i) => coats.forEach((list, k) => { const each = k === 1 ? 4 : 3; paint.set(looks[k]!); list.set([paint.r * 255, paint.g * 255, paint.b * 255], i * each); if (k === 1) list[i * each + 3] = h.of[i]!; }));
  g.setAttribute('position', new BufferAttribute(h.points, 3));
  (['color', 'coatB', 'coatC'] as const).forEach((name, k) => g.setAttribute(name, new BufferAttribute(coats[k]!, k === 1 ? 4 : 3, true)));
  g.setAttribute('extra', new BufferAttribute(Uint8Array.from(h.of, (b) => Number(b === h.extra)), 1));
  g.setIndex(new BufferAttribute(h.faces, 1));
  return g;
}

/** Turns a set of parts into one piece of geometry for the mixed material. The words for a copy's own colours are kept as a mark on the corner. */
export function kitGeometry(p: Parts): BufferGeometry {
  const models = [p.solid, p.glow, p.glass], own = models.map((m) => m.colors.map((c) => (c === MAIN ? 4 : c === SECOND ? 8 : 0)));
  const g = geometryOf(models.map((m, k) => ({ points: m.points, colors: m.colors.map((c, i) => (own[k]![i] ? '#ffffff' : c)) })));
  g.setAttribute('part', new BufferAttribute(new Float32Array(own.flatMap((list, k) => list.map((mark) => mark + k))), 1));
  return g;
}
