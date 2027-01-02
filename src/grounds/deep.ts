import { BufferAttribute, BufferGeometry, Camera, Color, DataTexture, DepthTexture, LinearFilter, Matrix4, Mesh, NearestFilter, OrthographicCamera, SRGBColorSpace, Scene, ShaderMaterial, UnsignedByteType, Vector2, Vector3, WebGLRenderTarget } from 'three';
import type { DirectionalLight, Object3D, Texture, WebGLRenderer } from 'three';
import { lowSun } from './beams.ts';
import type { Light } from '../day/light.ts';
import { EFFECTS } from './effects.ts';
import type { Extras } from './effects.ts';
import { shared } from './materials.ts';

// What only the level Ultra draws: the fair upside down in still water, soft shade where things meet, light and shadow in the haze, and a light blur while the
// view moves. The fair is drawn into a picture with its depths first. Half as large a picture is worked out from the depths, and the last step lays both on the
// screen. The page's panels lie over the canvas and take no part in any of it.

const D = EFFECTS.deep, f = (v: number): string => v.toFixed(5);

// A place in the fair from a place on the screen. The ground is drawn without a depth, so what lies behind everything else is taken to be the level ground.
const PLACES = `uniform sampler2D uDepth; uniform mat4 uBack; uniform vec3 uLook;
vec3 placeAt(vec2 uv) { vec4 p = uBack * vec4(vec3(uv, texture2D(uDepth, uv).r) * 2. - 1., 1.); return p.y < 0. ? p.xyz - uLook * (p.y / uLook.y) : p.xyz; }`;
const WHOLE = 'varying vec2 vAt; void main() { vAt = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';

// The light of the haze in red, green and blue, and how much of the sky's light gets to a spot in the fourth.
const HALF = `precision highp float; varying vec2 vAt; ${PLACES}
uniform sampler2D uShadow, uLamps; uniform mat4 uShadowAt; uniform vec3 uSun; uniform vec2 uSize, uGround, uOn; uniform float uNight, uPixels;
#include <packing>
void main() {
  vec3 p = placeAt(vAt); float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), open = 1.; vec3 air = vec3(0.);
  if (uOn.x > .5) {
    // Twelve looks round the spot: whatever stands out of its own plane takes some of its light.
    vec2 dot_ = 1. / uSize; vec3 a = placeAt(vAt + vec2(dot_.x, 0.)) - p, b = p - placeAt(vAt - vec2(dot_.x, 0.)), c = placeAt(vAt + vec2(0., dot_.y)) - p, d = p - placeAt(vAt - vec2(0., dot_.y));
    vec3 n = normalize(cross(dot(a, a) < dot(b, b) ? a : b, dot(c, c) < dot(d, d) ? c : d)); if (dot(n, uLook) < 0.) n = -n;
    float reach = min(${f(D.corners.reach)} * uPixels, ${f(D.corners.widest)}), shut = 0.;
    if (reach > 1.5) { for (int i = 0; i < 12; i++) { float w = (float(i) + turn) * 2.3999632, r = sqrt((float(i) + .5) / 12.) * reach; vec3 v = placeAt(vAt + vec2(cos(w), sin(w)) * r * dot_) - p; float far = dot(v, v); shut += max(0., dot(n, v) - .03) / (far + .12) * smoothstep(${f((D.corners.reach * 1.6) ** 2)}, ${f(D.corners.reach ** 2 * 0.6)}, far); }
      open = 1. - ${f(D.corners.power)} * min(1., shut / 12. * 1.6) * smoothstep(1.5, 5., reach); }
  }
  if (uOn.y > .5) {
    // Fourteen steps through the air from the spot toward the camera, up to where the haze ends.
    float high = max(0., ${f(D.rays.high)} - p.y), step_ = high / max(.2, uLook.y) / 14., lit = 0.; vec3 glow = vec3(0.);
    for (int i = 0; i < 14; i++) { vec3 q = p + uLook * step_ * (float(i) + turn); float thick = exp(-q.y / ${f(D.rays.thin)}); vec4 s = uShadowAt * vec4(q, 1.); bool in_ = s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1.;
      lit += thick * (in_ ? step(s.z - .001, unpackRGBAToDepth(texture2D(uShadow, s.xy))) : 1.); glow += texture2D(uLamps, q.xz / uGround + .5).rgb * thick * exp(-q.y / 4.); }
    air = (uSun * lit * ${f(D.rays.sun)} + glow * uNight * ${f(D.rays.lamps)}) * step_;
  }
  gl_FragColor = vec4(air, open);
}`;

