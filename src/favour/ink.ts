/**
 * Draws a 3D scene like a page of a comic: ink lines around everything, flat colours in three steps, dots in the
 * shadows, and behind the people rays, dots or speed lines instead of a sky. The result goes into a normal 2D canvas,
 * so that a finished picture costs nothing any more.
 */
import * as THREE from 'three';

/** What fills the empty space behind the people. */
export type Back = 'rays' | 'dots' | 'speed' | 'glow';
export interface InkStyle { back: Back; a: string; b: string; /** Where the rays start (0..1, up). */ x: number; y: number }
const BACKS: Record<Back, number> = { rays: 0, dots: 1, speed: 2, glow: 3 };

export class Ink {
  private rn: THREE.WebGLRenderer; private rt: THREE.WebGLRenderTarget; private quad: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private page = new THREE.Scene();
  constructor() {
    this.rn = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'low-power' }); this.rn.outputColorSpace = THREE.SRGBColorSpace; this.rn.setPixelRatio(1);
    this.rt = new THREE.WebGLRenderTarget(16, 16, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(16, 16, THREE.UnsignedIntType) });
    const u = { uCol: { value: this.rt.texture }, uDep: { value: this.rt.depthTexture }, uSize: { value: new THREE.Vector2() }, uNear: { value: 0.1 }, uFar: { value: 60 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uAt: { value: new THREE.Vector2() }, uBack: { value: 0 }, uT: { value: 0 }, uPx: { value: 1 } };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vU; uniform sampler2D uCol, uDep; uniform vec2 uSize, uAt; uniform float uNear, uFar, uBack, uT, uPx; uniform vec3 uA, uB;
        float dep(vec2 p){ float z = texture2D(uDep, p).x; return z >= 0.99999 ? uFar : uNear * uFar / (uFar - z * (uFar - uNear)); }
        float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
        float hash(float n){ return fract(sin(n * 91.7) * 4375.5); }
        void main(){
          vec2 px = 1.0 / uSize, w = px * uPx, q = vU * uSize / uPx; float d = dep(vU);
          // ink: jumps in depth are outlines, jumps in colour are the thinner lines inside
          float e = 0.0, k = 0.0; vec3 c0 = texture2D(uCol, vU).rgb; vec2 dir[4]; dir[0] = vec2(1, 0); dir[1] = vec2(0, 1); dir[2] = vec2(0.7, 0.7); dir[3] = vec2(0.7, -0.7);
          for (int i = 0; i < 4; i++) { vec2 o = dir[i] * w * 1.5; float a = dep(vU + o), b = dep(vU - o); e = max(e, abs(a + b - 2.0 * d) / min(d, min(a, b))); vec3 ca = texture2D(uCol, vU + o * 0.66).rgb, cb = texture2D(uCol, vU - o * 0.66).rgb; k = max(k, length(ca - cb) / (0.16 + lum(ca) + lum(cb))); }
          float line = max(smoothstep(0.035, 0.075, e), smoothstep(0.62, 1.05, k) * 0.9);
          vec3 c;
          if (d > uFar * 0.98) {
            vec2 r = (vU - uAt) * vec2(uSize.x / uSize.y, 1.0); float a = atan(r.y, r.x), l = length(r);
            if (uBack < 0.5) { float s = step(0.5, fract(a * 4.4563 + 0.2 + uT * 0.02)); c = mix(uA, uB, s * smoothstep(0.1, 0.35, l)); c = mix(vec3(1.0, 0.97, 0.88), c, smoothstep(0.17, 0.18, l)); }
            else if (uBack < 1.5) { vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * q / 11.0; float s = 0.46 * smoothstep(0.1, 1.0, vU.y) + 0.02; c = mix(uA, uB, 1.0 - smoothstep(s - 0.07, s + 0.07, length(fract(g) - 0.5))); }
            else if (uBack < 2.5) { float n = floor(a * 26.0 + floor(uT * 9.0) * 3.0), s = step(0.42 + hash(n) * 0.55, l) * step(0.34, hash(n + 7.0)); c = mix(uA, uB, s); }
            else { c = mix(uB, uA, smoothstep(0.05, 0.95, l)); vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * q / 12.0; float s = 0.4 * smoothstep(0.35, 1.0, l); c = mix(c, uA * 0.72, 1.0 - smoothstep(s - 0.06, s + 0.06, length(fract(g) - 0.5))); }
          } else {
            float l = lum(c0), g = pow(clamp(l, 0.0, 1.0), 0.4545); float step3 = g < 0.30 ? 0.24 : g < 0.52 ? 0.44 : g < 0.74 ? 0.68 : 0.92; float want = mix(g, step3, 0.72);
            c = pow(clamp(c0 / max(l, 1e-4), 0.0, 6.0) * pow(want, 2.2), vec3(1.0)); c = mix(vec3(lum(c)), c, 1.06);
            vec2 h = mat2(0.7071, -0.7071, 0.7071, 0.7071) * q / 6.5; float s = 0.52 * (1.0 - smoothstep(0.26, 0.56, g)); c *= 1.0 - 0.34 * (1.0 - smoothstep(s - 0.09, s + 0.09, length(fract(h) - 0.5)));
          }
          c = mix(c, vec3(0.0045, 0.0095, 0.013), line); gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }` }));
    this.quad.frustumCulled = false; this.page.add(this.quad);
  }
  /** Draw one picture into a canvas (it gets the size it is shown at). `userData.side` = degrees that must fit from left to right, `shift` = how far a wide picture moves to the right. */
  draw(to: HTMLCanvasElement, scene: THREE.Scene, cam: THREE.PerspectiveCamera, s: InkStyle, t: number) {
    const k = Math.min(2, (devicePixelRatio || 1) * 1.5), w = Math.round(to.clientWidth * k), h = Math.round(to.clientHeight * k); if (!w || !h) return;
    if (to.width !== w || to.height !== h) { to.width = w; to.height = h; }
    const now = this.rn.getSize(new THREE.Vector2()); if (now.x !== w || now.y !== h) { this.rn.setSize(w, h, false); this.rt.setSize(w, h); }
    cam.aspect = w / h; const side = (cam.userData.side as number | undefined) ?? 0; cam.userData.fov ??= cam.fov; cam.fov = Math.max(cam.userData.fov, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(side) / 2) / cam.aspect))); cam.filmOffset = cam.aspect > 1.5 ? -((cam.userData.shift as number | undefined) ?? 0) * cam.getFilmWidth() : 0; cam.updateProjectionMatrix(); const u = this.quad.material.uniforms; u.uSize.value.set(w, h); u.uNear.value = cam.near; u.uFar.value = cam.far; u.uA.value.set(s.a); u.uB.value.set(s.b); u.uAt.value.set(s.x, s.y); u.uBack.value = BACKS[s.back]; u.uT.value = t; u.uPx.value = k;
    this.rn.setRenderTarget(this.rt); this.rn.render(scene, cam); this.rn.setRenderTarget(null); this.rn.render(this.page, this.flat);
    to.getContext('2d')!.drawImage(this.rn.domElement, 0, 0);
  }
  dispose() { this.rt.dispose(); this.quad.material.dispose(); this.quad.geometry.dispose(); this.rn.dispose(); this.rn.forceContextLoss(); }
}
