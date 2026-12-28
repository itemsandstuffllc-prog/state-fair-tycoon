import { Color, DataTexture, DirectionalLight, HemisphereLight, LinearFilter, Mesh, BufferAttribute, BufferGeometry, InstancedMesh, Object3D, OrthographicCamera, PCFShadowMap, Points, SRGBColorSpace, Scene, Vector3, WebGLRenderer } from 'three';
import type { Material } from 'three';
import { stillLight } from '../day/light.ts';
import type { Rgb } from '../day/light.ts';
import { drawYards } from '../grounds/barns.ts';
import { newParts } from '../grounds/buildings.ts';
import type { Parts } from '../grounds/buildings.ts';
import { headingOf } from '../grounds/camera.ts';
import type { CameraSettings, Screen, Seen, View } from '../grounds/camera.ts';
import { COPIES } from '../grounds/features.ts';
import { Flock } from '../grounds/flock.ts';
import { SURFACE, lightField } from '../grounds/ground.ts';
import type { Layer } from '../grounds/ground.ts';
import { geometryOf, haloMaterial, hazeAt, kitGeometry, material, shared, signMaterial } from '../grounds/materials.ts';
import { Model } from '../grounds/model.ts';
import type { Pen } from '../grounds/pens.ts';
import { drawRestroom } from '../grounds/restroom.ts';
import { signSheet } from '../grounds/signs.ts';
import { drawStands } from '../grounds/stands.ts';
import { STYLE } from '../grounds/style.ts';
import { CROWD } from './settings.ts';
import type { Square, Thing } from './square.ts';

/** What the last picture took. */
export interface Cost { calls: number; triangles: number }
/** Something that moves and is told before each picture what will be in it. */
export interface Drawn { draw(seen: Seen, sun: Vector3): void }

const paint = (c: Color, [r, g, b]: Rgb): Color => c.setRGB(r, g, b, SRGBColorSpace), LIGHT_CELL = 1, hazy = new Color();

/** A picnic table with a bench on each side. */
function drawTable(m: Model): void {
  const { wide, deep, high, seat, bench } = CROWD.square.tables, { wood, leg } = CROWD.square.colors;
  m.box(wide, 0.06, deep, 0, high - 0.06, 0, wood);
  for (const s of [-1, 1]) m.box(wide, 0.05, 0.3, 0, bench - 0.05, s * (deep / 2 + seat), wood);
  for (const x of [-wide / 2 + 0.25, wide / 2 - 0.25]) { for (const s of [-1, 1]) m.bar([x, 0, s * (deep / 2 + 0.2)], [x, high - 0.06, s * 0.15], 0.07, leg); m.box(0.07, 0.07, deep + 2 * seat, x, bench - 0.12, 0, leg); }
}

/** A low open stage with a step and a row of lights along its front. */
function drawStage(p: Parts): void {
  const { wide, deep, high } = CROWD.square.stage, { stage, deck, trim } = CROWD.square.colors;
  p.solid.box(wide, high, deep, 0, 0, 0, stage, deck);
  p.solid.box(wide, 0.12, 0.12, 0, high - 0.14, deep / 2 + 0.05, trim);
  p.solid.box(1.4, high / 2, 0.5, wide / 2 - 1.2, 0, deep / 2 + 0.25, trim, deck);
  for (let k = 0; k < 9; k++) p.glow.box(0.18, 0.18, 0.18, -wide / 2 + 0.4 + (k * (wide - 0.8)) / 8, high - 0.36, deep / 2 + 0.06, k % 2 ? '#ffe08a' : '#ffb08a');
}