const LAST = `precision highp float; varying vec2 vAt; ${PLACES}
uniform sampler2D uFair, uHalf; uniform mat4 uWas; uniform vec2 uSize, uOn; uniform float uSmear;
void main() {
  vec4 fair = texture2D(uFair, vAt);
  if (uSmear > 0.) { vec4 was = uWas * vec4(placeAt(vAt), 1.); vec2 way = (vAt - was.xy * .5 - .5) * uSmear; float far = length(way); way *= min(1., ${f(D.blur.most)} / max(far, 1e-5)); if (far > 2e-4) { fair = vec4(0.); for (int i = 0; i < 8; i++) fair += texture2D(uFair, vAt + way * ((float(i) + .5) / 8. - .5)); fair /= 8.; } }
  if (uOn.x + uOn.y > .5) {
    // The half picture is softened with its neighbours, but only with those at about the same depth.
    vec2 dot_ = 1. / uSize; float own = texture2D(uDepth, vAt).r, all = 0.; vec4 sum = vec4(0.);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 at = vAt + vec2(i, j) * dot_ * 1.3; float w = 1. / (1. + 9000. * abs(texture2D(uDepth, at).r - own)); sum += texture2D(uHalf, at) * w; all += w; }
    sum /= all;
    // What shines by itself keeps its light.
    fair.rgb = fair.rgb * mix(sqrt(sum.a), 1., smoothstep(.72, .95, max(fair.r, max(fair.g, fair.b)))) + sum.rgb * (1. - fair.rgb);
  }
  gl_FragColor = fair;
}`;

/** A picture that the fair is drawn into just as onto the screen, with the same programs and the same colours. */
function screenLike(samples: number, depths: boolean): WebGLRenderTarget {
  const t = new WebGLRenderTarget(1, 1, { samples, type: UnsignedByteType, colorSpace: SRGBColorSpace, internalFormat: 'RGBA8', minFilter: LinearFilter, magFilter: LinearFilter });
  if (depths) { t.depthTexture = new DepthTexture(1, 1); t.depthTexture.minFilter = t.depthTexture.magFilter = NearestFilter; }
  // three.js writes the colours of the screen only into a picture that carries this mark. Without it every program would be made a second time, and the lights would be added up in another way.
  return Object.assign(t, { isXRRenderTarget: true });
}

/** What the last picture was drawn from, for the blur of the next. */
interface Scenes { scene: Scene; camera: OrthographicCamera; sun: DirectionalLight; light: Light }

/** Draws the fair for the level Ultra. */
export class Deep {
  private readonly fair = screenLike(D.samples, true);
  private readonly half = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  private readonly mirror = screenLike(0, false);
  private readonly mirrored = new OrthographicCamera();
  private readonly flat = new Camera();
  private readonly size = new Vector2();
  private readonly was = new Matrix4();
  private known = false;
  private readonly own = {
    uFair: { value: this.fair.texture }, uDepth: { value: this.fair.depthTexture as Texture }, uHalf: { value: this.half.texture }, uBack: { value: new Matrix4() }, uWas: { value: new Matrix4() }, uLook: { value: new Vector3() }, uSize: { value: new Vector2() }, uOn: { value: new Vector2() }, uSmear: { value: 0 },
    uShadow: { value: null as Texture | null }, uShadowAt: { value: new Matrix4() }, uSun: { value: new Color() }, uLamps: shared.lamps as { value: DataTexture | null }, uGround: shared.size, uNight: shared.night, uPixels: { value: 1 },
  };
  private readonly steps: { half: Scene; last: Scene };

