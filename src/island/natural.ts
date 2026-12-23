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

/** Gives a renderer the natural look. Call it before the first picture is drawn. */
export function naturalColours(r: THREE.WebGLRenderer) {
  const k = 'tonemapping_pars_fragment', plain = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
  if (THREE.ShaderChunk[k].includes(plain)) THREE.ShaderChunk[k] = THREE.ShaderChunk[k].replace(plain, GRADE);
  r.toneMapping = THREE.CustomToneMapping;
}
