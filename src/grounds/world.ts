import { BufferGeometry, Color, DataTexture, DirectionalLight, HemisphereLight, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, Object3D, OrthographicCamera, PCFShadowMap, Points, RedFormat, RepeatWrapping, SRGBColorSpace, Scene, ShaderMaterial, Vector3, WebGLRenderer } from 'three';
import type { Material } from 'three';
import { coversOf, dryInto } from '../crowd/cover.ts';
import { solidsOf } from '../crowd/ground.ts';
import type { Solids } from '../crowd/ground.ts';
import { stillLight } from '../day/light.ts';
import type { Light, Rgb } from '../day/light.ts';
import type { Falling } from '../day/weather.ts';
import { ANIMALS } from './animals.ts';
import { drawYards } from './barns.ts';
import { drawBuildings, newParts, roofTop } from './buildings.ts';
import { Beams, lampBeams, stageBeams, treeBeams } from './beams.ts';
import { headingOf, inView, seenBy } from './camera.ts';
import type { CameraSettings, Screen, Seen, View } from './camera.ts';
import { drawCart, parkedCarts } from './carts.ts';
import { COPIES, drawGates, drawLift, drawPlots, drawSpots } from './features.ts';
import { Deep } from './deep.ts';
import { drawStalls } from './games.ts';
import { glasshouseLights } from './glasshouse-plan.ts';
import { Flock } from './flock.ts';
import { Insides } from './insides.ts';
import type { Ask } from './insides-plan.ts';
import type { Filled } from './insides-draw.ts';
import { bulbGlows, glowGeometry, lampGlows, signGlows } from './halos.ts';
import type { Glow } from './halos.ts';
import { SURFACE, groundLayers, lightField, nightLights, strip } from './ground.ts';
import type { Light as Lamp } from './ground.ts';
import { boothsOf, furnitureOf, servicesOf, stallsOf, standsOf, yardsOf, pensOf } from './layout.ts';
import type { Copy } from './layout.ts';
import type { GroundsMap, Point } from './map.ts';
import type { Guests } from './people.ts';
import { StageLights, driftLights, stageLight, standingLights, stripGeometry, stripMaterial } from './lights.ts';
import { MARKET, drawBooths } from './market.ts';
import { drawMarquees, marqueesOf } from './marquees.ts';
import { drawEntrances, drawRails, drawTicketBooths } from './midway-draw.ts';
import { MIDWAY } from './midway.ts';
import { Cooling } from './cooling.ts';
import type { Stations } from './cooling.ts';
import { drawGarlands, garlandLights } from './garlands.ts';
import type { Garlands } from './garlands.ts';
import { FILL } from './midway-fill.ts';
import type { Fill } from './midway-fill.ts';
import { drawFillClose, drawFillFine, drawFillPlain, fillLights, fillTrees, pathLayer } from './midway-fill-draw.ts';
import type { Rail } from './midway.ts';
import { EFFECTS, SWITCHES, effectsOf, extrasOf, mayBlur, toneOf } from './effects.ts';
import type { Effect, Extras, Switch } from './effects.ts';
import { SOFT_BYTES, geometryOf, haloMaterial, hazeAt, kitGeometry, lowShade, material, rounded, setEffects, shared, signMaterial } from './materials.ts';
import { EMPTY_LOT } from '../labels.ts';
import { FURNISH } from './furnish.ts';
import type { Hung, Prop, Things } from './furnish.ts';
import { Model } from './model.ts';
import { Movers, cornersOf, formOf } from './movers.ts';
import { ParkedCars } from './parked.ts';
import type { Stall } from './parked.ts';
import { passingAt, paradeOf, streetOf } from '../crowd/parade.ts';
import type { Parade, Street } from '../crowd/parade.ts';
import { Floats } from './parade.ts';
import { Particles, confettiAt, dusty, plumeOf, ventOf } from './particles.ts';
import { animalsIn } from './pens.ts';
import type { AnimalSetting } from './pens.ts';
import { markersOf } from './places.ts';
import { RAIN, Rain } from './rain.ts';
import { drawFine, drawProps, spanLights } from './props.ts';
import { LOOKS } from './ride-parts.ts';
import { drawRides, looksOf } from './rides.ts';
import { StageRoofs, roofedStages } from './roofs.ts';
import { StageTrees } from './stage-trees.ts';
import type { StageTree } from './stage-trees.ts';
import { ShowLights } from './show-lights.ts';
import type { ClosingShow } from './show.ts';
import { drawServices, drawStops, serviceMarks } from './services.ts';
import { signSheet } from './signs.ts';
import { drawLotCards, lotsOf } from './lots.ts';
import { StallPlay } from './play.ts';
import { ringOf } from './press.ts';
import type { Target } from './press.ts';
import { closed } from './shapes.ts';
import { showcaseLamps, showcaseLights } from './showcase-plan.ts';
import { FRONTS, shutterShape, shuttersOf } from './fronts.ts';
import { Crowns } from './crowns.ts';
import { StandLights, lightBoards, poolOf } from './stand-lights.ts';
import type { Shutter } from './fronts.ts';
import { drawMats, drawStands, plainGrade } from './stands.ts';
import type { GradeOf, OnLot } from './stands.ts';
import { skyOf } from './sky.ts';
import { STANDS, STYLE } from './style.ts';
import type { WalkLamps } from './walk-lamps.ts';
import { WEAR, contactField, contactUnder, crackPicture, flawsOf, lotsWorn, padsOf, sow, tread, wearField, withFlaws } from './wear.ts';

/** What a page knows of the fair's state: whether it is in poor repair, and what hangs on its lamps. */
export interface Scenery { worn: boolean; hung?: Hung; /** All that stands on the ground, when the page has worked it out already. */ solids?: Solids; /** What is in the big buildings, by their id. */ fills?: ReadonlyMap<string, Filled> }

/** What the last drawing took. */
export interface Cost { calls: number; triangles: number }

const LIGHT_CELL = 2;
/** The things between the stands that are big enough to shade the ground under them. */
const KINDS: readonly Prop[] = ['table', 'bench', 'bin'];
const hazy = new Color(), paint = (c: Color, [r, g, b]: Rgb): Color => c.setRGB(r, g, b, SRGBColorSpace);

