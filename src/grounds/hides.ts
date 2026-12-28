import { DataTexture, SRGBColorSpace, TextureLoader } from 'three';
import type { MeshLambertMaterial, Texture } from 'three';
import { material } from './materials.ts';

// The pictures of the realistic animals' hides. Each is a small file of the build beside the page's own script. A body with no picture is painted corner by corner.

const FILES = import.meta.glob('./hides/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>, loader = new TextureLoader();
const skins = new Map<string, { material: MeshLambertMaterial; ready: () => boolean }>();
/** Who wants to know when a picture comes. */
const waiting = new Set<() => void>();
/** The colour of a hide whose picture cannot be had. */
const PLAIN = [150, 122, 96, 255];

/** Where the picture of a body is, or nothing when it has none. */
export const pictureOf = (body: string): string | undefined => FILES[`./hides/${body}.webp`];

/** The material of a body, made once. It is ready when its picture has come, and then changed is called. */
export function hideMaterial(body: string, pictured: boolean, changed: () => void): { material: MeshLambertMaterial; ready: () => boolean } {
  waiting.add(changed);
  const name = pictured ? body : '', old = skins.get(name);
  if (old) return old;
  if (!pictured) { const painted = { material: material('beast'), ready: () => true }; skins.set(name, painted); return painted; }
  let here = false;
  const tell = (): void => { here = true; for (const f of waiting) f(); };
  const picture: Texture = loader.load(pictureOf(body) ?? '', tell, undefined, () => { const plain = new DataTexture(Uint8Array.from(PLAIN), 1, 1); plain.colorSpace = SRGBColorSpace; plain.needsUpdate = true; skin.material.map = plain; tell(); });
  picture.colorSpace = SRGBColorSpace;
  picture.anisotropy = 4;
  const skin = { material: material('beast', { picture }), ready: () => here };
  skins.set(name, skin);
  return skin;
}
