/* Natural colours: one gentle grade for everything the 3D camera draws, so the ground, trees, clothes and animals stay in one family.
   It runs inside the normal colour step of the renderer, so it costs no extra draw calls and no extra pass on a phone. */
import * as THREE from 'three';

const GRADE = /* glsl */`
vec3 CustomToneMapping( vec3 color ) {
  vec3 c = ACESFilmicToneMapping( color );
  // pure greens lean towards olive, the way grass and leaves look in daylight
  float g = max( 0.0, c.g - max( c.r, c.b ) );
  c += g * vec3( 0.20, -0.12, 0.02 );
  // the stronger a colour is, the more it is calmed; skin, wood and stone hardly change
  float hi = max( c.r, max( c.g, c.b ) ), lo = min( c.r, min( c.g, c.b ) );
  float strong = ( hi - lo ) / max( hi, 1e-4 );
  float grey = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
  return mix( vec3( grey ), c, 1.0 - 0.17 * strong * strong );
}`;

/* Mist that lies low: thick over the beach and the meadows, gone on the hills. The fog of a scene has no room for one more number, so it travels
   behind the point of `near`: 130.25 = haze from 130 m on, and a quarter of a mist. A scene with a whole number has none. */
const MIST = {
  fog_pars_vertex: ['varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying float vFogY;'],
  fog_vertex: ['vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;\n\tvFogY = cameraPosition.y + dot( viewMatrix[ 1 ].xyz, mvPosition.xyz );'],
  fog_pars_fragment: ['varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying float vFogY;'],
  fog_fragment: ['float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );', 'float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );\n\t\tfogFactor = max( fogFactor, fract( fogNear ) * exp( - max( 0.0, vFogY - 1.0 ) / 5.0 ) * ( 1.0 - exp( - max( 0.0, vFogDepth - 9.0 ) / 60.0 ) ) );'],
} as const;

/** Gives a renderer the natural look. Call it before the first picture is drawn. */
export function naturalColours(r: THREE.WebGLRenderer) {
  const k = 'tonemapping_pars_fragment', plain = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
  if (THREE.ShaderChunk[k].includes(plain)) THREE.ShaderChunk[k] = THREE.ShaderChunk[k].replace(plain, GRADE);
  for (const [c, [from, to]] of Object.entries(MIST) as [keyof typeof MIST, readonly [string, string]][]) if (!THREE.ShaderChunk[c].includes('vFogY')) THREE.ShaderChunk[c] = THREE.ShaderChunk[c].replace(from, to);
  r.toneMapping = THREE.CustomToneMapping;
}