/** The drawn fairgrounds. It only draws when asked to. */
export class World {
  /** Names that pop up when pointed at, with the height of their markers. */
  readonly markers: ReturnType<typeof markersOf>;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera();
  private readonly sun = new DirectionalLight('#ffe9c2', 3);
  private readonly sky = new HemisphereLight('#c6dcf6', '#8d7f5a', 1.6);
  private readonly halos: Points;
  private readonly movers: Movers;
  private readonly strips: Mesh;
  /** The roofs of the stages, and the markers, which step aside with them. */
  private readonly roofs: StageRoofs;
  /** What is inside the big buildings, and their roofs when they are off. */
  readonly insides: Insides;
  private acting = false;
  private readonly stageTrees: StageTrees;
  private readonly groves: Record<StageTree['kind'], InstancedMesh>;
  /** The stages by name, and their light at night. */
  private readonly stages: readonly string[];
  private readonly stageLights: StageLights;
  private readonly marks: InstancedMesh;
  /** How many of the markers are the big ones, which come first. */
  private readonly named: number;
  /** How high each marker is when nothing raises it. */
  private readonly markBase: readonly number[];
  private readonly spot = new Object3D();
  private readonly middle = new Vector3();
  /** What has a plain and a fine form in one shape, with how many corners the plain one has, and which of them shows. */
  private readonly forms: { geometry: BufferGeometry; plain: number }[] = [];
  private finely: boolean | null = null;
  /** What moves on the game stalls. */
  private readonly play: StallPlay;
  /** The painted signs, and how much of them there is without the lot cards, which come last. */
  private readonly signs: { geometry: BufferGeometry; plain: number };
  /** What stands between the stands, and the small and hanging things, which only the high settings show. */
  private readonly things: { props: Mesh | null; large: number; fine: Mesh[] } = { props: null, large: 0, fine: [] };
  /** The scenery between the rides, how much of it low shows, and the paths. */
  private fill: { kit: Mesh; large: number; medium: number; ground: Mesh; lawns: Mesh } | null = null;
  /** The spots for cooling stations, once the scenery stands. */
  cooling: Cooling | null = null;
  private shown: 0 | 1 | 2 = 2;
  private deepest = false;
  /** What is drawn on top of the fair now. */
  private extras: Extras = extrasOf(0, Object.fromEntries(SWITCHES.map((s) => [s, true])) as Record<Switch, boolean>);
  /** The soft glows, those of the lamps first, and how many of them are the lamps'. What is lit waits here until the first picture is up. */
  private glows: Glow[] = [];
  private readonly power: StandLights;
  private readonly crowns: Crowns;
  private readonly lampCount: number;
  private unlit: { bulbs: Model[]; signs: Pick<Model, 'points' | 'colors'>[] } | null = null;
  private readonly beams: Beams;
  private readonly particles: Particles;
  /** Where the smoke of each outdoor stand comes out, or null on an empty lot. */
  private readonly vents: readonly (readonly [number, number, number] | null)[];
  /** The stands, and how much of them there is without the small things, which come last. */
  private readonly stands: { kit: BufferGeometry; plain: number };
  /** What is down before the windows of the stands that are closed. */
  private readonly shutters: { mesh: InstancedMesh; each: readonly (Shutter | null)[] };
  /** The way of the parade, and what goes out on the day that is open, once the plan has one. */
  private readonly street: Street;
  private marching: { key: string; parade: Parade; floats: Floats } | null = null;
  /** The second of the last picture, for the dust that rises between two. */
  private trod = 0;
  /** What stands on the car parks. */
  private parked: ParkedCars | null = null;
  /** What only Ultra draws, from the first time that it is asked for. */
  private deep: Deep | null = null;
  /** Things that stand at a few spots only, with those spots. They are left out of the picture while none of them is near it, so that the rest of the fair costs no draw call for them. */
  private readonly local: { mesh: Object3D; at: readonly { x: number; z: number }[] }[] = [];
  /** The ponds: where each is and how far it reaches. */
  private readonly ponds: readonly { x: number; z: number; size: number }[];
  private readonly ground: Mesh;
  /** True on a device that asks for less motion. The view is never blurred there. */
  calm = false;
  /** Counts the changes of the shaders, and whether a picture has been drawn yet. */
  private fitting = 0;
  private begun = false;
  private fitted: readonly Effect[] = [];
  private readonly scenery: Scenery;
  private shadow = { x: Infinity, z: 0, reach: 0 };
  /** Where the sun stands, one long. */
  private readonly from = new Vector3(0, 1, 0);
  /** How thick the haze is against a clear day. */
  private hazy = 1;
  /** How many times the picture of the shadows has been drawn. */
  shadowsDrawn = 0;
  private readonly map: GroundsMap;
  /** The animals that are built in code, a mesh for each kind. They stand still. */
  private herds: Mesh[] = [];
  /** The living animals. From far off all animals are too small to see and are left out. */
  private flock: Flock | null = null;
  private people: Guests | null = null;
  private readonly seed: number | undefined;
  private seconds = 0;
  /** The second of the day's clock, for the small moves of people who stand. */
  peopleSeconds = 0;
  /** How long the last picture's people took to put in place, in milliseconds of script. */
  peopleTime = 0;
  private still = false;
  private readonly solid: Material;
  /** The same for the animals built in code, which nobody has painted. */
  private readonly coat: Material = material('solid', { wet: true });
  /** The player's switches for the light and the surfaces. */
  private readonly switches = Object.fromEntries(SWITCHES.map((s) => [s, true])) as Record<Switch, boolean>;
  /** The light as it was last set, the hour of its clouds, and how wide the sun's shadows spread in it. */
  private light: Light = stillLight(0);
  private hour = 0;
  private skyAsOf: unknown[] = [];
  private readonly rain = new Rain();
  /** How hard it rains now, from 0 to 1. */
  private raining = 0;
  /** The closing show, from the first night that has one. */
  private showLights: ShowLights | null = null;
  /** The line round the zone whose numbers are open. */
  private zoneLine: Mesh | null = null;

  /** The mark at the stand that is picked. */
  private picked: Mesh | null = null;

  /** Called when something new can be drawn, such as an animal whose picture has come. */
  onChange: () => void = () => {};
  private readonly changed = (): void => this.onChange();

