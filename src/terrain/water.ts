/** The water of the island: the sea around it, and the stream that runs down to it. */
import * as THREE from 'three';
import type { Ground } from './ground';
import { NOISE } from './surface';

/** The sea: light and green where it is shallow, dark where it is deep, foam that comes and goes along the shore. */
/** What the light of the hour does to the water. */
export interface WaterLight { uLow: { value: THREE.Color }; uSun: { value: THREE.Vector3 }; /** 0 = day, 1 = black. */ uDark: { value: number }; /** 0 = small waves, 1 = a storm. */ uWild: { value: number } }
export function seaAround(g: Ground, light: WaterLight, time: { value: number }): THREE.Mesh {
  const n = g.w * g.d, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = Math.round(Math.min(255, Math.max(0, (g.h[i] + 5.5) / 7 * 255)));
  const t = new THREE.DataTexture(a, g.w, g.d, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  const geo = new THREE.RingGeometry(0.1, 900, 48, 24); geo.rotateX(-Math.PI / 2); geo.userData.own = true;
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, uniforms: { uT: time, uH: { value: t }, uBox: { value: new THREE.Vector4(g.x0, g.z0, g.w, g.d) }, ...light },
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; uniform sampler2D uH; uniform vec4 uBox; uniform vec3 uLow, uSun; uniform float uDark, uWild; varying vec3 vP; ${NOISE}
void main(){ vec2 p = vP.xz, u = (p - uBox.xy) / uBox.zw; float inb = step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0); float deep = mix(5.5, 5.5 - texture2D(uH, clamp(u, 0.0, 1.0)).r * 7.0, inb), far = distance(vP, cameraPosition);
  float k = 1.0 - smoothstep(40.0, 300.0, far); vec2 q = p * 0.35; float w1 = n21(q + uT * vec2(0.22, 0.16)), w2 = n21(q * 2.7 - uT * vec2(0.3, -0.24)), w3 = n21(q * 7.0 + uT * vec2(-0.5, 0.6));
  vec3 c = mix(vec3(0.33, 0.58, 0.55), vec3(0.17, 0.42, 0.47), smoothstep(0.2, 2.2, deep)); c = mix(c, vec3(0.085, 0.27, 0.36), smoothstep(1.8, 5.2, deep)); c += (n21(p * 0.02 + uT * 0.02) - 0.5) * 0.045;
  c += ((w1 - 0.5) * 0.10 + (w2 - 0.5) * 0.07 + (w3 - 0.5) * 0.05) * k;
  // a storm: long swells that roll in from the south, with torn white tops
  float roll = sin(p.y * 0.42 + p.x * 0.09 + uT * 1.5 + w1 * 3.2), top = smoothstep(0.35, 1.0, roll); c *= mix(1.0, 0.80 + 0.34 * (roll * 0.5 + 0.5), uWild * k); float torn = uWild * top * smoothstep(0.50, 0.68, n21(p * vec2(0.55, 1.5) + uT * vec2(0.2, 0.9)) * 0.62 + w3 * 0.38) * (1.0 - smoothstep(60.0, 220.0, far));
  vec3 v = normalize(cameraPosition - vP), nn = normalize(vec3((w2 - 0.5) * 0.5 + (w3 - 0.5) * 0.4, 1.0, (w1 - 0.5) * 0.5 - (w3 - 0.5) * 0.3)); float fr = pow(1.0 - max(dot(v, nn), 0.0), 4.0), gl = pow(max(dot(reflect(-uSun, nn), v), 0.0), 90.0);
  c = mix(c, uLow * 0.92, fr * 0.6); c += vec3(1.0, 0.92, 0.75) * gl * 0.5 * (1.0 - uDark);
  float wave = 0.16 + 0.12 * sin(uT * 0.7 + n21(p * 0.08) * 6.0), line = deep - wave - (n21(p * 0.9 + uT * 0.1) - 0.5) * 0.22; float foam = smoothstep(0.16, 0.0, abs(line)) * 0.8 + smoothstep(0.10, 0.0, abs(deep - 0.75 - 0.2 * sin(uT * 0.5 + p.x * 0.05) - (n21(p * 0.6) - 0.5) * 0.5)) * 0.3; foam *= smoothstep(0.35, 0.6, n21(p * 1.3 + uT * 0.15) + 0.2) * inb;
  foam = max(foam * (1.0 + uWild * 0.6), torn * 0.75);
  c = mix(c, vec3(0.93, 0.95, 0.91), clamp(foam, 0.0, 1.0)); c = mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))) * vec3(0.72, 1.0, 1.06), uWild * 0.5); c *= mix(vec3(1.0), vec3(0.10, 0.13, 0.17), min(1.0, uDark * 1.25)); c = mix(c, uLow, smoothstep(230.0, 760.0, far));
  gl_FragColor = vec4(c, max(smoothstep(-0.02, 0.9, deep) * 0.9 + 0.06, clamp(foam, 0.0, 1.0)));
  #include <colorspace_fragment>
}` })); m.renderOrder = 2; return m;
}

/** The stream: a ribbon that follows its bed down to the sea. */
export function stream(way: [number, number, number][], dark: { value: number }, time: { value: number }): THREE.Mesh {
  const P: number[] = [], U: number[] = [], I: number[] = [];
  way.forEach(([x, z, y], i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    for (const k of [-2.6, 2.6]) { P.push(x + nx * k, y, z + nz * k); U.push(k / 2.6, i * 1.5); } if (i) { const q = i * 2; I.push(q - 2, q, q - 1, q - 1, q, q + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.userData.own = true;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uT: time, uDark: dark },
    vertexShader: 'varying vec2 vU; varying float vF; void main(){ vU = uv; vec4 q = modelViewMatrix * vec4(position, 1.0); vF = -q.z; gl_Position = projectionMatrix * q; }',
    fragmentShader: `uniform float uT, uDark; varying vec2 vU; varying float vF; ${NOISE}
void main(){ float a = n21(vec2(vU.x * 2.4, vU.y * 0.8 - uT * 1.3)), b = n21(vec2(vU.x * 6.0, vU.y * 1.7 - uT * 2.3)); vec3 c = mix(vec3(0.24, 0.46, 0.46), vec3(0.42, 0.62, 0.60), a); c = mix(c, vec3(0.9, 0.95, 0.93), smoothstep(0.66, 0.85, a * 0.5 + b * 0.55) * (1.0 - smoothstep(40.0, 160.0, vF) * 0.7)); gl_FragColor = vec4(c * mix(vec3(1.0), vec3(0.18, 0.24, 0.31), uDark), 0.82);
  #include <colorspace_fragment>
}` })); m.renderOrder = 1; return m;
}
