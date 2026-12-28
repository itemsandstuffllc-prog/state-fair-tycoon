// Reads a GLB file and a PNG picture as plain data. It opens no files and runs nothing it finds, so the tests can use it.
import { inflateSync } from 'node:zlib';

interface Accessor { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }
interface Node { name: string; children?: number[]; mesh?: number; skin?: number; translation?: number[]; rotation?: number[]; scale?: number[] }
interface Json {
  nodes: Node[]; accessors: Accessor[]; bufferViews: { byteOffset?: number; byteLength: number }[]; skins: { joints: number[]; inverseBindMatrices: number }[];
  meshes: { name: string; primitives: { attributes: Record<string, number>; indices: number }[] }[];
  animations?: { name: string; channels: { sampler: number; target: { node: number; path: string } }[]; samplers: { input: number; output: number; interpolation?: string }[] }[];
}

/** One mesh of a file: which node holds it, whether bones move it, and its corners and triangles. */
export interface MeshData { node: number; name: string; skinned: boolean; points: number[]; joints: number[]; weights: number[]; uvs: number[]; faces: number[] }
/** One moving value of a node: its moments in seconds and the values at them. */
export interface Track { node: number; path: 'translation' | 'rotation' | 'scale'; times: number[]; values: number[] }
/** One clip, with its length in seconds. */
export interface Clip { name: string; seconds: number; tracks: Track[] }
/** What a GLB file holds that the bake needs. Joints are node numbers. The bind matrices are 16 numbers for each joint, column by column. */
export interface Rigged { nodes: Node[]; meshes: MeshData[]; joints: number[]; binds: number[]; clips: Clip[] }

const SIZES: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

/** Reads a GLB file: its meshes, its bones and its clips. Throws when it is not one. */
export function readGlb(bytes: Uint8Array): Rigged {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 28 || view.getUint32(0, true) !== 0x46546c67 || view.getUint32(16, true) !== 0x4e4f534a) throw new Error('this is not a GLB file');
  const long = view.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + long))) as Json, body = 28 + long;
  const read = (i: number): number[] => {
    const a = json.accessors[i]!, from = body + (json.bufferViews[a.bufferView]!.byteOffset ?? 0) + (a.byteOffset ?? 0), n = a.count * SIZES[a.type]!;
    const one: Record<number, [number, (at: number) => number]> = { 5126: [4, (at) => view.getFloat32(at, true)], 5125: [4, (at) => view.getUint32(at, true)], 5123: [2, (at) => view.getUint16(at, true)], 5121: [1, (at) => view.getUint8(at)] }, how = one[a.componentType];
    if (!how) throw new Error(`numbers of type ${a.componentType} cannot be read`);
    return Array.from({ length: n }, (_, k) => how[1](from + k * how[0]));
  };
  const skin = json.skins[0];
  return {
    nodes: json.nodes,
    meshes: json.nodes.flatMap((node, i) => (node.mesh === undefined ? [] : json.meshes[node.mesh]!.primitives.map(({ attributes: a, indices }): MeshData => ({
      node: i, name: node.name, skinned: node.skin !== undefined, points: read(a.POSITION!), uvs: read(a.TEXCOORD_0!), faces: read(indices),
      joints: a.JOINTS_0 === undefined ? [] : read(a.JOINTS_0), weights: a.WEIGHTS_0 === undefined ? [] : read(a.WEIGHTS_0),
    })))),
    joints: skin?.joints ?? [], binds: skin ? read(skin.inverseBindMatrices) : [],
    clips: (json.animations ?? []).map((a) => {
      const tracks = a.channels.map(({ sampler, target }): Track => { const s = a.samplers[sampler]!; if (s.interpolation && s.interpolation !== 'LINEAR') throw new Error(`the clip ${a.name} does not run straight between its moments`); return { node: target.node, path: target.path as Track['path'], times: read(s.input), values: read(s.output) }; });
      return { name: a.name, seconds: Math.max(...tracks.map((t) => t.times.at(-1)!)), tracks };
    }),
  };
}

/** A small picture: three numbers from 0 to 255 for each dot, row by row from the top. */
export interface Picture { width: number; height: number; dots: Uint8Array }

/** Reads a plain PNG with 8 bits a colour and no index, as the pack's palettes are. */
export function readPng(bytes: Uint8Array): Picture {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), parts: Uint8Array[] = [];
  if (view.getUint32(0) !== 0x89504e47) throw new Error('this is not a PNG file');
  const width = view.getUint32(16), height = view.getUint32(20), depth = bytes[24], kind = bytes[25], each = kind === 2 ? 3 : kind === 6 ? 4 : 0;
  if (depth !== 8 || !each || bytes[28]) throw new Error('this kind of PNG cannot be read');
  for (let at = 8; at < bytes.length;) { const n = view.getUint32(at), name = String.fromCharCode(...bytes.subarray(at + 4, at + 8)); if (name === 'IDAT') parts.push(bytes.subarray(at + 8, at + 8 + n)); at += n + 12; }
  const raw = inflateSync(Buffer.concat(parts)), row = width * each, out = new Uint8Array(row * height), dots = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) for (let x = 0; x < row; x++) {
    const from = y * (row + 1), left = x >= each ? out[y * row + x - each]! : 0, above = y ? out[(y - 1) * row + x]! : 0, corner = y && x >= each ? out[(y - 1) * row + x - each]! : 0, p = left + above - corner;
    const near = Math.abs(p - left) <= Math.abs(p - above) && Math.abs(p - left) <= Math.abs(p - corner) ? left : Math.abs(p - above) <= Math.abs(p - corner) ? above : corner;
    out[y * row + x] = raw[from + 1 + x]! + [0, left, above, (left + above) >> 1, near][raw[from]!]!;
  }
  for (let i = 0; i < width * height; i++) dots.set(out.subarray(i * each, i * each + 3), i * 3);
  return { width, height, dots };
}
