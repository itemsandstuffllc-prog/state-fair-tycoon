import { BufferAttribute, BufferGeometry, Color, DataTexture, DataUtils, DoubleSide, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, NearestFilter, NoColorSpace, RGBAFormat, SRGBColorSpace, ShaderMaterial, Texture, Vector2, Vector3 } from 'three';
import type { MeshLambertMaterial, Vector4 } from 'three';
import { material, shared } from '../grounds/materials.ts';
import { BONES, EACH, brightnessOf, frameOf } from './library.ts';
import type { Shape } from './library.ts';
import { CROWD } from './settings.ts';
import { afar, liftCloth } from './afar.ts';
import type { Afar, Three } from './afar.ts';

// How a person is drawn. The light is the game's own: this takes the grounds' plain material, sun, lamps, haze and all, and gives it a body that
// follows its bones, a colour picture, and cloth in a colour of its own.

/** The colours of cloth on the graphics card: the tops first, then the bottoms. */
const DYES = [...CROWD.clothes.tops, ...CROWD.clothes.bottoms];
const PLAIN = DYES.map((d) => new Color(d).toArray() as Three);

/** Reads where a bone is and how it has turned: a mix of two rows of the picture, and while a clip goes over into the next, of two such mixes. */
const MOVES = `attribute vec4 play; uniform highp sampler2D uBones;
void boneIn(int who, float row, int bone, out vec3 place, out vec4 turn) {
  int r = int(row), c = (who * ${BONES} + bone) * ${EACH}; float t = row - float(r);
  place = mix(texelFetch(uBones, ivec2(c, r), 0).xyz, texelFetch(uBones, ivec2(c, r + 1), 0).xyz, t);
  vec4 a = texelFetch(uBones, ivec2(c + 1, r), 0), b = texelFetch(uBones, ivec2(c + 1, r + 1), 0); turn = normalize(mix(a, dot(a, b) < 0. ? -b : b, t));
}
void boneAt(int who, int bone, out vec3 place, out vec4 turn) {
  boneIn(who, play.y, bone, place, turn);
  if (play.z < 1.) { vec3 other; vec4 spun; boneIn(who, play.x, bone, other, spun); place = mix(other, place, play.z); turn = normalize(mix(dot(spun, turn) < 0. ? -spun : spun, turn, play.z)); }
}
vec3 spin(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }`;
const BODY = `${MOVES} attribute vec3 limb; uniform int uWho; uniform vec3 uRest[${BONES}]; uniform vec3 uDyes[${DYES.length}]; varying vec2 vPic; varying vec3 vTop, vBottom;`;
// Both bones are worked out once, for the slope and for the place.
const SLOPE = `int boneA = int(limb.x + .5), boneB = int(limb.y + .5); vec3 placeA, placeB; vec4 turnA, turnB; boneAt(uWho, boneA, placeA, turnA);
vec3 objectNormal = spin(turnA, normal), follow = placeA + spin(turnA, position - uRest[boneA]);
if (limb.z < .995) { boneAt(uWho, boneB, placeB, turnB); objectNormal = mix(spin(turnB, normal), objectNormal, limb.z); follow = mix(placeB + spin(turnB, position - uRest[boneB]), follow, limb.z); }`;
const PLACE = `vec3 transformed = follow; vPic = uv; int dye = int(play.w + .5); vTop = dye > 0 ? uDyes[dye / 64] : vec3(-1.); vBottom = dye > 0 ? uDyes[${CROWD.clothes.tops.length} + dye % 64 - 1] : vec3(-1.);`;
// The cloth keeps its own folds and wear: only its colour goes, and how much lighter or darker each spot is than the cloth on the whole stays.
const CLOTH = `if (uTurn.y - uTurn.x < 1.) { float turn = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (turn < uTurn.x || turn >= uTurn.y) discard; }
vec3 seen = texture2D(uPicture, vPic).rgb, mark = texture2D(uMarks, vPic).rgb; if (mark.b < .4) discard;
float lightness = dot(seen, vec3(.2126, .7152, .0722));
if (vTop.r >= 0.) { vec2 fold = pow(lightness * uEven + .02, vec2(uFold)); seen = mix(seen, vTop * min(fold.x, 1.9), mark.r * step(.0001, uEven.x)); seen = mix(seen, vBottom * min(fold.y, 1.9), mark.g * step(.0001, uEven.y)); }
diffuseColor.rgb = seen * mix(.8, 1., smoothstep(0., .8, vWorld.y));`;

