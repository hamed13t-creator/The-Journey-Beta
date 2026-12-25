/** The light of an hour: sky, sun, haze and sea. A scene goes softly from one hour to another. */
import * as THREE from 'three';

export interface Hour {
  top: string; low: string; glow: string; /** 0 = white clouds, 1 = black ones. */ night: number; /** 0 = the sea of a sunny day, 1 = black water. */ dark: number;
  sun: string; sunK: number; /** Where the sun or the moon stands. */ from: [number, number, number];
  sky: string; ground: string; hemiK: number; fog: [number, number]; /** 0 = small waves, 1 = a storm. */ wild: number;
}
export const DAY: Hour = { top: '#4F8DB8', low: '#CBDDE1', glow: '#5C4A2C', night: 0, dark: 0, sun: '#FFE3B4', sunK: 3.3, from: [0.62, 0.55, 0.5], sky: '#D8E8F4', ground: '#8E8460', hemiK: 1.55, fog: [130, 900], wild: 0 };
/** The last light of a day on which a storm comes in from the sea. */
export const STORM: Hour = { top: '#27333F', low: '#5C6C76', glow: '#1B1410', night: 0.95, dark: 0.6, sun: '#9FB8CC', sunK: 1.15, from: [-0.42, 0.4, 0.6], sky: '#AFC2D0', ground: '#7C7A6C', hemiK: 1.65, fog: [22, 300], wild: 1 };

export interface Air { top: THREE.Color; low: THREE.Color; glow: THREE.Color; night: number; dark: number; sun: THREE.Color; sunK: number; from: THREE.Vector3; sky: THREE.Color; ground: THREE.Color; hemiK: number; fog: [number, number]; wild: number }
/** The light between two hours (k = 0..1); `flash` = lightning over everything (0..1). */
export function between(a: Hour, b: Hour, k: number, flash = 0): Air {
  const mix = (x: string, y: string) => new THREE.Color(x).lerp(new THREE.Color(y), k), num = (x: number, y: number) => x + (y - x) * k, bolt = new THREE.Color('#E3EEF8');
  return {
    top: mix(a.top, b.top).lerp(bolt, flash * 0.55), low: mix(a.low, b.low).lerp(bolt, flash * 0.75), glow: mix(a.glow, b.glow), night: num(a.night, b.night) * (1 - flash * 0.6), dark: num(a.dark, b.dark) * (1 - flash * 0.8),
    sun: mix(a.sun, b.sun).lerp(bolt, flash), sunK: num(a.sunK, b.sunK) + flash * 2.4, from: new THREE.Vector3(...a.from).lerp(new THREE.Vector3(...b.from), k).normalize(),
    sky: mix(a.sky, b.sky).lerp(bolt, flash), ground: mix(a.ground, b.ground), hemiK: num(a.hemiK, b.hemiK) + flash * 1.6, fog: [num(a.fog[0], b.fog[0]) + flash * 60, num(a.fog[1], b.fog[1]) + flash * 500], wild: num(a.wild, b.wild),
  };
}