  /** Builds everything from a map in scene units, with the stands of a fair on their lots when it is given them. Throws when the browser has no WebGL. */
  constructor(canvas: HTMLCanvasElement, map: GroundsMap, touch: boolean, setting: AnimalSetting = 'realistic', seed?: number, gradeOf: GradeOf = plainGrade, onLot?: OnLot, scene: Scenery = { worn: false }) {
    this.scenery = scene;
    this.map = map;
    this.seed = seed;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.75 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(touch ? 2048 : Math.min(4096, this.renderer.capabilities.maxTextureSize));
    this.scene.add(this.sun, this.sun.target, this.sky);

    const { rides, lamps, trees, fences } = furnitureOf(map);
    const parts = newParts();
    drawBuildings(parts, map, scene.worn);
    drawGates(parts, map);
    drawSpots(parts, map);
    // The rides are a mesh of their own, of smooth painted steel, with a plain form of each and a fine one behind it.
    const still = newParts(), close = newParts();
    drawRides({ ...still, signs: parts.signs }, rides, scene.worn);
    drawRides(close, rides, scene.worn, true);
    drawPlots(parts, map);
    const lift = map.landmarks.find((l) => l.line), services = servicesOf(map);
    if (lift) drawLift(parts, lift);
    drawServices(parts, map, services);
    drawStops(parts, map);
    const stalls = stallsOf(map);
    const games = [parts.signs.colors.length];
    drawStalls(parts, stalls, map.signs?.games);
    games.push(parts.signs.colors.length);
    drawYards(parts, yardsOf(map));
    drawMarquees(parts, marqueesOf(map, rides));
    for (const c of parkedCarts(map)) parts.solid.at(c.x, 0, c.z, c.turn, () => drawCart(parts.solid, c));

    const plain = groundLayers(map), layers = withFlaws(plain, flawsOf(map, scene.worn), padsOf(map), scene.worn), ground = this.add([...layers.map((l) => l.model)], material('ground'), false, layers);
    const wear = wearField(map, plain, { worn: scene.worn, lots: lotsWorn(map, gradeOf), trees: [...trees.oaks, ...trees.pines] });
    const worn = shared.wear.value = new DataTexture(wear.bytes, wear.columns, wear.rows), cracks = shared.cracks.value = new DataTexture(crackPicture(), WEAR.cracks.size, WEAR.cracks.size, RedFormat);
    worn.magFilter = worn.minFilter = LinearFilter;
    Object.assign(cracks, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4 });
    worn.needsUpdate = cracks.needsUpdate = true;
    shared.worn.value = scene.worn ? 1 : 0;
    const shade = contactField(map.bounds.frame, scene.solids ?? solidsOf(map, gradeOf)), under = shared.contact.value = new DataTexture(shade.bytes, shade.columns, shade.rows, RedFormat);
    Object.assign(under, { magFilter: LinearFilter, minFilter: LinearFilter, unpackAlignment: 1, needsUpdate: true });
    const dome = shared.sky.value = new DataTexture(new Uint8Array(EFFECTS.sky.size ** 2 * 4), EFFECTS.sky.size, EFFECTS.sky.size);
    dome.magFilter = dome.minFilter = LinearFilter;
    ground.renderOrder = -1;
    this.ground = ground;
    this.ponds = map.water.map((w) => { const xs = w.polygon.map((p) => p[0]), zs = w.polygon.map((p) => p[1]); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2, size: Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 }; });
    const solid = this.solid = material('solid', { wet: true, paint: 'still' }), glow = material('glow');
    // The sign on the drop ride stands higher than anything else.
    const whole = this.add([parts.solid], solid), low = whole.customDepthMaterial = lowShade(STYLE.marquee.tower.y - 0.1), works = new Mesh(kitGeometry(still, close), material('mixed', { paint: 'moving' }));
    Object.assign(works, { castShadow: true, receiveShadow: true, frustumCulled: false, customDepthMaterial: low });
    this.scene.add(works);
    this.forms.push({ geometry: works.geometry, plain: cornersOf(still) });
    this.roofs = new StageRoofs(roofedStages(map), parts.cover);
    this.scene.add(...this.roofs.meshes);
    // Drawn before the lights and shades that are also see-through, so windows never cover those.
    const panes = this.add([parts.glass], material('glass'), false), bulbs = this.add([parts.glow], glow, false);
    panes.renderOrder = -1;

    const stands = map.foodLots.flatMap((r) => standsOf(r, map)), booths = map.merchandise.flatMap((r) => boothsOf(r, map)), posts = lamps.map(([x, z]): Copy => ({ x, z, turn: 0 }));
    // The stands are a mesh of their own, so a change of grade will only build them again.
    const kit = newParts(), small = newParts();
    drawStands(kit, stands, map.signs?.stands, gradeOf, onLot, EMPTY_LOT, small);
    drawMats(kit, stands, gradeOf);
    // The names of the booths have a picture of their own: one for all would be more than a phone can hold.
    const wares = { ...kit, signs: newParts().signs };
    drawBooths(wares, booths, gradeOf, stands.length, { old: scene.worn, small });
    this.local.push({ mesh: this.names(wares.signs, MARKET.sign.lit, touch), at: booths });
    const row = new Mesh(kitGeometry(kit, small), material('mixed', { paint: 'still' }));
    this.stands = { kit: row.geometry, plain: (kit.solid.triangles + kit.glow.triangles + kit.glass.triangles) * 3 };
    this.shutters = { mesh: this.copy(shutterShape(), solid, stands, false), each: shuttersOf(stands, gradeOf) };
    this.shutters.mesh.count = 0;
    row.castShadow = row.receiveShadow = true;
    row.frustumCulled = false;
    this.scene.add(row);
    // Every lettered sign shares one picture.
    parts.signs.points.push(...kit.signs.points);
    parts.signs.colors.push(...kit.signs.colors);
    const unnumbered = parts.signs.colors.length;
    // The cards on the lots come after this and have no glow.
    this.unlit = { bulbs: [parts.glow, kit.glow, small.glow], signs: [{ points: parts.signs.points.slice(), colors: parts.signs.colors.slice() }] };
    this.vents = stands.map((s, i) => { const grade = gradeOf(i); return grade === null ? null : ventOf(s, i, grade); });
    drawLotCards(parts, lotsOf(map, gradeOf));
    const { geometry, texture: painted } = signSheet(parts.signs, touch, this.renderer.capabilities.getMaxAnisotropy()), signs = new Mesh(geometry, signMaterial(painted));
    this.signs = { geometry, plain: unnumbered };
    lightBoards(geometry, games[0]!, games[1]!);
    // The boards behind the words are solid and cast the shadow.
    signs.receiveShadow = true;
    signs.frustumCulled = false;
    this.scene.add(signs);
    this.insides = new Insides(map, whole.geometry, [panes.geometry, bulbs.geometry, geometry], scene.fills ?? new Map(), { worn: scene.worn, seed: seed ?? 0, lids: roofedStages(map).length, changed: this.changed });
    this.scene.add(this.insides.group);
    this.setAnimals(setting);
    const leaf = material('leaf');
    this.groves = { oak: this.grove(COPIES.oak(), leaf, trees.oaks), pine: this.grove(COPIES.pine(), leaf, trees.pines) };
    this.stageTrees = new StageTrees(roofedStages(map), { oak: trees.oaks, pine: trees.pines }, STYLE.camera);
    this.scene.add(this.stageTrees.mesh);
    // A tree that can fade before a stage keeps its plain crown.
    const fading = new Set(this.stageTrees.trees.flatMap((q) => (q.kind === 'oak' ? [q.index] : []))), lobes = this.grove(COPIES.oakLobes(), leaf, trees.oaks.filter((_, i) => !fading.has(i)));
    this.crowns = new Crowns(leaf);
    this.crowns.add(trees.oaks.filter((_, i) => !fading.has(i)));
    this.scene.add(this.crowns.mesh);
    this.copy(COPIES.lamp(), solid, posts);
    const dark = scene.hung?.dark ?? new Set<number>();
    this.copy(COPIES.lampLight(), glow, posts.filter((_, i) => !dark.has(i)), false);
    this.things.fine.push(lobes);
    this.copy(COPIES.fence(), solid, fences.fair);
    this.copy(COPIES.rail(), solid, fences.plots);
    const named = markersOf(map, roofTop, STYLE.markerHeights, STYLE.markerHeights.low), served = serviceMarks(map, services, roofTop), { mark, markSize } = STYLE.services;
    this.markers = [...named, ...served];
    this.named = named.length;
    this.markBase = this.markers.map((m) => m.y);
    this.marks = this.copy(COPIES.marker(), glow, this.markers.map((m, i): Copy => ({ x: m.at[0], y: m.y, z: m.at[1], turn: 0, ...(i < named.length ? { color: STYLE.markerColor } : { color: mark, scale: markSize }) })), false);
    const strips = stripMaterial();
    this.movers = new Movers(map, rides, strips, scene.worn);
    this.strips = new Mesh(stripGeometry(standingLights(map, rides), scene.worn), strips);
    this.play = new StallPlay(stalls);
    this.scene.add(...this.play.meshes, ...this.movers.meshes, ...this.movers.lights, this.strips);
    if (this.movers.wheels) this.local.push(this.movers.wheels);
    this.pose(0);

    const burning = lamps.filter((_, i) => !dark.has(i));
    this.glows = lampGlows([...burning.map(([x, z]) => [x, STYLE.lamps.high + 0.3, z] as const), ...showcaseLamps(map)]);
    this.lampCount = this.glows.length;
    this.halos = new Points(glowGeometry(this.glows), haloMaterial());
    this.halos.frustumCulled = false;
    this.scene.add(this.halos);

    const { width, height } = map.bounds.frame, columns = Math.ceil(width / LIGHT_CELL), rows = Math.ceil(height / LIGHT_CELL);
    const field = lightField([...glasshouseLights(map), ...stalls.map((s) => poolOf(s)), ...showcaseLights(map), ...spanLights(scene.hung, lamps, scene.worn), ...nightLights(map, lamps.filter((_, i) => !dark.has(i)), [...booths.filter((_, i) => i % 4 === 1), ...services.filter((s) => !s.indoors).map((s) => ({ x: s.at[0], z: s.at[1] }))], rides)], { width, height }, columns, rows);
    dryInto(field, coversOf(map, gradeOf).flatMap((c) => (c.dry ? [c.dry] : [])), { width, height }, columns, rows);
    const texture = new DataTexture(field, columns, rows);
    texture.magFilter = texture.minFilter = LinearFilter;
    texture.needsUpdate = true;
    shared.lamps.value = texture;
    shared.size.value.set(width, height);
    const lit = roofedStages(map);
    this.stages = lit.map((s) => s.id);
    this.stageLights = new StageLights(lit, texture, { width, height });
    this.power = new StandLights(stands, gradeOf, this.stands.kit, geometry, texture, { width, height });
    this.close(new Set(stands.flatMap((_, i) => (gradeOf(i) === null ? [] : [i]))));
    this.beams = new Beams([...lampBeams(burning, STYLE.lamps.high), ...treeBeams([...trees.oaks, ...trees.pines]), ...stageBeams(lit)], lit.length);
    this.particles = new Particles(this.vents.length, map.foodSpine.line);
    this.street = streetOf(map.foodSpine.line);
    this.scene.add(this.rain.mesh, this.beams.mesh, this.particles.mesh);
    this.setLight(stillLight(0));
  }

  /** Has the graphics card make all its programs at once, beside the rest of the opening, rather than one after another at the first picture. */
  warm(): void { this.renderer.compile(this.scene, this.camera); }

  /** Names on cloth, as a mesh with a picture of their own. They are lit by what is round them, and less than a board. */
  private names(signs: Model, lit: number, small = false): Mesh {
    const { geometry, texture } = signSheet(signs, small, this.renderer.capabilities.getMaxAnisotropy()), mesh = new Mesh(geometry, signMaterial(texture));
    lightBoards(geometry, 0, signs.colors.length, lit);
    Object.assign(mesh, { receiveShadow: true, frustumCulled: false });
    this.scene.add(mesh);
    return mesh;
  }

  private add(models: readonly Model[], m: Material, casts = true, layers?: Parameters<typeof geometryOf>[1]): Mesh {
    const mesh = new Mesh(geometryOf(models, layers), m);
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return mesh;
  }

  /** Adds trees, with soft light on their crowns. */
  private grove(model: Model, m: Material, list: readonly Copy[]): InstancedMesh { const mesh = this.copy(model, m, list); rounded(mesh.geometry); return mesh; }

  /** Adds one mesh with a copy of a shape for each place. Things that stand close together are left out while none is in view. */
  private copy(model: Model, m: Material, list: readonly Copy[], casts = true, together = false): InstancedMesh {
    const mesh = new InstancedMesh(geometryOf([model]), m, list.length), o = new Object3D(), c = new Color();
    list.forEach((t, i) => {
      o.position.set(t.x, t.y ?? 0, t.z);
      o.rotation.set(0, t.turn, 0);
      o.scale.setScalar(t.scale ?? 1);
      if (t.tall) o.scale.y *= t.tall;
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      if (t.color) mesh.setColorAt(i, c.set(t.color));
    });
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    mesh.frustumCulled = together;
    if (together) mesh.computeBoundingSphere();
    this.scene.add(mesh);
    return mesh;
  }

  /** Draws the animals the other way: realistic or modeled, both alive, or built in code. Nothing else on the grounds changes. */
  setAnimals(setting: AnimalSetting): void {
    for (const mesh of this.herds) { this.scene.remove(mesh); mesh.geometry.dispose(); if (mesh instanceof InstancedMesh) mesh.dispose(); }
    if (this.flock) { this.scene.remove(...this.flock.meshes); this.flock.dispose(); }
    this.herds = [];
    this.flock = null;
    const pens = pensOf(this.map);
    if (setting !== 'code') { this.flock = new Flock(pens, this.seed, setting, this.changed); this.scene.add(...this.flock.meshes); } else {
      const animals = animalsIn(pens);
      this.herds = Object.entries(ANIMALS).map(([kind, shape]) => this.copy(shape(), this.coat, animals.filter((a) => a.kind === kind), true, true));
    }
    // The picture of the shadows still shows the old ones.
    this.shadow = { x: Infinity, z: 0, reach: 0 };
  }

  /** Puts the people on the grounds, in place of those who were there. They follow the clock of the day, not the one that turns the rides. */
  setPeople(people: Guests): void {
    if (this.people) { this.scene.remove(...this.people.meshes); this.people.dispose(); }
    this.people = people;
    this.scene.add(...people.meshes);
    this.warm();
  }

  /** Puts up the scenery between the rides. Every level shows what the crowd walks round, in its plain form, the trees and the grass; medium and high show the rest of it and the paths. The page calls it once, after the fences. */
  dress(fill: Fill, cuts: readonly (readonly [Point, Point])[] = [], more?: Garlands, last: { trees: readonly Copy[]; lamps: WalkLamps } = { trees: [], lamps: { lit: [], out: [] } }): void {
    const plain = newParts(), fine = newParts(), { worn } = this.scenery, paths = pathLayer(fill, worn);
    drawFillPlain(plain, fill, worn);
    // Grass without a kerb is part of the ground itself, and the lawns with one get the same grass on top.
    drawFillFine(fine, { ...fill, open: [] }, worn);
    sow(this.map, shared.wear.value!.image.data as Uint8Array, fill, cuts, worn); shared.wear.value!.needsUpdate = true;
    const high = newParts(), { lit, out } = last.lamps, { high: top, walks } = STYLE.lamps;
    for (const [x, z] of [...lit, ...out]) { plain.solid.round(0.2, 0.1, 0.5, x, 0, z, '#23252b', 5); plain.solid.round(0.09, 0.07, top, x, 0, z, '#23252b', 5); plain.solid.round(0.4, 0.1, 0.3, x, top + 0.5, z, '#e9b84a', 6); }
    for (const [x, z] of lit) fine.glow.round(0.2, 0.32, 0.5, x, top, z, '#ffe6b0', 6);
    if (more) drawGarlands(high, more, worn);
    drawFillClose(high, fill, worn);
    const grass = new Model(), { high: kerb, wide } = FILL.kerb, turf = material('ground');
    for (const { x, z, r } of fill.grass) grass.sheet(Array.from({ length: 18 }, (_, k): Point => [x + Math.sin((k * Math.PI) / 9) * (r - wide * 0.8), z + Math.cos((k * Math.PI) / 9) * (r - wide * 0.8)]), kerb + 0.085, STYLE.ground.grass);
    turf.depthTest = turf.depthWrite = true;
    const kit = new Mesh(kitGeometry(plain, fine, high), material('mixed'));
    kit.castShadow = kit.receiveShadow = true;
    kit.frustumCulled = false;
    this.scene.add(kit);
    const trees = [...fillTrees(fill, worn), ...last.trees];
    rounded(this.copy(COPIES.oak(), material('leaf'), trees).geometry);
    this.crowns.add(trees);
    this.beams.add(treeBeams(trees));
    this.glowBy([fine.glow], []);
    this.glows.push(...bulbGlows(high.glow).map((g) => ({ ...g, wide: g.wide * FURNISH.garlands.glow })));
    this.shineOn();
    const ground = this.add([paths.model], material('ground'), false, [paths]);
    ground.renderOrder = -1;
    this.fill = { kit, large: plain.solid.triangles * 3, medium: [plain, fine].reduce((n, p) => n + p.solid.triangles + p.glow.triangles + p.glass.triangles, 0) * 3, ground, lawns: this.add([grass], turf, false, [{ surface: SURFACE.grass, model: grass }]) };
    this.cooling = new Cooling(fill.cool, worn);
    this.scene.add(this.cooling.tents, this.cooling.mist);
    this.local.push({ mesh: this.cooling.tents, at: fill.cool }, { mesh: this.names(plain.signs, LOOKS.tents.lit), at: fill.tents });
    this.shine([...fillLights(fill, worn), ...(more ? garlandLights(more, worn) : []), ...lit.map((at) => ({ at, reach: walks.reach, power: walks.power, color: [1, 0.72, 0.36] as const }))]);
    this.shadow = { x: Infinity, z: 0, reach: 0 };
    this.level();
  }

  /** Shows the cooling stations of the plan and the day. True when a spot looks different now. */
  cool(now: Stations): boolean {
    if (!this.cooling?.show(now)) return false;
    this.shadow = { x: Infinity, z: 0, reach: 0 };
    return true;
  }

  /** Puts in what waits for the network of the crowd: all that stands between the stands or hangs over them, and the tracks that feet have made. The page calls it once, after its first picture. */
  settle(map: GroundsMap, things: Things, tracks: readonly (readonly [Point, Point])[]): void {
    const { worn, hung } = this.scenery, props = newParts(), fine = newParts(), wear = shared.wear.value!;
    drawProps(props, things, worn);
    if (hung) drawFine(fine, things, hung, furnitureOf(map).lamps, worn);
    // The small things come last in one mesh with the larger ones, so a level can stop before them.
    Object.assign(this.things, { props: this.add([props.solid, fine.solid], this.solid), large: props.solid.triangles * 3 });
    this.things.fine.push(this.add([fine.glow], material('glow'), false));
    this.glowBy([...(this.unlit?.bulbs ?? []), fine.glow], this.unlit?.signs ?? []);
    this.unlit = null;
    tread(map, wear.image.data as Uint8Array, tracks, worn);
    wear.needsUpdate = true;
    const under = shared.contact.value!;
    contactUnder(map.bounds.frame, under.image.data as Uint8Array, KINDS.flatMap((kind) => things[kind].map((t) => ({ at: [t.x, t.z] as Point, r: FURNISH.kinds[kind].room * 0.6 }))));
    under.needsUpdate = true;
    this.shadow = { x: Infinity, z: 0, reach: 0 };
    this.level();
  }

  /** Puts up the fences round the rides and the ticket booths, which every level shows, since the crowd walks round them. The page calls it once, with the rest of what waits for the network. */
  raise(rails: readonly Rail[], booths: readonly Copy[]): void {
    const kit = newParts(), fine = newParts(), { worn } = this.scenery, looks = looksOf(furnitureOf(this.map).rides, worn);
    for (const p of [kit, fine]) { drawRails(p.solid, rails, worn, looks); drawEntrances(p, rails, looks, worn, p === fine); drawTicketBooths(p, booths, worn); }
    const mesh = new Mesh(kitGeometry(kit, fine), material('mixed')), { geometry, texture } = signSheet(kit.signs, false, this.renderer.capabilities.getMaxAnisotropy()), words = new Mesh(geometry, signMaterial(texture));
    mesh.castShadow = mesh.receiveShadow = words.receiveShadow = true;
    mesh.frustumCulled = words.frustumCulled = false;
    this.scene.add(mesh, words);
    this.forms.push({ geometry: mesh.geometry, plain: cornersOf(kit) });
    this.finely = null;
    this.local.push({ mesh, at: [...rails.flatMap((r) => r.panels.map(([[x, z]]) => ({ x, z }))), ...booths] }, { mesh: words, at: [...booths, ...rails.map((r) => ({ x: r.entry[0][0], z: r.entry[0][1] }))] });
    this.glowBy([kit.glow], [kit.signs]);
    // The bulbs of the booths light the ground round them.
    const { reach, power, color } = MIDWAY.booths.light;
    this.shine(booths.map((b) => ({ at: [b.x, b.z], reach, power, color: color as [number, number, number] })));
    this.shadow = { x: Infinity, z: 0, reach: 0 };
  }

  /** Gives lit things and signs their soft glow. */
  private glowBy(bulbs: readonly Model[], signs: readonly Pick<Model, 'points' | 'colors'>[]): void {
    this.glows.push(...bulbs.flatMap(bulbGlows), ...signs.flatMap(signGlows));
    this.shineOn();
    this.level();
  }

  /** Draws the soft glows of all that is lit now. */
  private shineOn(): void { const { start, count } = this.halos.geometry.drawRange; this.halos.geometry.dispose(); this.halos.geometry = glowGeometry(this.power.shining(this.glows)); this.halos.geometry.setDrawRange(start, count); }

  /** Adds lights to the night's light on the ground. */
  private shine(lights: readonly Lamp[]): void {
    this.power.add(lights);
    this.stageLights.redraw();
  }

  /** Sets how much detail is drawn: 0 leaves out the cards on the lots, all that stands between the stands and the cracks in the paving, and 1 the small and hanging things. */
  set detail(detail: 0 | 1 | 2) {
    if (this.shown !== detail) this.shadow = { x: Infinity, z: 0, reach: 0 };
    this.shown = detail;
    this.level();
  }

  /** Turns on what only the level Ultra has, on top of all that detail 2 shows. */
  set ultra(on: boolean) { this.deepest = on; this.level(); }

  private level(): void {
    const detail = this.shown;
    this.insides.plain = detail === 0;
    const { props, large } = this.things;
    if (props) { props.visible = detail > 0; props.geometry.setDrawRange(0, detail > 1 ? Infinity : large); }
    for (const mesh of this.things.fine) mesh.visible = detail > 1;
    if (this.fill) this.fill.ground.visible = detail > 0;
    if (this.fill) this.fill.kit.geometry.setDrawRange(0, detail > 1 ? Infinity : detail ? this.fill.medium : this.fill.large);
    shared.fine.value = detail > 0 ? 1 : 0;
    this.extras = extrasOf(detail, this.switches, this.deepest);
    this.halos.geometry.setDrawRange(0, this.extras.glow > 0 ? Infinity : this.lampCount);
    this.beams.mesh.visible = this.extras.beams > 0;
    this.refit(effectsOf(detail, this.switches, this.deepest));
  }

  /** Changes what the shaders add. Their new programs are made beside the picture, which goes on as it was until they are ready. */
  private refit(effects: readonly Effect[]): void {
    const turn = ++this.fitting, before = this.fitted;
    if (!this.begun) { this.fitted = effects; return setEffects(effects); }
    if (effects.join() === before.join()) return setEffects(effects);
    setEffects(effects);
    this.renderer.compile(this.scene, this.camera);
    // three.js knows when a program is ready, but its types do not say so.
    const making = (this.renderer.info.programs ?? []) as unknown as { isReady(): boolean }[];
    setEffects(before);
    const wait = (): void => {
      if (turn !== this.fitting) return;
      if (!making.every((p) => p.isReady())) { setTimeout(wait, 30); return; }
      this.fitted = effects;
      setEffects(effects);
      this.onChange();
    };
    wait();
  }

  /** Turns one of the switches for the light and the surfaces on or off. */
  turn(s: Switch, on: boolean): void { this.switches[s] = on; this.level(); }

  /** Puts everything that moves where it is at a second. The still parts of the fair are not touched. Held still, the animals stand or eat instead of stopping in mid step. */
  pose(seconds: number, still = false): void {
    this.seconds = seconds;
    this.still = still;
    this.movers.pose(seconds);
    this.cooling?.pose(seconds, still, this.shown === 0);
    if (this.strips.visible) driftLights(seconds);
  }

  /** Sets all the light at once: the sun or moon, the sky, the haze and how far the lamps are up. The shadows are drawn again only if the sun has moved. */
  setLight(light: Light, hour = this.hour): void {
    this.light = light;
    this.hour = hour;
    this.beams.light(light);
    const n = light.night, air = shared.haze.value;
    shared.night.value = n;
    paint(this.sun.color, light.sun);
    this.sun.intensity = light.sunPower;
    paint(this.sky.color, light.sky);
    paint(this.sky.groundColor, light.ground);
    this.sky.intensity = light.skyPower;
    paint(shared.fill.value, light.fill).multiplyScalar(light.fillPower);
    shared.away.value.set(...light.away);
    paint(hazy, light.haze);
    air.set(hazy.r, hazy.g, hazy.b, air.w);
    this.hazy = light.hazy;
    this.sun.shadow.intensity = light.shadow;
    this.sun.shadow.radius = light.soft;
    this.halos.visible = this.strips.visible = n > 0.01;
    this.movers.light(this.strips.visible);
    const [x, y, z] = light.from;
    if (this.from.x === x && this.from.y === y && this.from.z === z) return;
    this.from.set(x, y, z);
    this.shadow = { x: Infinity, z: 0, reach: 0 };
  }

  /** Lets it rain, wets the ground and the roofs, and lets the clouds of a storm glow, each from 0 to 1. The shadows are not drawn again for it. */
  setWeather({ rain, wet }: Pick<Falling, 'rain' | 'wet'>, glow: number): void {
    this.raining = rain;
    shared.wet.value = wet;
    shared.glow.value.set(RAIN.glow.color).multiplyScalar(RAIN.glow.power * glow);
  }

  /** Says which outdoor stands serve now, by lot and food. Only those that cook have smoke or steam over them. */
  cook(serving: readonly { lot: number; food: string }[]): void {
    this.close(new Set(serving.map((s) => s.lot)));
    this.particles.cook(serving.flatMap(({ lot, food }) => { const at = this.vents[lot], plume = plumeOf(food); return at && plume ? [{ at, plume }] : []; }));
  }

  /** Lets the shutters down and turns the lights off at all stands but the ones that serve. */
  private close(open: ReadonlySet<number>): void {
    const { mesh, each } = this.shutters, o = new Object3D();
    let n = 0;
    each.forEach((s, lot) => {
      if (!s || open.has(lot)) return;
      o.position.set(s.x, s.y, s.z); o.rotation.set(0, s.turn, 0); o.scale.set(s.wide * s.size, s.high * s.size, s.size); o.updateMatrix();
      mesh.setMatrixAt(n++, o.matrix);
    });
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    this.power.set(open);
    this.stageLights.redraw();
    this.shineOn();
  }

  /** Says how tonight's concert stands: how many sit in the hall and for how many hours its doors have been open, or null. It is seen with the roof of the hall off. */
  sing(concert: Insides['concert']): void { this.insides.concert = concert; }

  /** Puts the parade where it is on the food street, with its confetti, by the share of its hour that has gone, or takes it off. What the plan sends out on this day is built as soon as it is known, so that no picture waits for it. */
  parade(share: number | null, plan: { day: number; floats: number } | null = null): void {
    const { people, scenery, street } = this, bodies = !people?.march, key = plan ? `${plan.day} ${plan.floats} ${bodies}` : '';
    if ((this.marching?.key ?? '') !== key) {
      if (this.marching) { this.scene.remove(this.marching.floats.group); this.marching.floats.dispose(); }
      const parade = plan && paradeOf(this.seed ?? 0, plan.day, plan.floats);
      this.marching = parade && { key, parade, floats: new Floats(parade, street, scenery.worn, bodies) };
      if (this.marching) { this.scene.add(this.marching.floats.group); this.warm(); }
    }
    const { parade = null, floats } = this.marching ?? {}, now = parade && share !== null ? passingAt(share, parade, street) : null;
    floats?.show(now, this.seconds, this.from, this.extras.glow > 0 && shared.night.value > 0.01);
    if (people) { people.crowd.parade = now; people.march?.(parade, now); }
    this.particles.party(now ? confettiAt(share) : 0, now ? Math.max(0, now.head - now.long) : 0, now ? Math.min(street.long, now.head) : 0);
  }

  /** How full the car parks are, from 0 to 1. */
  full = 0;

  /** Lets cars stand on these stalls. The page calls it once, with the rest of what waits for the network, since guests walk in through the lots. */
  park(stalls: readonly Stall[]): void { this.parked = new ParkedCars(stalls, this.solid); this.scene.add(...this.parked.meshes); }

  /** Draws the closing show as it stands, with fewer points when asked. Nothing is made for it until there is one. */
  setShow(show: ClosingShow, few: boolean): void {
    if (!show.kind && !this.showLights) return;
    if (!this.showLights) { this.showLights = new ShowLights(); this.scene.add(...this.showLights.meshes); }
    this.showLights.show(show, few);
  }

  /** Draws a line round the pieces of ground of a zone, in one draw call, or takes it away. It is wide enough to see at a view height. */
  outline(rings: readonly (readonly Point[])[] | null, color = '#ffffff', height = 0): void {
    if (this.zoneLine) { this.scene.remove(this.zoneLine); this.zoneLine.geometry.dispose(); (this.zoneLine.material as Material).dispose(); this.zoneLine = null; }
    if (!rings) return;
    const m = new Model(), { wide, share, high, power } = RAIN.zone;
    for (const ring of rings) strip(m, closed(ring), Math.max(wide, height * share), color);
    this.zoneLine = new Mesh(geometryOf([m]), new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: power, depthWrite: false }));
    this.zoneLine.position.y = high;
    this.zoneLine.frustumCulled = false;
    this.zoneLine.renderOrder = -1;
    this.scene.add(this.zoneLine);
  }

  /** Marks a thing that the player has picked: a still line round it on the ground and, over a stand or a stall, a small point above it. One draw call, and none when nothing is picked. */
  mark(target: Target | null, height = 0): void {
    if (this.picked) { this.scene.remove(this.picked); this.picked.geometry.dispose(); (this.picked.material as Material).dispose(); this.picked = null; }
    if (!target) return;
    const m = new Model(), { room, wide, share, color, power, over, size } = STANDS.press.mark, line = Math.max(wide, height * share);
    strip(m, closed(ringOf(target, room + line / 2)), line, color);
    if (target.kind !== 'hall') m.round(0.05, size, size * 1.6, target.x, over, target.z, color, 8);
    this.picked = new Mesh(geometryOf([m]), new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: power, depthWrite: false }));
    this.picked.position.y = RAIN.zone.high * 1.5;
    this.picked.frustumCulled = false;
    this.scene.add(this.picked);
  }

  /** Takes a tree out of the page's own copies while its ghost is drawn, and puts it back. */
  private readonly swapTree = ({ kind, index, tree }: StageTree, ghost: boolean): void => {
    const o = this.spot, mesh = this.groves[kind], size = ghost ? 0 : tree.scale ?? 1;
    o.position.set(tree.x, tree.y ?? 0, tree.z); o.rotation.set(0, tree.turn, 0); o.scale.set(size, size * (tree.tall ?? 1), size); o.updateMatrix(); o.rotation.set(0, 0, 0);
    mesh.setMatrixAt(index, o.matrix);
    mesh.instanceMatrix.addUpdateRange(index * 16, 16);
    mesh.instanceMatrix.needsUpdate = true;
  };

  /** Lets the lights of the stages follow the acts, by the people's own clock. With nobody on the grounds there is no act. */
  private lightStages(): void {
    const crowd = this.people?.crowd;
    let moved = false;
    this.stages.forEach((id, k) => { const place = crowd?.walks.places.findIndex((p) => p.id === id) ?? -1, up = place < 0 ? 0 : stageLight(place, crowd!.hourNow); if (this.stageLights.set(k, up)) { this.roofs.setLights(k, up); this.beams.stage(k, up); moved = true; } });
    if (moved) this.placeMarks();
  }

  /** Puts the markers where they are now: they shrink away over an open stage, and one may be raised during an act. */
  private placeMarks(): void {
    const { roofs, marks, spot: o } = this;
    this.markers.forEach((m, i) => { const [x, z] = roofs.spotFor(m.at); m.y = this.markBase[i]! + roofs.liftAt(m.at); o.position.set(x, m.y, z); o.scale.setScalar(roofs.markerAt(m.at) * (i < this.named ? 1 : STYLE.services.markSize)); o.updateMatrix(); marks.setMatrixAt(i, o.matrix); });
    marks.instanceMatrix.needsUpdate = true;
  }

  /** Lets the roof of a stage that the view is close to fade, or come back, over some seconds, and with it the trees in the way. True while one is on its way. */
  watchStages(view: View, screen: Screen, seconds: number, ask?: Ask): boolean {
    const inside = this.watchInsides(view, screen, seconds, ask);
    return this.watchRoofs(view, screen, seconds) || inside;
  }

  /** The building whose roof is off now, by its id, or null. */
  get opened(): string | null { return this.insides.opened; }

  /** Lets the roof of the big building that the view is close to come off, or come back. Its lamps are lit while it is off, and the sun reaches its floor. */
  private watchInsides(view: View, screen: Screen, seconds: number, ask?: Ask): boolean {
    const { insides } = this, { moved, turned } = insides.watch(view, screen.width / screen.height, seconds, ask), act = insides.act;
    if (this.flock) this.flock.open = insides.room?.id ?? null;
    if (turned) this.shadow = { x: Infinity, z: 0, reach: 0 };
    if (turned || act !== this.acting) { this.acting = act; this.power.within(insides.lamps); this.stageLights.redraw(); }
    return moved;
  }

  private watchRoofs(view: View, screen: Screen, seconds: number): boolean {
    const { roofs } = this, before = roofs.shadows, moved = roofs.watch(view, screen.width / screen.height, seconds), turning = this.stageTrees.watch(roofs.on, view.turn, seconds, this.swapTree);
    if (!moved) return turning;
    // Without its roof the sun reaches a stage. The picture of the shadows is drawn again once for that, half way through.
    if (roofs.shadows !== before) this.shadow = { x: Infinity, z: 0, reach: 0 };
    this.placeMarks();
    return true;
  }

  /** Fits the picture to the screen. */
  resize({ width, height }: Screen): void { this.renderer.setSize(width, height, false); }

  /** Draws one picture and tells what it took. */
  draw(view: View, screen: Screen, s: CameraSettings): Cost {
    const a = headingOf(view, s), pitch = (s.pitch * Math.PI) / 180, far = view.height * 1.5 + 200, h = view.height / 2, w = (h * screen.width) / screen.height, cam = this.camera;
    cam.position.set(view.x + Math.sin(a) * Math.cos(pitch) * far, Math.sin(pitch) * far, view.z + Math.cos(a) * Math.cos(pitch) * far);
    cam.lookAt(view.x, 0, view.z);
    Object.assign(cam, { left: -w, right: w, top: h, bottom: -h, near: 1, far: far * 2.5 });
    cam.updateProjectionMatrix();
    shared.pixels.value = (screen.height * this.renderer.getPixelRatio()) / view.height;
    const close = view.height < STYLE.far.animals;
    for (const mesh of this.herds) mesh.visible = close;
    if (close) this.flock?.pose(this.seconds, seenBy(view, screen, s), this.from, shared.night.value > 0.5, this.still);
    else this.flock?.hide();
    this.play.pose(this.seconds, this.still, seenBy(view, screen, s));
    this.stands.kit.setDrawRange(0, this.shown > 0 && view.height < FRONTS.near ? Infinity : this.stands.plain);
    this.signs.geometry.setDrawRange(0, this.shown > 0 && view.height < STANDS.card.near ? Infinity : this.signs.plain);
    const finely = this.shown > 1 && view.height < LOOKS.near;
    if (finely !== this.finely) { this.finely = finely; this.movers.near(finely); for (const { geometry, plain } of this.forms) formOf(geometry, plain, finely); this.shadow = { x: Infinity, z: 0, reach: 0 }; }
    this.crowns.show(seenBy(view, screen, s), this.shown > 1);
    this.lightStages();
    const around = seenBy(view, screen, s);
    this.parked?.show(around, this.full, this.shown > 0);
    for (const { mesh, at } of this.local) mesh.visible = at.some((p) => inView(around, p, STYLE.far.local));
    this.insides.pose(this.seconds, around, this.from, shared.night.value > 0.5, this.still);
    if (this.people) { this.people.crowd.within = this.insides.guests; this.people.crowd.band = this.insides.band; }
    const start = performance.now();
    this.people?.update(seenBy(view, screen, s), shared.pixels.value, this.from, this.still, this.peopleSeconds, this.seconds);
    this.peopleTime = performance.now() - start;
    const passed = Math.min(0.1, this.peopleSeconds - this.trod);
    this.trod = this.peopleSeconds;
    if (this.people && passed > 0 && !this.still && this.extras.particles > 0 && view.height < EFFECTS.particles.dust.close && dusty(this.raining, shared.wet.value)) this.particles.tread(this.people.crowd.figures, shared.wear.value!.image as { data: Uint8Array; width: number; height: number }, this.seconds, passed * this.extras.particles);
    this.particles.show(this.seconds, this.extras.particles);
    shared.haze.value.w = Math.min(0.9, hazeAt(view.height) * this.hazy);
    shared.reach.value.set(far + view.height * STYLE.air.haze.near, far + view.height * STYLE.air.haze.far);
    this.fitShadow(view, Math.hypot(w, h / Math.sin(pitch)));
    this.rain.fall(this.raining, view, a, pitch, screen, this.seconds, shared.night.value);
    this.showLights?.place(view, screen.width / screen.height, screen.height * this.renderer.getPixelRatio());
    if (this.shown > 0) this.paintSky();
    this.begun = true;
    return this.picture(view, seenBy(view, screen, s));
  }

  /** Draws the scene, straight onto the screen or, for what only Ultra has, by way of its own pictures. */
  private picture(view: View, seen: Seen): Cost {
    const { renderer, scene, camera, sun, light, extras: on } = this, water = on.reflections && (shared.wet.value > 0 || this.ponds.some((p) => inView(seen, p, p.size))), cost: Cost = { calls: 0, triangles: 0 };
    const count = ({ calls, triangles }: Cost): void => { cost.calls += calls; cost.triangles += triangles; };
    if (water || on.corners || on.rays || on.blur) this.deep ??= new Deep();
    if (water) {
      const flat = [this.ground, this.fill?.ground, this.halos, this.rain.mesh, this.beams.mesh, this.particles.mesh, ...(this.marching?.floats.flat ?? []), this.marks, this.zoneLine, this.picked, ...(this.showLights?.meshes ?? []), ...(this.people?.meshes ?? []).filter((m) => m.material instanceof ShaderMaterial)];
      this.deep!.reflect(renderer, { scene, camera, sun, light }, flat.filter((m) => m != null), this.middle.set(view.x, 0, view.z));
      count(renderer.info.render);
    }
    if (on.corners || on.rays || on.blur) { count(this.deep!.draw(renderer, { scene, camera, sun, light }, on, mayBlur(on.blur, !this.still, this.calm))); return cost; }
    this.deep?.forget();
    renderer.render(scene, camera);
    count(renderer.info.render);
    return cost;
  }

  /** Draws the sky of the light as it is now, with its tone and the spread of its shadows, for the levels that show them. It does nothing while the light stays the same. */
  private paintSky(): void {
    const { light: l, hour } = this, { spread, widest, weather } = EFFECTS.shadow, c = this.sun.shadow.camera, across = 1 / (c.right - c.left), wide = spread * (1 + (l.soft - 1) * weather);
    // How far a shadow's edge reaches for each step of depth, and at most, as shares of the picture of the shadows. The third is how much further off a wide look may fall on a slope.
    shared.soft.value.set((c.far - c.near) * wide * across, widest * across, 1.2 / ((c.far - c.near) * across));
    const now = [l.night, l.sunPower, l.skyPower, l.shadow, ...l.from, ...l.sun, ...l.top, ...l.low, Math.floor(hour * 10)];
    if (now.every((v, i) => v === this.skyAsOf[i])) return;
    this.skyAsOf = now;
    const { picture, dome } = skyOf(l, Math.floor(hour * 10) / 10, SOFT_BYTES), t = shared.sky.value!, tone = toneOf(l, this.scenery.worn);
    (t.image.data as Uint8Array).set(picture);
    t.needsUpdate = true;
    dome.forEach((d, k) => shared.dome.value[k]!.set(...d));
    shared.tone.value.set(...tone.tint, tone.color);
  }

  /** Lays the shadow picture over what is in view. It is drawn again only after the view has moved well away from the last one. */
  private fitShadow(view: View, seen: number): void {
    const { width, height } = this.map.bounds.frame, most = Math.hypot(width, height) / 2 + 60, reach = Math.min(most, seen * 1.25), old = this.shadow, moved = Math.hypot(view.x - old.x, view.z - old.z);
    if (seen <= old.reach * 1.02 && seen + moved <= old.reach * 1.05 && reach > old.reach * 0.55 || (reach === most && old.reach === most)) return;
    const x = reach === most ? 0 : view.x, z = reach === most ? 0 : view.z, { sun } = this, c = sun.shadow.camera;
    this.shadow = { x, z, reach };
    for (const mesh of this.herds) mesh.castShadow = reach < STYLE.far.animalShadows;
    sun.target.position.set(x, 0, z);
    sun.position.set(x, 0, z).addScaledVector(this.from, 2500);
    Object.assign(c, { left: -reach, right: reach, top: reach, bottom: -reach, near: 2500 - reach * 1.2 - 80, far: 2500 + reach * 1.2 + 80 });
    c.updateProjectionMatrix();
    sun.shadow.normalBias = Math.max(0.06, (reach * 2.2) / sun.shadow.mapSize.x);
    sun.shadow.bias = -0.0006;
    this.renderer.shadowMap.needsUpdate = true;
    this.shadowsDrawn++;
  }
}