// Nobody's light falls below a floor, which is a share of the light the sky gives, so it falls with a storm and at dusk. It works on the light and not on the
// colour: whatever a body shows is lit by at least this much, the same for every body. A little less comes from below, which keeps the shape.
const FLOOR = `vec3 floorLight = mix(uFloorDay, uFloorNight, uNight) * dot(hemisphereLights[0].skyColor, vec3(.2126, .7152, .0722)) * (.8 + .2 * wn.y);
outgoingLight = sqrt(outgoingLight * outgoingLight + pow2(diffuseColor.rgb * floorLight));\n`, HAZED = 'outgoingLight = mix(outgoingLight, uHaze';

/** What all bodies of a crowd share: the colours of their cloth, and the floor under their light by day and at night. */
export interface Common { uDyes: { value: Color[] }; uFloorDay: { value: Vector3 }; uFloorNight: { value: Vector3 } }
/** Sets up what the bodies of a crowd share, as it is near by. */
export function commonOf(): Common { const c: Common = { uDyes: { value: PLAIN.map(() => new Color()) }, uFloorDay: { value: new Vector3() }, uFloorNight: { value: new Vector3() } }; light(c, afar(0)); return c; }
/** Sets the cloth and the floor under the light for a height of the view. */
export function light(c: Common, { cloth, day, night }: Afar): void { c.uFloorDay.value.set(...day); c.uFloorNight.value.set(...night); PLAIN.forEach((p, i) => c.uDyes.value[i]!.setRGB(...liftCloth(p, cloth))); }

/** Puts the floor of a crowd under the light of a material made from the grounds' own, for what people hold and carry, so that nothing in a hand is darker than who has it. */
export function floored(m: MeshLambertMaterial, { uFloorDay, uFloorNight }: Common): MeshLambertMaterial {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    before.call(m, shader, renderer);
    Object.assign(shader.uniforms, { uFloorDay, uFloorNight });
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFloorDay, uFloorNight;').replace(HAZED, FLOOR + HAZED);
  };
  m.customProgramCacheKey = () => `${key}-floored`;
  return m;
}

