import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, RepeatWrapping, ShaderMaterial, Vector2 } from 'three';
import type { Layer } from './ground.ts';
import type { Model } from './model.ts';
import { random } from './shapes.ts';

/** Values every material shares. Night runs from 0 to 1. */
export const shared = { night: { value: 0 }, lamps: { value: null as DataTexture | null }, noise: { value: noise() }, size: { value: new Vector2(1, 1) }, pixels: { value: 1 } };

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
  glass: 'vec3 pane = diffuseColor.rgb; float sky = texture2D(uNoise, vec2(vWorld.x + vWorld.z, vWorld.y * 1.7) * .03).r; diffuseColor.rgb = mix(vec3(.03, .055, .07), vec3(.2, .3, .36), smoothstep(.35, .7, sky));',
  glow: '',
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
  solid: LAMPLIGHT, leaf: LAMPLIGHT, ground: LAMPLIGHT,
  glass: 'outgoingLight = mix(outgoingLight + pane * .05, pane * (.65 + .8 * sky), uNight);',
  glow: 'outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.3, uNight);',
};

/** Makes one of the fair's five materials: soft matte light, vertex colours, and the shared noise and lamps. */
export function material(kind: SurfaceName): MeshLambertMaterial {
  const flat = kind === 'ground', m = new MeshLambertMaterial({ vertexColors: true, shadowSide: DoubleSide, ...(flat ? { depthTest: false, depthWrite: false } : {}) });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNight: shared.night, uLamps: shared.lamps, uNoise: shared.noise, uSize: shared.size });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWorld;${flat ? 'attribute float surface; varying float vSurface;' : ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\nvec4 atWorld = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\natWorld = instanceMatrix * atWorld;\n#endif\nvWorld = (modelMatrix * atWorld).xyz;${flat ? 'vSurface = surface;' : ''}`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWorld;${flat ? 'varying float vSurface;' : ''} uniform float uNight; uniform sampler2D uLamps, uNoise; uniform vec2 uSize;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${SURFACES[kind]}`).replace('#include <opaque_fragment>', `${LIGHT[kind]}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `grounds-${kind}`;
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

const paint = new Color();

/** Turns models into one piece of geometry with flat normals. Ground layers also carry their surface. */
export function geometryOf(models: readonly Model[], layers?: readonly Layer[]): BufferGeometry {
  const count = models.reduce((n, m) => n + m.colors.length, 0), points = new Float32Array(count * 3), colors = new Uint8Array(count * 3), surface = new Float32Array(layers ? count : 0);
  const known = new Map<string, readonly [number, number, number]>();
  let i = 0;
  models.forEach((m, k) => {
    points.set(m.points, i * 3);
    for (const c of m.colors) {
      let rgb = known.get(c);
      if (!rgb) { paint.set(c); known.set(c, rgb = [paint.r * 255, paint.g * 255, paint.b * 255]); }
      colors.set(rgb, i * 3);
      if (layers) surface[i] = layers[k]!.surface;
      i++;
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(points, 3));
  g.setAttribute('color', new BufferAttribute(colors, 3, true));
  if (layers) g.setAttribute('surface', new BufferAttribute(surface, 1));
  g.computeVertexNormals();
  return g;
}
