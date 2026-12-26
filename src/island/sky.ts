/** The sky over every scene. */
import * as THREE from 'three';

const NOISE = `float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n21(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`;

/** Sky dome: deeper blue above, haze at the horizon, soft clouds that drift. */
export function skyDome(time: { value: number }, u: { top: { value: THREE.Color }; low: { value: THREE.Color }; glow: { value: THREE.Color }; night: { value: number }; /** How many clouds there are (1 = as always). */ clouds?: { value: number } }): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(110, 24, 14), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { uT: time, uTop: u.top, uLow: u.low, uGlow: u.glow, uNight: u.night, uClouds: u.clouds ?? { value: 1 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform vec3 uTop, uLow, uGlow; uniform float uNight, uClouds; varying vec3 vD;
${NOISE}
float fbm(vec2 p){ return n21(p) * 0.55 + n21(p * 2.1 + 7.0) * 0.28 + n21(p * 4.3 + 3.0) * 0.17; }
void main(){
  vec3 d = normalize(vD); float h = max(d.y, 0.0);
  vec3 c = mix(uLow, uTop, pow(smoothstep(0.0, 0.55, h), 0.7));
  float s = max(dot(d, normalize(vec3(-0.62, 0.22, -0.55))), 0.0); c += uGlow * (pow(s, 6.0) * 0.35 + pow(s, 60.0) * 0.5);
  vec2 q = d.xz / (h + 0.18) * 1.1 + vec2(uT * 0.008, 0.0); float cl = smoothstep(0.52, 0.74, fbm(q * 1.4)) * smoothstep(0.02, 0.16, h);
  c = mix(c, mix(uLow, vec3(1.0), 0.75) * (1.0 - uNight * 0.8), cl * 0.75 * uClouds);
  gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
  m.renderOrder = -10; m.frustumCulled = false; m.name = 'sky';
  return m;
}
