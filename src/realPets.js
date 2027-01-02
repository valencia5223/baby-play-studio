// 🐶🐱 진짜 같은 반려동물 (유나의 방): 실제처럼 만든 모형(CC BY, IMAGE_CREDITS.md)에 뼈대와 털을 입힌다
//  - makeRealPet(id) 는 바로 빈 묶음을 돌려주고 모형은 받는 대로 들어온다(ready). 앞이 +z, 발바닥이 y 0, 단위 m
//  - 모형은 키를 1로 맞춰 둔 한 덩어리(skin 털 있는 몸 · bare 눈). 뼈 자리와 털 길이는 SPEC 에 같은 단위로 적는다
//  - 털은 겉을 조금씩 키운 여러 겹에 점무늬로 구멍을 낸 것(petModel.js 의 furTex). 몸과 털이 한 덩어리라 그리기 한 번
//  - pose(t, dt, s): 걷기·앉기·엎드리기·두리번거리기를 뼈로 만든다 (RoomGame 의 petPose 가 부른다)
import * as THREE from 'three';
import { loadGLB } from './glbImages.js';
import { furTex } from './petModel.js';

// 한 집에 여럿이 살 때(HERD 마리 넘게): 가까이 보는 친구만 털을 다 그리고, 나머지는 한 겹씩 걸러 그린다
export const herd = { n: 0, pick: null }; const HERD = 6;
const ss = THREE.MathUtils.smoothstep, SH = 9, C = (h) => new THREE.Color(h), mix = (a, b, k) => a.clone().lerp(b, Math.min(1, Math.max(0, k)));
// leg: [어깨·엉덩이 z, y, 무릎 z, y, 발 z, 굵기] · bald: 털이 없는 곳 [|x|, y, z, 반지름] · fur: 털 길이(키에 대한 비율) · tile: 털의 촘촘함
const gold = C('#bb7c42'), deep = C('#8f5a30'), white = C('#fffaf0'), pink = C('#eeb0a6');
const SPEC = {
  dog: { h: 0.4, front: [0.39, 0.48, 0.37, 0.22, 0.4, 0.15], back: [-0.44, 0.56, -0.4, 0.3, -0.47, 0.17], neck: [0.5, 0.68, 0.55, 0.4], tail: [-0.5, 0.77], tile: 22, lie: 0.33,
    fur: (x, y, z) => 0.024 * (1 - ss(z, 0.68, 0.82) * 0.75) * (0.35 + 0.65 * ss(y, 0.06, 0.2)) + 0.014 * ss(-z, 0.5, 0.7), bald: [[0, 0.7, 0.93, 0.075]] },
  cat: { h: 0.35, front: [0.17, 0.36, 0.17, 0.17, 0.19, 0.12], back: [-0.38, 0.44, -0.37, 0.22, -0.42, 0.14], neck: [0.27, 0.66, 0.4, 0.6], tail: [-0.45, 0.68], tile: 20, lie: 0.24,
    fur: (x, y, z) => 0.038 * (1 - ss(z, 0.4, 0.5) * 0.75) * (0.3 + 0.7 * ss(y, 0.05, 0.16)) * (1 - ss(y, 0.84, 0.9) * ss(z, 0, 0.1) * 0.6), bald: [[0, 0.655, 0.56, 0.05]], whisk: [0.07, 0.635, 0.53, 0.2] },
  rabbit: { h: 0.28, front: [0.17, 0.3, 0.24, 0.16, 0.3, 0.12], back: [-0.27, 0.34, -0.2, 0.14, -0.3, 0.2], neck: [0.25, 0.58, 0.4, 0.5], tail: [-0.49, 0.37], tile: 9, lie: 0.07, hop: true, rest: 0.36,
    fur: (x, y, z) => 0.034 * (1 - ss(z, 0.47, 0.54) * 0.7) * (0.35 + 0.65 * ss(y, 0.04, 0.12)) * (1 - ss(y, 0.76, 0.84) * 0.8) + 0.03 * ss(-z, 0.48, 0.54), bald: [[0.1, 0.72, 0.46, 0.055], [0, 0.66, 0.56, 0.035]], whisk: [0.05, 0.63, 0.53, 0.2] },
  chick: { h: 0.19, two: [-0.09, 0.27], neck: [0.25, 0.72, 0.3, 0.7], tail: [-0.36, 0.6], tile: 8, lie: 0.2,
    fur: (x, y, z) => 0.05 * ss(y, 0.24, 0.34) * (1 - ss(z, 0.3, 0.42) * 0.6), bald: [[0.11, 0.9, 0.36, 0.05], [0, 0.84, 0.46, 0.09]] },
  // 기니피그 모형을 햄스터 몸매로 줄이고(shape) 금빛·흰 털을 입힌다
  hamster: { h: 0.115, front: [0.2, 0.3, 0.26, 0.16, 0.32, 0.12], back: [-0.24, 0.2, -0.24, 0.1, -0.24, 0.12], neck: [0.16, 0.62, 0.8, 0.3], tail: [-0.62, 0.3], tile: 16, lie: 0.07,
    shape: (p) => { if (p.z < 0.1) p.z = 0.1 + (p.z - 0.1) * 0.78; const e = ss(p.y, 0.88, 0.96) * ss(Math.abs(p.x), 0.12, 0.2); p.x *= 1 + e * 0.12; p.y += e * 0.05; },
    fur: (x, y, z) => 0.075 * ss(y, 0.08, 0.2) * (1 - ss(z, 0.52, 0.7) * 0.82) * (1 - ss(y, 0.9, 0.97) * ss(Math.abs(x), 0.12, 0.2)), bald: [[0, 0.73, 0.79, 0.045]], whisk: [0.1, 0.62, 0.7, 0.26],
    col: (x, y, z) => { const ear = ss(y, 0.9, 0.96) * ss(Math.abs(x), 0.12, 0.2), low = 1 - ss(y - 0.12 * ss(z, 0.1, 0.6), 0.3, 0.44); return mix(mix(mix(gold, deep, ss(y, 0.75, 0.95) * 0.6), white, Math.max(low, ss(z, 0.64, 0.72) * (1 - ss(Math.hypot(x * 1.15, y - 0.52), 0.15, 0.24)) * 0.95)), pink, Math.max(ear * 0.75, 1 - ss(y, 0.05, 0.12), 1 - ss(Math.hypot(x, (y - 0.735) * 1.2, z - 0.78), 0.035, 0.07))); } }
};
// ── 강아지·고양이 종류: as = 움직임, src = 같은 모형에 색만 다르게(col), lum = 모형 그림의 명암을 얼마나 남길지 ──
const H = Math.hypot, blob = (x, y, z, l) => l.reduce((m, [a, b, c, r]) => Math.max(m, 1 - ss(H(x - a, y - b, z - c), r * 0.82, r * 1.12)), 0);
const cream = C('#efe2cb'), seal = C('#3b2a22'), black = C('#2a272c'), snow = C('#f6f3ee'), ginger = C('#c9762f'), steel = C('#3c4047'), noseD = C('#1a1517'), earPink = C('#c99a8c'), foxy = C('#c98442');
Object.assign(SPEC, {
  bulldog: { as: 'dog', h: 0.35, front: [0.16, 0.45, 0.17, 0.22, 0.22, 0.16], back: [-0.43, 0.5, -0.46, 0.28, -0.42, 0.17], neck: [0.26, 0.68, 0.5, 0.5], tail: [-0.56, 0.72], tile: 26, lie: 0.3, stub: true,
    fur: (x, y, z) => 0.011 * (1 - ss(z, 0.5, 0.62) * 0.8) * (0.4 + 0.6 * ss(y, 0.05, 0.16)), bald: [[0, 0.76, 0.67, 0.06]] },
  dachs: { as: 'dog', h: 0.27, front: [0.3, 0.36, 0.27, 0.2, 0.36, 0.15], back: [-0.64, 0.42, -0.68, 0.22, -0.6, 0.15], neck: [0.5, 0.74, 0.6, 0.5], tail: [-0.74, 0.66], tile: 26, lie: 0.19,
    fur: (x, y, z) => 0.016 * (1 - ss(z, 0.75, 0.9) * 0.8) * (0.4 + 0.6 * ss(y, 0.05, 0.16)), bald: [[0, 0.78, 1.04, 0.06]], eye: [0.075, 0.892, 0.77, 0.03] },
  husky: { as: 'dog', h: 0.43, front: [0.2, 0.44, 0.19, 0.22, 0.26, 0.12], back: [-0.23, 0.46, -0.32, 0.22, -0.26, 0.15], neck: [0.25, 0.62, 0.35, 0.5], tail: [-0.3, 0.52], tile: 24, lie: 0.3,
    fur: (x, y, z) => 0.046 * (1 - ss(z, 0.38, 0.5) * 0.72) * (0.35 + 0.65 * ss(y, 0.06, 0.2)) * (1 - ss(y, 0.84, 0.9) * 0.7) + 0.022 * ss(-z, 0.32, 0.45), bald: [[0, 0.7, 0.58, 0.04]],
    // 얼굴: 이마·귀·콧등 위쪽은 짙은 회색, 눈 둘레·볼·주둥이는 흰색
    col: (x, y, z) => {
      const ax = Math.abs(x); let d;
      if (z < -0.3) d = ss(y - (-0.3 - z) * 0.2, 0.47, 0.53) * (1 - ss(-z, 0.5, 0.58));
      else if (y > 0.6 && z > 0.2) d = Math.max(ss(y - ax * 0.35 - Math.max(0, 0.34 - z) * 0.4, 0.755, 0.835), ss(0.3 - z + (y - 0.76) * 0.9, 0, 0.08));
      else d = ss(y, 0.47, 0.54) * (1 - ss(z, 0.12, 0.2) * (1 - ss(y, 0.62, 0.72)));
      const sh = 0.5 + 0.5 * Math.sin(x * 31 + y * 17) * Math.sin(z * 23 + y * 29); return mix(mix(mix(snow, C('#d3cec6'), sh * 0.6 + ss(-z, 0.1, 0.4) * 0.3), mix(steel, C('#565b63'), sh), d), noseD, 1 - ss(H(x, y - 0.7, z - 0.58), 0.036, 0.055));
    } },
  shiba: { as: 'dog', h: 0.38, front: [0.16, 0.46, 0.15, 0.25, 0.17, 0.12], back: [-0.29, 0.46, -0.36, 0.22, -0.33, 0.14], neck: [0.2, 0.64, 0.3, 0.5], tail: [-0.36, 0.63], tile: 15, lie: 0.3, curl: true, eye: [0.054, 0.815, 0.33, 0.028],
    fur: (x, y, z) => 0.032 * (1 - ss(z, 0.3, 0.42) * 0.72) * (0.35 + 0.65 * ss(y, 0.05, 0.18)) * (1 - ss(y, 0.86, 0.92) * 0.7) + 0.02 * ss(-z, 0.34, 0.42), bald: [[0, 0.765, 0.455, 0.035]] },
  corgi: { as: 'dog', src: 'shiba', h: 0.33, front: [0.19, 0.28, 0.18, 0.15, 0.2, 0.12], back: [-0.35, 0.28, -0.42, 0.13, -0.39, 0.14], neck: [0.25, 0.5, 0.35, 0.5], tail: [-0.45, 0.47], tile: 15, lie: 0.15, stub: true, eye: [0.062, 0.635, 0.355, 0.028], lum: 0.45,
    // 시바 모형의 다리를 반으로 줄이고, 허리는 길게, 꼬리는 짧게, 귀는 크게
    shape: (p) => { const t = ss(Math.max(-0.36 - p.z, p.y - 0.64 - Math.max(0, p.z + 0.15) * 3), 0.0, 0.05) * (p.z < -0.12 && p.y > 0.5 ? 1 : 0); if (t) { p.x *= 1 - t * 0.6; p.y += (0.62 - p.y) * t * 0.85; p.z += (-0.37 - p.z) * t * 0.85; } const e = ss(p.y, 0.88, 0.99); p.y = p.y < 0.4 ? p.y * 0.55 : p.y - 0.18; p.y += e * 0.05; p.x *= 1.14 + e * 0.14; p.z *= p.z < 0.1 ? 1.24 : 1.08; },
    fur: (x, y, z) => 0.03 * (1 - ss(z, 0.34, 0.46) * 0.72) * (0.35 + 0.65 * ss(y, 0.04, 0.12)) * (1 - ss(y, 0.72, 0.8) * 0.7) + 0.02 * ss(-z, 0.34, 0.46), bald: [[0, 0.6, 0.49, 0.036]],
    col: (x, y, z) => { const ax = Math.abs(x), w = Math.max(1 - ss(y, 0.14, 0.2), ss(z, 0.12, 0.24) * (1 - ss(y + ax * 0.5, 0.48, 0.56)), (1 - ss(ax - (y < 0.66 ? (0.66 - y) * 0.45 : 0), 0.012, 0.03)) * ss(z, 0.28, 0.33) * (y > 0.5 ? 1 : 0), (1 - ss(ax, 0.14, 0.2)) * (1 - ss(y, 0.2, 0.25))); return mix(mix(foxy, snow, w), noseD, 1 - ss(H(x, y - 0.6, z - 0.49), 0.03, 0.045)); } },
  cheese: { as: 'cat', h: 0.37, tint: [1.5, 1.42, 1.15], front: [0.33, 0.35, 0.33, 0.2, 0.36, 0.1], back: [-0.3, 0.38, -0.36, 0.17, -0.23, 0.13], neck: [0.5, 0.54, 0.6, 0.3], tail: [-0.37, 0.64], tile: 24, lie: 0.2, eye: [0.0465, 0.609, 0.643, 0.026],
    fur: (x, y, z) => 0.018 * (1 - ss(z, 0.52, 0.64) * 0.75) * (0.35 + 0.65 * ss(y, 0.04, 0.14)), bald: [[0, 0.575, 0.7, 0.025]], whisk: [0.035, 0.56, 0.68, 0.11, '#ffffff', 0.001] },
  meerkat: { h: 0.4, up: true, neck: [0.06, 0.8], tail: [0.0, 0.3], tile: 20, lie: 0, fur: (x, y, z) => 0.014 * (1 - ss(z, 0.14, 0.2) * ss(y, 0.8, 0.85) * 0.8) * (0.4 + 0.6 * ss(y, 0.03, 0.1)), bald: [[0, 0.91, 0.255, 0.03]] }
});
// 눈 [크기 배수, 홍채 색, 바깥으로 돌아간 각도, 묻는 정도, 눈꺼풀 색, 눈꺼풀이 내려온 정도, 눈을 납작하게(아몬드 모양)]. 눈 자리는 모형의 눈구멍에서 잰 값(SPEC 의 eye). 여기 없는 친구는 모형의 눈을 그대로 쓴다
const EYES = {
  cat: [1.55, '#b9812f', 0.3, 0.95, '#6f655b', 1.02], calico: [1.55, '#8f9f4c', 0.3, 0.95, '#d9d3ca', 1.0], tuxedo: [1.55, '#c79c34', 0.3, 0.95, '#1c1a1d', 1.0], siam: [1.55, '#4a90d6', 0.3, 0.95, '#3f2f27', 1.0], cheese: [1, '#b08f38', 0.2, 0, '#6e4526', 0],
  corgi: [1, '#56301a', 0.25, 0, '#5a3a22', 0, 0.86], shiba: [1, '#56301a', 0.25, 0, '#4f2e1b', 0, 0.86], husky: [1.6, '#78b4e2', 0.5, 0.8, '#8b9097', 1.05], dachs: [1, '#633718', 0.3, 0, '#2b211c', 0, 0.86], bulldog: [1.25, '#5d351b', 0.42, 0.85, '#c9b8a8', 0.95]
};
const irisTex = (color) => {
  const c = document.createElement('canvas'), n = 160; c.width = c.height = n; const x = c.getContext('2d'), h = n / 2, base = new THREE.Color(color), at = (k) => '#' + base.clone().multiplyScalar(k).getHexString(), dark = base.r + base.g + base.b < 0.25;
  x.fillStyle = '#120c0a'; x.fillRect(0, 0, n, n); const g = x.createRadialGradient(h, h * 1.12, h * 0.1, h, h, h * 0.8); g.addColorStop(0, at(1.6)); g.addColorStop(0.55, at(1.15)); g.addColorStop(0.86, at(0.6)); g.addColorStop(1, '#120c0a'); x.fillStyle = g; x.beginPath(); x.arc(h, h, h * 0.8, 0, 7); x.fill();
  for (let i = 0; i < 90; i++) { const a = i * 2.399, q = 0.4 + (i * 0.618 % 1) * 0.3; x.strokeStyle = i % 2 ? 'rgba(255,240,200,0.16)' : 'rgba(20,10,5,0.2)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(h + Math.cos(a) * h * 0.36, h + Math.sin(a) * h * 0.36); x.lineTo(h + Math.cos(a) * h * q, h + Math.sin(a) * h * q); x.stroke(); }   // 홍채 결
  x.fillStyle = '#080506'; x.beginPath(); x.arc(h, h, h * (dark ? 0.5 : 0.49), 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.95)'; x.beginPath(); x.ellipse(h * 0.77, h * 0.74, h * 0.14, h * 0.11, -0.5, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.45)'; x.beginPath(); x.arc(h * 1.26, h * 1.34, h * 0.065, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const kitty = (o) => ({ ...SPEC.cat, as: 'cat', src: 'cat', ...o });
Object.assign(SPEC, {
  siam: kitty({ lum: 0.3, col: (x, y, z) => { const m = Math.max(1 - ss(H(x * 0.95, y - 0.665, z - 0.52), 0.1, 0.24), ss(y, 0.83, 0.9) * ss(Math.abs(x), 0.06, 0.12) * ss(z, 0.1, 0.16), 1 - ss(y, 0.08, 0.26), ss(-z, 0.42, 0.48) * ss(y, 0.6, 0.7)); return mix(mix(cream, seal, m * 0.94), noseD, 1 - ss(H(x, y - 0.655, z - 0.555), 0.014, 0.03)); } }),
  tuxedo: kitty({ lum: 0.35, col: (x, y, z) => { const ax = Math.abs(x), w = Math.max(ss(z, 0.14, 0.24) * (1 - ss(y + ax * 1.1, 0.56, 0.64)), blob(ax, y, z, [[0.04, 0.635, 0.5, 0.075]]), (1 - ss(ax * 1.6 + (y - 0.66) * 0.35, 0.02, 0.05)) * ss(z, 0.42, 0.46) * (1 - ss(y, 0.78, 0.84)), 1 - ss(y, 0.07, 0.11), (1 - ss(y, 0.27, 0.32)) * (1 - ss(ax, 0.08, 0.14)) * (z > -0.3 ? 1 : 0)); return mix(mix(black, snow, w), pink, 1 - ss(H(x, y - 0.655, z - 0.555), 0.014, 0.03)); } }),
  calico: kitty({ lum: 0.35, col: (x, y, z) => { const o = blob(x, y, z, [[0.13, 0.86, 0.3, 0.17], [-0.2, 0.55, -0.05, 0.16], [0.2, 0.45, -0.35, 0.16], [0, 0.95, -0.5, 0.2]]), k = blob(x, y, z, [[-0.16, 0.84, 0.28, 0.16], [0.16, 0.6, 0.05, 0.16], [-0.16, 0.5, -0.42, 0.17], [0, 0.75, -0.5, 0.1]]); return mix(mix(mix(snow, ginger, o), C('#2a2422'), k), pink, 1 - ss(H(x, y - 0.655, z - 0.555), 0.014, 0.03)); } })
});
export const REAL_PETS = Object.keys(SPEC);
const store = new Map(), get = (id) => { if (!store.has(id)) store.set(id, loadGLB(`/room/models/pet/${id}.glb`).catch(e => { store.delete(id); throw e; })); return store.get(id); };

const furMat = (map, lum) => {   // lum: 그림에서는 명암만 쓰고 색은 col 로
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: !map || lum != null, roughness: 0.95, metalness: 0, envMapIntensity: 0.9 });
  m.onBeforeCompile = (s) => {
    s.uniforms.dots = { value: furTex() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 sh; attribute vec2 fuv; varying vec2 vSh, vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSh = sh; vF = fuv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D dots; varying vec2 vSh, vF;').replace('#include <color_fragment>', `#include <color_fragment>${map && lum != null ? `
      diffuseColor.rgb = vColor.rgb * mix(1., clamp(dot(sampledDiffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 4.5, 0.35, 1.7), ${lum.toFixed(2)});` : ''}
      vec4 hq = texture2D(dots, vF); if (vSh.x > 0.01 && (hq.r < vSh.x || vSh.y < 0.06)) discard;
      diffuseColor.rgb *= mix(1., mix(0.6, 1.16, pow(vSh.x, 0.7)) * mix(0.84, 1.14, hq.g), smoothstep(0.05, 0.5, vSh.y));
      diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), diffuseColor.rgb, 0.8) * vec3(1.02, 1.05, 1.12);   // 방의 노란 햇빛에 털이 너무 주황색이 되지 않게`);
  };
  m.customProgramCacheKey = () => 'petreal' + !!map + (lum ?? ''); return m;
};

export function makeRealPet(id) {
  const Q = SPEC[id], T = Q.as || id, h = Q.h, root = new THREE.Group(), body = new THREE.Group(), list = [], bone = (par, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); par.add(b); list.push(b); return b; };
  root.add(body); const trunk = bone(body, 0, 0, 0), [nz, ny, , nr] = Q.neck, spine = Q.up ? bone(trunk, 0, 0.3, 0.05) : null, head = spine ? bone(spine, 0, ny - 0.3, nz - 0.05) : bone(trunk, 0, ny, nz), [tz, ty] = Q.tail, tail = bone(trunk, 0, ty, tz), tip = bone(tail, 0, 0, 0);
  const legs = [], knees = [], arms = spine ? [1, -1].map(s => bone(spine, s * 0.075, 0.37, 0.05)) : []; if (spine) [1, -1].forEach(s => { const b = bone(trunk, s * 0.06, 0.28, 0.06); legs.push(b); knees.push(bone(b, 0, -0.15, -0.02)); }); else (Q.two ? [[1, Q.two[0], Q.two[1]], [-1, Q.two[0], Q.two[1]]] : [[1, ...Q.front], [-1, ...Q.front], [1, ...Q.back], [-1, ...Q.back]]).forEach(([s, z, y, kz, ky]) => { const b = bone(trunk, s * (Q.two ? 0.1 : 0.11), y, z); legs.push(b); knees.push(ky != null ? bone(b, 0, ky - y, kz - z) : null); });
  trunk.scale.setScalar(h); let dead = false; const own = [];
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.12; root.add(hit);   // 작아도 손가락으로 누르기 쉽게
  const R = { root, body, head, tail, legs, knees, kind: id, front: [0, (Q.front ? Q.front[4] : 0) * h], lie: Q.lie * h, real: true, dispose: () => { dead = true; own.forEach(o => o.dispose()); } };
  if (id === 'hamster') { R.flat = true; R.wag = 0.05; } if (Q.up) R.front = [0, 0];

  // 뼈마다 얼마나 따라 움직일지: 목 앞은 머리, 꼬리 뒤는 꼬리, 다리 둘레는 다리. 나머지는 몸통
  const top4 = (w) => { const a = [...w].sort((p, q) => q[1] - p[1]).slice(0, 4), sum = a.reduce((p, q) => p + q[1], 0); while (a.length < 4) a.push([0, 0]); return a.map(([i, v]) => [i, v / sum]); };
  const weigh = (x, y, z, arm) => {
    const w = new Map(), put = (b, v) => { if (v > 0.002) w.set(list.indexOf(b), v); };
    if (Q.up) {   // 미어캣: 엉덩이 위는 허리(spine), 손끝에서 가까운 곳(arm)은 팔
      const s = x > 0 ? 0 : 1, hd = ss(y, 0.75, 0.85), a = (1 - ss(arm, 0.17, 0.25)) * (1 - hd), sp = ss(y, 0.22, 0.42), cut = -0.03 + y * 0.3, tl = y < 0.34 ? (1 - ss(z, cut - 0.012, cut + 0.012)) * (1 - ss(y, 0.24, 0.33)) : 0; let left = 1; put(head, hd); left -= hd; put(arms[s], a); left -= a; put(spine, left * sp); left *= 1 - sp;
      const t2 = ss(0.16 - y, 0, 0.1); put(tail, left * tl * (1 - t2)); put(tip, left * tl * t2); left *= 1 - tl; const lg = (1 - ss(y, 0.2, 0.33)) * ss(Math.abs(x), 0.004, 0.02), b = 1 - ss(y, 0.1, 0.17); put(legs[s], left * lg * (1 - b)); put(knees[s], left * lg * b); put(trunk, left * (1 - lg)); return top4(w);
    }
    const hd = ss((z - nz) * 0.62 + (y - ny) * 0.78, -0.1 * (nr + 0.5), 0.13 * (nr + 0.5)) * (Q.two ? ss(y, 0.6, 0.72) : ss(y, ny - 0.3, ny - 0.12)); let left = 1 - hd; put(head, hd);
    const tl = Math.hypot(z - tz, y - ty), tw = (Q.curl ? Math.max(ss(y + Math.max(0, tz - z) * 1.5 - Math.max(0, z + 0.2) * 3, ty + 0.01, ty + 0.06) * (z < -0.1 ? 1 : 0), 0) : Q.two || id === 'hamster' ? ss(tz - z, 0, 0.1) : ss(tz - z + Math.max(0, y - ty - 0.06) * 2, 0, 0.07)) * (y > ty - 0.13 ? 1 : 0) * left; left -= tw; const t2 = ss(tl, 0.1, 0.34); put(tail, tw * (1 - t2)); put(tip, tw * t2);
    (Q.two ? [[...Q.two, Q.two[0], 0, Q.two[0], 0.14]] : [Q.front, Q.back]).forEach(([lz, ly, kz, ky, fz, r], i) => {
      const side = (i * 2) + (x > 0 ? 0 : 1), ax = Q.two ? lz : y > ky ? kz + (lz - kz) * Math.min(1, (y - ky) / (ly - ky)) : fz + (kz - fz) * (y / ky), k = (1 - ss(y, ly * (Q.two ? 0.85 : 0.72), ly * 1.12)) * (1 - ss(Math.abs(z - ax), r, r * 1.7)) * ss(Math.abs(x), 0.005, 0.05) * left;
      if (k <= 0) return; left -= k; const b = knees[side] ? 1 - ss(y, ky - 0.05, ky + 0.06) : 0; put(legs[side], k * (1 - b)); if (knees[side]) put(knees[side], k * b);
    });
    put(trunk, left); return top4(w);
  };
  const build = (src, fur) => {
    const G0 = src.geometry, pos = G0.attributes.position, uv = G0.attributes.uv, n = pos.count, P = [], v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i); if (Q.shape) Q.shape(v); P.push(v.clone()); }
    // 이음새에서도 매끈하게: 같은 자리의 점끼리 법선을 모은다
    const key = new Map(), at = P.map(p => { const k = `${Math.round(p.x * 1500)},${Math.round(p.y * 1500)},${Math.round(p.z * 1500)}`; if (!key.has(k)) key.set(k, new THREE.Vector3()); return key.get(k); }), ix = G0.index.array, e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    for (let t = 0; t < ix.length; t += 3) { const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]]; e1.subVectors(P[b], P[a]); e2.subVectors(P[c], P[a]).cross(e1).negate(); at[a].add(e2); at[b].add(e2); at[c].add(e2); }
    new Set(at).forEach(k => k.normalize()); const am = G0.attributes.uv1, W = P.map((p, i) => weigh(p.x, p.y, p.z, am ? am.getX(i) : 9)), L = fur ? SH : 1, o = { p: [], n: [], u: [], f: [], s: [], c: [], si: [], sw: [], ix: [] };
    const len = P.map(p => { let l = fur ? Q.fur(p.x, p.y, p.z) : 0; if (fur) bald.forEach(([x, y, z, r]) => { l *= ss(Math.hypot(Math.abs(p.x) - x, p.y - y, p.z - z), r, r * 1.7); }); return l; }), top = Math.max(...len, 1e-6), cols = Q.col && fur ? P.map(p => Q.col(p.x, p.y, p.z)) : null;
    for (let k = 0; k < L; k++) {
      const t = L > 1 ? k / (L - 1) : 0; for (let i = 0; i < n; i++) { const p = P[i], g = at[i], l = len[i], dn = -0.35 * g.y - 0.75 * g.z, T = t * l, B = t * t * l * 0.9; o.p.push(p.x - g.x * dn * B + g.x * T, p.y + (-0.35 - g.y * dn) * B + g.y * T, p.z + (-0.75 - g.z * dn) * B + g.z * T); o.n.push(g.x, g.y, g.z); o.u.push(uv.getX(i), uv.getY(i)); o.f.push(uv.getX(i) * Q.tile, uv.getY(i) * Q.tile); o.s.push(t * 0.95, l / top); if (cols) o.c.push(cols[i].r, cols[i].g, cols[i].b); W[i].forEach(([b, w]) => { o.si.push(b); o.sw.push(w); }); }
      for (let t2 = 0; t2 < ix.length; t2++) o.ix.push(ix[t2] + k * n);
    }
    const G = new THREE.BufferGeometry(), F = (a, s) => new THREE.Float32BufferAttribute(a, s); G.setAttribute('position', F(o.p, 3)); G.setAttribute('normal', F(o.n, 3)); G.setAttribute('uv', F(o.u, 2)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(o.si, 4)); G.setAttribute('skinWeight', F(o.sw, 4)); if (fur) { G.setAttribute('fuv', F(o.f, 2)); G.setAttribute('sh', F(o.s, 2)); } if (cols) G.setAttribute('color', F(o.c, 3)); G.setIndex(o.ix); return G;
  };
  const bald = [...Q.bald]; let coat = null;
  const thin = () => { const want = herd.n > HERD && herd.pick !== id; if (coat && coat.lite !== want) { coat.lite = want; coat.G.setIndex(want ? coat.few : coat.all); } };
  R.ready = get(Q.src || id).then(g => {
    if (dead) return R; root.updateMatrixWorld(true); const keep = list.map(b => b.rotation.clone()); list.forEach(b => b.rotation.set(0, 0, 0)); trunk.updateMatrixWorld(true);
    const skel = new THREE.Skeleton(list, list.map(b => { const m = new THREE.Matrix4(); let q = b; const chain = []; while (q !== trunk) { chain.push(q); q = q.parent; } chain.reverse().forEach(c => m.multiply(new THREE.Matrix4().makeTranslation(c.position.x, c.position.y, c.position.z))); return m.invert(); })); own.push(skel);
    const eye = g.scene.getObjectByName('bare'), skin = g.scene.getObjectByName('skin');
    if (eye) { const p = eye.geometry.attributes.position, c = [0, 0, 0], v = new THREE.Vector3(); let r = 0, m = 0; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) { v.fromBufferAttribute(p, i); if (Q.shape) Q.shape(v); c[0] += v.x; c[1] += v.y; c[2] += v.z; m++; } c.forEach((q, i) => { c[i] = q / m; }); for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) { v.fromBufferAttribute(p, i); if (Q.shape) Q.shape(v); r = Math.max(r, Math.hypot(v.x - c[0], v.y - c[1], v.z - c[2])); } bald.push([...c, r * 1.05]); }
    const O = EYES[id]; if (O) { const [x, y, z, r0] = Q.eye || bald[bald.length - 1]; bald.push([x, y, z, r0 * O[0] * 1.02]); }   // 새 눈 둘레는 털을 짧게
    const add = (src, mat, fur) => { const G = build(src, fur), m = new THREE.SkinnedMesh(G, mat); m.bind(skel, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = false; own.push(G, mat); body.add(m); if (fur) { const all = G.index, one = all.count / SH, few = new all.array.constructor(one * Math.ceil(SH / 2)); for (let k = 0; k * 2 < SH; k++) few.set(all.array.subarray(k * 2 * one, (k * 2 + 1) * one), k * one); coat = { G, all, few: new THREE.BufferAttribute(few, 1), lite: false }; } return m; };
    // 눈: 홍채 그림을 입힌 큰 눈알을 얼굴 안쪽에 묻고, 그 뒤에 조금 더 큰 검은 눈알을 두어 눈가의 검은 테가 된다
    const lens = (x, y, z, r0, [big, color, yaw, sink, lid, drop, flat = 1]) => {
      const R1 = r0 * big, G = new THREE.SphereGeometry(R1, 26, 20), p = G.attributes.position, uv = G.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) > 0 ? 0.5 + p.getX(i) / R1 / 2 : 0.01, p.getZ(i) > 0 ? 0.5 + p.getY(i) * flat / R1 / 2 : 0.01);
      const t = irisTex(color), m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.06, metalness: 0 }), k = new THREE.MeshStandardMaterial({ color: '#15100e', roughness: 0.55 }); const L = new THREE.SphereGeometry(R1 * 1.05, 26, 10, 0, Math.PI * 2, 0, drop), l = new THREE.MeshStandardMaterial({ color: lid, roughness: 0.9 }); own.push(G, t, m, k, L, l);
      [-1, 1].forEach(q => { const e = new THREE.Group(), a = new THREE.Mesh(G, m), b = new THREE.Mesh(G, k), d = (R1 - r0) * sink; e.position.set(q * x, y - ny, z - nz); e.rotation.set(0, q * yaw, q * -0.12, 'YXZ'); a.position.z = -d; b.position.z = -d - R1 * 0.17; b.scale.set(1.1, 1.05, 1.02); const u = new THREE.Mesh(L, l); u.position.z = -d; e.scale.y = flat; if (drop) e.add(u); e.add(a, b); head.add(e); });
    };
    const map = skin.material.map; if (map) map.anisotropy = 4; const fm = furMat(map, Q.lum); if (id === 'chick') fm.color.setRGB(1.35, 1.28, 0.95); if (Q.tint) fm.color.setRGB(...Q.tint); add(skin, fm, true);
    if (eye && !O) add(eye, new THREE.MeshStandardMaterial({ map: map || null, color: id === 'hamster' ? '#140d0a' : '#ffffff', roughness: 0.06, metalness: 0 }), false);
    if (O) { const [x, y, z, r0] = Q.eye || bald[bald.length - 2]; lens(x, y, z, r0, O); }
    if (Q.whisk) { const [x, y, z, l] = Q.whisk, m = new THREE.MeshBasicMaterial({ color: id === 'rabbit' ? '#f3e6d6' : Q.whisk[4] || '#ffffff' }); own.push(m); [-1, 1].forEach(k => [-1, 0, 1].forEach(i => { const f = (a, b, c) => new THREE.Vector3(a, b - ny, c - nz), G = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([f(k * x, y + i * 0.014, z), f(k * (x + l * 0.55), y + i * 0.045 + 0.012, z - l * 0.1), f(k * (x + l), y + i * 0.08 - 0.02, z - l * 0.4)]), 8, Q.whisk[5] || 0.0016, 4); own.push(G); head.add(new THREE.Mesh(G, m)); })); }
    list.forEach((b, i) => b.rotation.copy(keep[i])); return R;
  }).catch(e => { console.warn('반려동물 모형을 못 받았어요', id, e); return R; });

  // s: phase 걸음 · trot 걷는 정도 · run · tl 앉을 때 몸 기울기(음수) · lo 엎드린 정도 · nod 고개 · happy
  const turn = Math.random() * 9; let look = 0, lean = 0;
  // 미어캣: 가만히 있을 때는 두 발로 서서 두리번두리번, 걷거나 잘 때는 몸을 숙여 네 발로
  const stand = (t, dt, s) => {
    thin();
    const go = Math.min(1, s.trot), lo = s.lo; lean += (Math.max(go, lo) - lean) * Math.min(1, dt * 6); const L = lean * 1.42, a = s.phase;
    look += (Math.max(-1, Math.min(1, Math.sin(t * 0.55 + turn) * 1.5 + Math.sin(t * 1.3 + turn) * 0.5)) * (1 - lean) - look) * Math.min(1, dt * 5);
    trunk.position.set(0, -h * (0.05 * lean + 0.17 * lo), -h * 0.12 * lean); spine.rotation.set(L + s.nod * 0.4 * (1 - lean), look * 0.25, 0); head.rotation.set(-L * 0.88 + s.nod + lo * 0.35, look * 0.75, Math.sin(t * 1.3 + turn) * 0.04);
    [0, 1].forEach(i => { const w = Math.sin(a + (i ? Math.PI : 0)) * 0.5 * go; arms[i].rotation.x = -L * 0.72 + w - lo * 0.7 + (1 - lean) * Math.sin(t * 2.1 + i) * 0.03; legs[i].rotation.x = -w + lean * 0.12 - lo * 1.1; knees[i].rotation.x = Math.max(0, -Math.cos(a + (i ? Math.PI : 0))) * 0.7 * go + lo * 1.5; });
    tail.rotation.set(lean * 0.5 - lo * 0.35, Math.sin(t * 1.7 + turn) * 0.16, 0); tip.rotation.set(lean * 0.25, Math.sin(t * 1.7 + turn - 0.8) * 0.2, 0); const br = 1 + Math.sin(t * 2.6 + turn) * 0.006; trunk.scale.set(h * br, h * br, h);
  };
  R.pose = Q.up ? stand : (t, dt, s) => {
    thin();
    const go = Math.min(1, s.trot), sit = Math.min(1, -s.tl / 0.55), lo = s.lo, set = (i, a, b) => { legs[i].rotation.x = a; if (knees[i]) knees[i].rotation.x = b; };
    if (Q.two) legs.forEach((l, i) => { const a = s.phase + i * Math.PI; l.rotation.x = Math.sin(a) * 0.7 * go - lo * 1.3; });
    else if (Q.hop) { const a = s.phase, k = Math.sin(a) * go; [0, 1].forEach(i => set(i, Q.rest * (1 - go * 0.5) - k * 0.55 - s.tl - lo * 0.9, Math.max(0, Math.cos(a)) * 0.5 * go)); [2, 3].forEach(i => set(i, k * 0.55 - s.tl * 0.9, Math.max(0, -k) * 0.5)); trunk.rotation.x = -Math.cos(a) * 0.13 * go; }
    else legs.forEach((l, i) => {
      const a = s.phase + (i === 0 || i === 3 ? 0 : Math.PI), w = Math.sin(a) * (s.run ? 0.62 : 0.42) * go, k = Math.max(0, -Math.cos(a)) * (s.run ? 1 : 0.65) * go;
      if (i < 2) set(i, w - s.tl - lo * 1.45, k + lo * 0.08); else set(i, w - sit * 0.75 - lo * 1.15, k + sit * 1.5 + lo * 2.2);
    });
    look += (Math.max(-0.5, Math.min(0.5, Math.sin(t * 0.37 + turn) * 0.9 + Math.sin(t * 0.83 + turn) * 0.4)) * (1 - lo) * (1 - go * 0.8) - look) * Math.min(1, dt * 3);
    head.rotation.set(s.nod - s.tl + lo * 0.25, look, Math.sin(t * 1.3 + turn) * 0.05 + lo * 0.18);
    const wag = T === 'dog' ? Math.sin(t * (s.happy || s.run ? 18 : 6)) * (s.happy || s.run ? 0.55 : 0.28) * (1 - lo) : T === 'cat' ? Math.sin(t * 1.4 + turn) * 0.25 : Math.sin(t * 5) * 0.06;
    tail.rotation.set(Q.stub || Q.curl ? 0 : T === 'dog' ? sit * 0.75 + 0.35 * (1 - lo) : T === 'cat' ? -sit * 0.5 - lo * 0.9 : 0, wag, 0); tip.rotation.y = wag * 0.6;
    const br = 1 + Math.sin(t * (lo > 0.5 ? 1.6 : 2.6) + turn) * 0.006; trunk.scale.set(h * br, h * br, h);
  };
  R.pose(0, 1, { phase: 0, trot: 0, tl: 0, lo: 0, nod: 0 }); return R;
}