/** The square drawn with the game's own light, ground and props. It only draws when asked to. */
export class SquareScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera();
  private readonly sun = new DirectionalLight('#ffe9c2', 3);
  private readonly sky = new HemisphereLight('#c6dcf6', '#8d7f5a', 1.6);
  private readonly from = new Vector3(0, 1, 0);
  private shadow = { x: Infinity, z: 0, reach: 0 };
  private standing: (Mesh | Points)[] = [];
  private flock: Flock | null = null;
  private halos: Points | null = null;
  private reach = 0;
  private seconds = 0;

  /** Called when something new can be drawn, such as an animal whose picture has come. */
  onChange: () => void = () => {};
  private readonly changed = (): void => this.onChange();

  /** Throws when the browser has no WebGL. */
  constructor(canvas: HTMLCanvasElement, touch: boolean) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.75 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(touch ? 2048 : Math.min(4096, this.renderer.capabilities.maxTextureSize));
    this.scene.add(this.sun, this.sun.target, this.sky);
  }

  /** Clears the square and lays out another. */
  lay(square: Square): void {
    this.scene.remove(...this.standing, ...(this.flock?.meshes ?? []));
    for (const m of this.standing) m.geometry.dispose();
    this.flock?.dispose();
    this.standing = [];
    const { side, things } = square, half = side / 2, c = CROWD.square.colors, layer = (surface: number, reach: number, color: string): Layer => { const model = new Model(); model.sheet([[-reach, -reach], [reach, -reach], [reach, reach], [-reach, reach]], 0, color); return { surface, model }; };
    const layers = [layer(SURFACE.grass, 1500, c.grass), layer(SURFACE.brick, half + 1.2, c.border), layer(SURFACE.paved, half, c.paving)];
    // A paved walk for the row at the back.
    const back = new Model(); back.sheet([[-half, -half - 8], [half, -half - 8], [half, -half - 1.2], [-half, -half - 1.2]], 0, c.paving); layers.push({ surface: SURFACE.paved, model: back });
    this.add(new Mesh(geometryOf(layers.map((l) => l.model), layers), material('ground')), false).renderOrder = -1;
    const parts = newParts(), of = (what: Thing['what']): Thing[] => things.filter((t) => t.what === what);
    for (const t of of('table')) parts.solid.at(t.x, 0, t.z, t.turn, () => drawTable(parts.solid));
    const placed = (t: Thing, draw: () => void): void => { const { solid, glass, glow, signs } = parts; solid.at(t.x, 0, t.z, t.turn, () => glass.at(t.x, 0, t.z, t.turn, () => glow.at(t.x, 0, t.z, t.turn, () => signs.at(t.x, 0, t.z, t.turn, draw)))); };
    for (const t of of('stage')) placed(t, () => drawStage(parts));
    for (const t of of('restroom')) placed(t, () => drawRestroom(parts, STYLE.restroom.hut, ['RESTROOMS']));
    drawStands(parts, of('stand'), CROWD.square.names.map((sign) => ({ sign, grade: 3 })));
    const pens = of('yard').map((t): Pen => ({ barn: '', x: t.x, z: t.z, turn: t.turn, wide: 15, deep: 11, yard: true, kinds: ['cow'], small: false, fits: [] }));
    drawYards(parts, pens);
    this.add(new Mesh(kitGeometry(parts), material('mixed')));
    if (parts.signs.colors.length) { const { geometry, texture } = signSheet(parts.signs, false, this.renderer.capabilities.getMaxAnisotropy()); this.add(new Mesh(geometry, signMaterial(texture)), false); }
    this.copy(COPIES.booth(), material('solid'), of('booth'), (i) => STYLE.booths.colors[i % STYLE.booths.colors.length]!);
    this.copy(COPIES.oak(), material('leaf'), of('oak'));
    this.copy(COPIES.lamp(), material('solid'), of('lamp'));
    this.copy(COPIES.lampLight(), material('glow'), of('lamp'), undefined, false);
    this.flock = new Flock(pens, CROWD.seed, 'realistic', this.changed);
    this.scene.add(...this.flock.meshes);
    const lamps = of('lamp'), spots = new BufferGeometry();
    spots.setAttribute('position', new BufferAttribute(new Float32Array(lamps.flatMap(({ x, z }) => [x, STYLE.lamps.high + 0.3, z])), 3));
    this.halos = new Points(spots, haloMaterial());
    this.add(this.halos, false);
    const size = side + 60, cells = Math.ceil(size / LIGHT_CELL), warm = [1, 0.72, 0.36] as const;
    shared.lamps.value?.dispose();
    const lights = new DataTexture(lightField([...lamps.map(({ x, z }) => ({ at: [x, z] as const, reach: STYLE.lamps.reach, color: warm, power: 1.3 })), ...things.filter((t) => t.what === 'stand' || t.what === 'stage' || t.what === 'restroom').map(({ x, z }) => ({ at: [x, z] as const, reach: 10, color: [1, 0.78, 0.45] as const, power: 0.9 }))], { width: size, height: size }, cells, cells), cells, cells);
    Object.assign(lights, { magFilter: LinearFilter, minFilter: LinearFilter, needsUpdate: true });
    shared.lamps.value = lights;
    shared.size.value.set(size, size);
    this.reach = Math.hypot(size, size) / 2 + 20;
    this.shadow = { x: Infinity, z: 0, reach: 0 };
  }

  private add<T extends Mesh | Points>(m: T, casts = true): T { m.castShadow = casts; m.receiveShadow = true; m.frustumCulled = false; this.standing.push(m); this.scene.add(m); return m; }

  private copy(model: Model, m: Material, list: readonly Thing[], colorOf?: (i: number) => string, casts = true): void {
    if (list.length === 0) return;
    const mesh = new InstancedMesh(geometryOf([model]), m, list.length), o = new Object3D(), c = new Color();
    list.forEach((t, i) => { o.position.set(t.x, 0, t.z); o.rotation.set(0, t.turn, 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); if (colorOf) mesh.setColorAt(i, c.set(colorOf(i))); });
    this.add(mesh, casts);
  }

  /** Puts the meshes of something that moves in the scene, or takes them out. */
  join(meshes: readonly Object3D[], there: boolean): void { if (there) this.scene.add(...meshes); else this.scene.remove(...meshes); }

  /** Lets the animals come to a second. */
  pose(seconds: number): void { this.seconds = seconds; }

  /** Sets the light from day, 0, to night, 1, as the two buttons of the grounds page do. */
  setNight(night: number): void {
    const light = stillLight(night), air = shared.haze.value;
    shared.night.value = light.night;
    paint(this.sun.color, light.sun); this.sun.intensity = light.sunPower;
    paint(this.sky.color, light.sky); paint(this.sky.groundColor, light.ground); this.sky.intensity = light.skyPower;
    paint(shared.fill.value, light.fill).multiplyScalar(light.fillPower);
    shared.away.value.set(...light.away);
    paint(hazy, light.haze);
    air.set(hazy.r, hazy.g, hazy.b, air.w);
    if (this.halos) this.halos.visible = light.night > 0.01;
    this.from.set(...light.from);
  }

  /** Fits the picture to the screen. */
  resize({ width, height }: Screen): void { this.renderer.setSize(width, height, false); }

  /** Draws one picture and tells what it took. */
  draw(view: View, screen: Screen, s: CameraSettings, crowd: Drawn): Cost {
    const a = headingOf(view, s), pitch = (s.pitch * Math.PI) / 180, far = view.height * 1.5 + 200, h = view.height / 2, w = (h * screen.width) / screen.height, cam = this.camera;
    cam.position.set(view.x + Math.sin(a) * Math.cos(pitch) * far, Math.sin(pitch) * far, view.z + Math.cos(a) * Math.cos(pitch) * far);
    cam.lookAt(view.x, 0, view.z);
    Object.assign(cam, { left: -w, right: w, top: h, bottom: -h, near: 1, far: far * 2.5 });
    cam.updateProjectionMatrix();
    shared.pixels.value = (screen.height * this.renderer.getPixelRatio()) / view.height;
    const seen: Seen = { x: view.x, z: view.z, heading: a, across: w, along: h / Math.sin(pitch), height: view.height };
    if (view.height < STYLE.far.animals) this.flock?.pose(this.seconds, seen, this.from, shared.night.value > 0.5, false); else this.flock?.hide();
    crowd.draw(seen, this.from);
    shared.haze.value.w = Math.min(0.9, hazeAt(view.height));
    shared.reach.value.set(far + view.height * STYLE.air.haze.near, far + view.height * STYLE.air.haze.far);
    this.fitShadow(view, Math.hypot(w, h / Math.sin(pitch)));
    this.renderer.render(this.scene, cam);
    return { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles };
  }

  /** Lays the picture of the shadows over what is in view, as the grounds page does. It is drawn again only after the view has moved well away. */
  private fitShadow(view: View, seen: number): void {
    const reach = Math.min(this.reach, seen * 1.25), old = this.shadow, moved = Math.hypot(view.x - old.x, view.z - old.z);
    if ((seen <= old.reach * 1.02 && seen + moved <= old.reach * 1.05 && reach > old.reach * 0.55) || (reach === this.reach && old.reach === reach)) return;
    const x = reach === this.reach ? 0 : view.x, z = reach === this.reach ? 0 : view.z, { sun } = this;
    this.shadow = { x, z, reach };
    sun.target.position.set(x, 0, z);
    sun.position.set(x, 0, z).addScaledVector(this.from, 2500);
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 2500 - reach * 1.2 - 80, far: 2500 + reach * 1.2 + 80 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = Math.max(0.06, (reach * 2.2) / sun.shadow.mapSize.x);
    sun.shadow.bias = -0.0006;
    this.renderer.shadowMap.needsUpdate = true;
  }
}