  constructor() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const step = (fragmentShader: string): Scene => { const mesh = new Mesh(g, new ShaderMaterial({ uniforms: this.own, vertexShader: WHOLE, fragmentShader, depthTest: false, depthWrite: false })), scene = new Scene(); mesh.frustumCulled = false; scene.add(mesh); return scene; };
    this.steps = { half: step(HALF), last: step(LAST) };
    shared.mirror.value = this.mirror.texture;
  }

  /** Fits the pictures to the screen's dots. */
  private fit(renderer: WebGLRenderer): void {
    const { x, y } = renderer.getDrawingBufferSize(this.size), w = Math.max(1, Math.ceil(x * D.share)), h = Math.max(1, Math.ceil(y * D.share));
    if (this.fair.width !== x || this.fair.height !== y) { this.fair.setSize(x, y); this.half.setSize(w, h); this.mirror.setSize(w, h); this.known = false; }
  }

  /** Draws the fair as it stands upside down in water, without what is in `out`. */
  reflect(renderer: WebGLRenderer, { scene, camera }: Scenes, out: readonly Object3D[], middle: Vector3): void {
    this.fit(renderer);
    const seen = out.filter((o) => o.visible), m = this.mirrored;
    for (const o of seen) o.visible = false;
    m.copy(camera); m.position.y *= -1; m.up.set(0, -1, 0); m.lookAt(middle); m.updateMatrixWorld(); m.updateProjectionMatrix();
    shared.mirrorAt.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    // A picture cannot be read while it is drawn into.
    shared.mirror.value = null;
    const clear = renderer.getClearAlpha();
    renderer.setClearAlpha(0); renderer.setRenderTarget(this.mirror); renderer.render(scene, m); renderer.setRenderTarget(null); renderer.setClearAlpha(clear);
    shared.mirror.value = this.mirror.texture;
    for (const o of seen) o.visible = true;
  }

  /** Draws the fair onto the screen with what is on. Smear says whether the move of the camera may show. It tells the draw calls and triangles of every step. */
  draw(renderer: WebGLRenderer, { scene, camera, sun, light }: Scenes, on: Pick<Extras, 'corners' | 'rays'>, smear: boolean): { calls: number; triangles: number } {
    this.fit(renderer);
    const { own } = this, cost = { calls: 0, triangles: 0 }, count = (): void => { cost.calls += renderer.info.render.calls; cost.triangles += renderer.info.render.triangles; };
    renderer.setRenderTarget(this.fair); renderer.render(scene, camera); count();
    const now = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    own.uBack.value.copy(now).invert(); own.uLook.value.setFromMatrixColumn(camera.matrixWorld, 2).normalize();
    own.uWas.value.copy(this.was); own.uSmear.value = smear && this.known ? D.blur.share : 0; this.was.copy(now); this.known = true;
    own.uOn.value.set(on.corners ? 1 : 0, on.rays ? 1 : 0); own.uSize.value.set(this.half.width, this.half.height); own.uPixels.value = this.half.height / (camera.top - camera.bottom);
    if (on.corners || on.rays) {
      const { map, matrix } = sun.shadow;
      own.uShadow.value = map?.texture ?? null; own.uShadowAt.value.copy(matrix);
      const strong = (light.sunPower / 4) * light.shadow * (1 - light.night) * (0.08 + D.rays.low * lowSun(light));
      own.uSun.value.setRGB(...light.sun).multiplyScalar(strong);
      renderer.setRenderTarget(this.half); renderer.render(this.steps.half, this.flat); count();
    }
    renderer.setRenderTarget(null); renderer.render(this.steps.last, this.flat); count();
    return cost;
  }

  /** Forgets the last picture, so that a view which has not been drawn here for a while is not smeared into the next. */
  forget(): void { this.known = false; }

  /** Gives back what the graphics card holds. */
  dispose(): void {
    shared.mirror.value = null;
    for (const t of [this.fair, this.half, this.mirror]) t.dispose();
    this.fair.depthTexture?.dispose();
    for (const s of Object.values(this.steps)) { const mesh = s.children[0] as Mesh; mesh.geometry.dispose(); (mesh.material as ShaderMaterial).dispose(); }
  }
}
