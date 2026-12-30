/** The light of an hour: sky, sun, haze and sea. A scene goes softly from one hour to another. */
import * as THREE from 'three';

export interface Hour {
  top: string; low: string; glow: string; /** 0 = white clouds, 1 = black ones. */ night: number; /** 0 = the sea of a sunny day, 1 = black water. */ dark: number;
  sun: string; sunK: number; /** Where the sun or the moon stands. */ from: [number, number, number];
  sky: string; ground: string; hemiK: number; fog: [number, number]; /** Mist near the sea and on the meadows (0..1). */ mist: number; /** 0 = small waves, 1 = a storm. */ wild: number; /** 0 = no cloud at all; 1 = the usual sky. */ clouds?: number;
}
/** A high, cool sky (about 6500 kelvin) against the lamps inside (about 2200). */
export const DAY: Hour = { top: '#5F8FB0', low: '#CAD6DB', glow: '#4E4634', night: 0, dark: 0, sun: '#FFEFD6', sunK: 2.7, from: [0.62, 0.55, 0.5], sky: '#D2E2F0', ground: '#8E876C', hemiK: 2.05, fog: [130, 900], mist: 0.3, wild: 0 };
/** The first hours after the storm, the end of a long afternoon, and an evening that brings rain. */
export const MORNING: Hour = { ...DAY, top: '#6795B2', low: '#D6DCD8', glow: '#6E5838', sun: '#FFE4BC', sunK: 2.8, from: [0.85, 0.36, 0.2], fog: [90, 760], mist: 0.6 };
export const LATE: Hour = { ...DAY, top: '#4E7FA8', low: '#E2D2B4', glow: '#8A5A2C', sun: '#FFCB86', sunK: 3.2, from: [-0.72, 0.36, 0.42], sky: '#DDDCDC', hemiK: 1.8, fog: [110, 820], mist: 0.35 };
export const DUSK: Hour = { top: '#3C4F68', low: '#C99A78', glow: '#A8552C', night: 0.55, dark: 0.3, sun: '#FFA566', sunK: 1.9, from: [-0.8, 0.2, 0.3], sky: '#C2B8C4', ground: '#7C6F5E', hemiK: 1.55, fog: [60, 520], mist: 0.5, wild: 0.45 };
/** The last light of a day on which a storm comes in from the sea. */
export const STORM: Hour = { top: '#27333F', low: '#5C6C76', glow: '#1B1410', night: 0.95, dark: 0.6, sun: '#9FB8CC', sunK: 1.15, from: [-0.42, 0.4, 0.6], sky: '#AFC2D0', ground: '#7C7A6C', hemiK: 1.65, fog: [22, 300], mist: 0.4, wild: 1 };
/** A clear night without a moon, light enough to see the ground. */
export const NIGHT: Hour = { top: '#0A1526', low: '#22334A', glow: '#0E1626', night: 0.97, dark: 0.85, sun: '#8FA9D6', sunK: 0.75, from: [0.4, 0.62, 0.5], sky: '#7E97C4', ground: '#3E4654', hemiK: 0.85, fog: [140, 900], mist: 0.25, wild: 0.05, clouds: 0.07 };

export interface Air { top: THREE.Color; low: THREE.Color; glow: THREE.Color; night: number; dark: number; sun: THREE.Color; sunK: number; from: THREE.Vector3; sky: THREE.Color; ground: THREE.Color; hemiK: number; fog: [number, number]; mist: number; wild: number; clouds: number }
/** The light between two hours (k = 0..1); `flash` = lightning over everything (0..1). */
export function between(a: Hour, b: Hour, k: number, flash = 0): Air {
  const mix = (x: string, y: string) => new THREE.Color(x).lerp(new THREE.Color(y), k), num = (x: number, y: number) => x + (y - x) * k, bolt = new THREE.Color('#E3EEF8');
  return {
    top: mix(a.top, b.top).lerp(bolt, flash * 0.55), low: mix(a.low, b.low).lerp(bolt, flash * 0.75), glow: mix(a.glow, b.glow), night: num(a.night, b.night) * (1 - flash * 0.6), dark: num(a.dark, b.dark) * (1 - flash * 0.8),
    sun: mix(a.sun, b.sun).lerp(bolt, flash), sunK: num(a.sunK, b.sunK) + flash * 2.4, from: new THREE.Vector3(...a.from).lerp(new THREE.Vector3(...b.from), k).normalize(),
    sky: mix(a.sky, b.sky).lerp(bolt, flash), ground: mix(a.ground, b.ground), hemiK: num(a.hemiK, b.hemiK) + flash * 1.6, fog: [num(a.fog[0], b.fog[0]) + flash * 60, num(a.fog[1], b.fog[1]) + flash * 500], mist: num(a.mist, b.mist), wild: num(a.wild, b.wild), clouds: num(a.clouds ?? 1, b.clouds ?? 1),
  };
}
