import * as THREE from 'three'
import { sealTexture } from './textures'

// The rainbow on the back of a CD comes from its grooves splitting light.
// This does the same maths for a foil seal with concentric grooves: for each
// light, work out which wavelengths the grooves send towards the camera.
const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec3 vT;
  varying vec3 vB;
  varying vec3 vN;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    mat3 m = mat3(modelMatrix);
    vT = normalize(m * vec3(1.0, 0.0, 0.0));
    vB = normalize(m * vec3(0.0, 1.0, 0.0));
    vN = normalize(m * vec3(0.0, 0.0, 1.0));
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D seal;
  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec3 vT;
  varying vec3 vB;
  varying vec3 vN;

  vec3 bump(vec3 x) { return max(vec3(0.0), 1.0 - x * x); }

  // Visible spectrum, 400-700nm mapped to 0-1
  vec3 spectrum(float nm) {
    float x = (nm - 400.0) / 300.0;
    if (x < 0.0 || x > 1.0) return vec3(0.0);
    return bump(vec3(4.0) * (x - vec3(0.75, 0.5, 0.25)));
  }

  vec3 diffract(vec3 groove, vec3 L, vec3 V, float spacing) {
    float u = abs(dot(groove, L) + dot(groove, V));
    vec3 c = vec3(0.0);
    for (int n = 1; n <= 3; n++) c += spectrum(u * spacing / float(n));
    return c;
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    vec2 d = p / max(r, 0.001);

    float ink = texture2D(seal, vUv).a;
    // Inner star pattern uses grooves at an angle, so it flashes separately
    float a = atan(p.y, p.x);
    float star = step(r, 0.42 + 0.2 * cos(a * 8.0)) * step(0.06, r);
    vec2 g = mix(d, vec2(d.y, -d.x) * 0.5 + d * 0.86, star);

    vec3 V = normalize(cameraPosition - vWorld);
    vec3 groove = normalize(vT * g.x + vB * g.y);
    float spacing = mix(1650.0, 1150.0, star);

    vec3 c = vec3(0.0);
    c += diffract(groove, normalize(vec3(0.3, 0.9, 0.75)), V, spacing);
    c += diffract(groove, normalize(vec3(-0.9, 0.15, 0.6)), V, spacing) * 0.55;
    c += diffract(groove, normalize(vec3(0.8, -0.5, 0.5)), V, spacing) * 0.35;

    float facing = clamp(dot(vN, V), 0.0, 1.0);
    vec3 silver = vec3(0.10, 0.095, 0.14) * (0.35 + 0.65 * facing);
    float rings = 0.94 + 0.06 * sin(r * 260.0);
    vec3 col = (silver + c * c * 0.75) * rings;
    col = mix(col, col * 0.16 + vec3(0.015, 0.0, 0.04), ink);
    col *= smoothstep(1.0, 0.965, r) * 0.55 + 0.45;

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export const createHologram = () => new THREE.ShaderMaterial({
  vertexShader,
  fragmentShader,
  uniforms: { seal: { value: sealTexture() } },
})
