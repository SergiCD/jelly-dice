import type { MeshPhysicalMaterial } from 'three';

// Object-space procedural surfaces: no image downloads, UV seams or random
// hydration differences. The same veins continue across all six faces.
export function textureShader(
  kind: 'none' | 'marble' | 'frost',
): MeshPhysicalMaterial['onBeforeCompile'] {
  return (shader) => {
    if (kind === 'none') return;
    shader.vertexShader =
      'varying vec3 vMatterPosition;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvMatterPosition = position;',
    );
    shader.fragmentShader =
      `
      varying vec3 vMatterPosition;
      float matterNoise(vec3 p) {
        return sin(p.x * 2.7 + sin(p.z * 3.1)) *
          sin(p.y * 3.3 + sin(p.x * 2.3)) * 0.5 + 0.5;
      }
    ` + shader.fragmentShader;
    const effect =
      kind === 'marble'
        ? `
      vec3 p = vMatterPosition;
      float warp = matterNoise(p * 1.7) + 0.28 * matterNoise(p * 4.3);
      float vein = pow(1.0 - abs(sin((p.x + p.y * 0.65 + p.z * 0.4) * 3.8 + warp * 5.0)), 9.0);
      diffuseColor.rgb *= 1.0 - vein * 0.52 - matterNoise(p * 6.0) * 0.035;
    `
        : `
      float cloud = matterNoise(vMatterPosition * 3.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.91, 0.97, 1.0), cloud * 0.3);
    `;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n' + effect,
    );
  };
}