/** The material of one person: the grounds' own, with that person's body and pictures. Turn is the part of the pixels that this copy takes, from 0 to 1, while two levels of detail take turns. */
export function skinOf(who: number, bones: DataTexture, picture: Texture, marks: Texture, turn: { value: Vector2 } = { value: new Vector2(-1, 2) }, common: Common = commonOf()): MeshLambertMaterial {
  const m = material('solid'), grounds = m.onBeforeCompile, { places } = frameOf(who), rest = Array.from({ length: BONES }, (_, b) => new Vector3(places[b * 3], places[b * 3 + 1], places[b * 3 + 2])), even = brightnessOf(who).map((v) => (v > 0 ? 1 / v : 0));
  m.vertexColors = false;
  m.side = DoubleSide;
  m.onBeforeCompile = (shader, renderer) => {
    grounds.call(m, shader, renderer);
    Object.assign(shader.uniforms, { uBones: { value: bones }, uWho: { value: who }, uRest: { value: rest }, uPicture: { value: picture }, uMarks: { value: marks }, uEven: { value: new Vector2(even[0], even[1]) }, uFold: { value: CROWD.clothes.fold }, uTurn: turn, ...common });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${BODY}`).replace('#include <beginnormal_vertex>', SLOPE).replace('#include <begin_vertex>', PLACE);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPicture, uMarks; uniform vec3 uFloorDay, uFloorNight; uniform vec2 uEven, uTurn; uniform float uFold; varying vec2 vPic; varying vec3 vTop, vBottom;').replace('#include <alphamap_fragment>', CLOTH).replace(HAZED, FLOOR + HAZED);
  };
  m.customProgramCacheKey = () => 'people';
  return m;
}

/** The material of a small thing that people hold: the grounds' own, but it goes with the hand. For each build, hold says where the thing is from the wrist and grip how it is turned, both as the hand rests. */
export function heldMaterial(bones: DataTexture, hand: number, hold: readonly Vector3[], grip: readonly Vector4[]): MeshLambertMaterial {
  const m = material('solid'), grounds = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    grounds.call(m, shader, renderer);
    Object.assign(shader.uniforms, { uBones: { value: bones }, uHold: { value: hold }, uGrip: { value: grip } });
    // Play holds the rows and the blend as for a body, and then who it is, with half a thousand added for the second build.
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${MOVES} uniform vec3 uHold[2]; uniform vec4 uGrip[2];`)
      .replace('#include <beginnormal_vertex>', `int who = int(play.w + .5), build = who / 500; vec3 at; vec4 turn; boneAt(who % 500, ${hand}, at, turn); vec3 objectNormal = spin(turn, spin(uGrip[build], normal));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = at + spin(turn, uHold[build] + spin(uGrip[build], position * smoothstep(.3, .8, play.z)));');
    // It is too small for the noise and the dark foot of the plain surface.
    shader.fragmentShader = shader.fragmentShader.replace('#include <alphamap_fragment>', 'diffuseColor.rgb = vColor.rgb;');
  };
  m.customProgramCacheKey = () => `people-held-${hand}`;
  return m;
}

/** The shade a person throws on the ground: legs, trunk and head, sharp at the feet and softer toward the head. It runs from the feet, a little up from the bottom of the patch, to the top. It fades at night, as the shade of the animals does. */
export function shadeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uNight: shared.night, uPower: { value: CROWD.shade.power } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vSpot; void main() { vSpot = vec2(uv.x * 2. - 1., 1. - uv.y); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uNight, uPower; varying vec2 vSpot; void main() {
      float x = abs(vSpot.x), y = (vSpot.y - .08) / .84, soft = mix(.1, .3, clamp(y, 0., 1.)), wide = mix(.42, .72, smoothstep(0., .72, y)) * smoothstep(-.09, .02, y) * smoothstep(.93, .76, y);
      float trunk = smoothstep(wide + soft * .5, wide - soft * .5, x) * step(.01, wide), head = smoothstep(1.35, .65, length(vec2(x / .32, (y - .9) / .085)));
      gl_FragColor = vec4(.03, .05, .06, uPower * (1. - .75 * uNight) * max(trunk, head)); }`,
  });
}

/** The bones of everybody in every frame, as a picture the graphics card can read. */
export function bonesTexture({ width, height, values }: { width: number; height: number; values: Float32Array }): DataTexture {
  const t = new DataTexture(Uint16Array.from(values, (v) => DataUtils.toHalfFloat(v)), width, height, RGBAFormat, HalfFloatType);
  t.minFilter = t.magFilter = NearestFilter;
  t.needsUpdate = true;
  return t;
}

/** The shape of one person for the graphics card. */
export function geometryOf(s: Shape): BufferGeometry {
  const g = new BufferGeometry(), n = s.first.length, limb = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) limb.set([s.bones[i * 2]!, s.bones[i * 2 + 1]!, s.first[i]!], i * 3);
  g.setAttribute('position', new BufferAttribute(s.points, 3));
  g.setAttribute('normal', new BufferAttribute(Int8Array.from(s.normals, (v) => Math.round(v * 127)), 3, true));
  g.setAttribute('uv', new BufferAttribute(s.uvs, 2));
  g.setAttribute('limb', new BufferAttribute(limb, 3));
  g.setIndex(new BufferAttribute(s.faces, 1));
  return g;
}

/** Loads a picture of the build. Plain ones hold colours, the others marks. */
export async function pictureAt(address: string, plain: boolean): Promise<Texture> {
  const image = new Image();
  image.src = address;
  await image.decode();
  const t = new Texture(image);
  Object.assign(t, { flipY: false, colorSpace: plain ? SRGBColorSpace : NoColorSpace, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 4, needsUpdate: true });
  return t;
}
