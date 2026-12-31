import { ShaderLib, UniformsUtils } from 'three';
import type { WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';
import { ROOFS, faint } from '../../../src/grounds/roofs.ts';

/** What the graphics card is given for a material of the stage roofs. */
function shaderOf(kind: 'solid' | 'leaf'): string {
  const shader = { uniforms: UniformsUtils.clone(ShaderLib.lambert!.uniforms), vertexShader: ShaderLib.lambert!.vertexShader, fragmentShader: ShaderLib.lambert!.fragmentShader } as unknown as WebGLProgramParametersWithUniforms;
  faint(kind, 4, { value: [1, 1, 1, 1] }).onBeforeCompile(shader, null as unknown as WebGLRenderer);
  return shader.fragmentShader;
}
/** The heights between which lamp light fades out in a shader, top first, or null if it has no lamp light. */
const reach = (shader: string): number | null => { const m = /uNight \* [\d.]+ \* smoothstep\(([\d.]+), 1\., vWorld\.y\)/.exec(shader); return m ? Number(m[1]) : null; };

describe('lamp light on the roofs of the open stages', () => {
  it('stops below the roof, so the deck and the performers are lit and the roof does not glow', () => {
    expect(reach(shaderOf('solid'))).toBe(ROOFS.lit);
  });
  it('reaches as high as anywhere else on the trees beside a stage, which have no stage light of their own to hide', () => {
    expect(reach(shaderOf('leaf'))).toBeGreaterThan(ROOFS.lit);
  });
});
