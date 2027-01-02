// ═════════════════════════════════════════════════════════════════════════════
// 🏡 유나의 모험 (3D, three.js): 집에서 놀다가 → 신발 신고 현관문 → 복도(옆집 하나를 지나) → 엘리베이터 버튼 → 타고 층 버튼 → 1층
//  - 좌표: x = 동쪽, z = 남쪽, y = 위 (단위 m). 집은 x 0~10.12, z 0~6.96 (평면도를 위아래로 뒤집은 구조:
//    현관(서쪽 벽)에서 들어오면 왼쪽(북)에 욕실, 오른쪽(남)에 주방. 동쪽 끝은 확장한 베란다 + 폴딩도어)
//    복도는 집 서쪽(x -1.6~0). 현관 오른쪽 방(침실 B)이 복도 자리까지 넓혀져 있어 복도는 그 앞에서 끝나고(끝집 1404호),
//    현관문을 나와 오른쪽(북쪽)으로 옆집(1403호, z -6.96~0)을 지나 중앙 복도에서 오른쪽(동쪽)으로 꺾으면 엘리베이터 대기 공간,
//    그 북쪽 벽(집에서 가장 먼 벽)에 엘리베이터 두 대(EX1·EX2, 문은 남쪽)
//  - 화면을 누르면 그곳으로 걸어간다 (0.2m 격자 A* 길찾기, 벽·가구는 solids). 문은 다가가면 열린다(gates).
//    현관문은 신발을 신어야 열린다. 물건(taps)을 누르면 그 앞으로 가서 행동한다
//  - 카메라: 집 안은 남쪽 위에서 내려다보고 유나보다 남쪽에 있는 가로 벽은 흐리게(fades), 복도는 유나 뒤에서 유나 눈높이로,
//    엘리베이터 안은 뒤쪽 위에서 문을 본다
//  - 엘리베이터는 실제로 움직이지 않고, 문이 닫힌 동안 문 밖 풍경을 바꾼다 (1층 = lobbyG, 나머지 층 = floorG)
//  - 1층 계단으로 나가면 아파트 단지(AdventureOutdoor.js): 실제 단지 배치(OpenStreetMap)대로 동·길·나무, 어디든 걸어 다닌다
//    처음 나가면 하늘에서 단지 전체를 한 번 보여 준다. 유나가 있던 곳은 저장해 두었다가(POS_KEY) 다음에 거기서 시작한다
//  - 단지에서는 강아지·고양이(AdventureExtras.js makePet)를 골라 목줄을 잡고 같이 산책한다 (고른 친구도 POS_KEY 에 저장)
//  - 420동 동쪽(1층 통로로 나가는 쪽) 주차장에 아빠 차(낡은 세단, DAD_CAR · buildParking). 옆을 지나가면 '아빠 차다!', 누르면 빵빵 + 불 깜빡
//  - 단지 안 길 양옆 지상 주차(planParking · buildFleet, 후면주차)와 지하주차장 입구(buildRamps, 가끔 차가 들어감)
//  - 나무 밑 도토리·밤: 누르면 걸어가 줍고, 화면 가운데에 크게 보여 준 뒤 주머니(POCKET_KEY, 주머니 창)에 넣는다
//  - 정문 옆 상가(가게들 · 세븐일레븐)·관리사무소·한라어린이집(buildLandmarks), 상가 앞 정문 차단기(buildGate: 나가는 길 1 · 들어오는 길 2)
//  - 아빠 차를 누르면 시동 → 다른 한 사람(엄마 또는 아빠)이 오고 → 아빠가 유나를 운전석 뒤 카시트에 앉히고(g.mode 'board', 대본 g.script)
//    아빠는 운전석, 엄마는 조수석 뒤 → 운전(g.mode 'drive'): 화살표로 움직이고 찻길(makeRoadCheck)·열린 차단기로만 다닌다. 🅿️ 로 제자리에 주차하고 내림
// ═════════════════════════════════════════════════════════════════════════════
import { freeGL } from './glFree.js'; import { dropPics } from './dropPics.js';
import React, { useEffect, useRef, useState } from 'react';
const DaycareRoom = React.lazy(() => import('./DaycareRoom.jsx'));
const ToyCenter = React.lazy(() => import('./ToyCenter.jsx'));
const GrandpaHouse = React.lazy(() => import('./GrandpaHouse.jsx'));
const SamikHouse = React.lazy(() => import('./SamikHouse.jsx'));   // 👵 삼익소월 할머니 댁 382동 304호 (갈 때만 불러온다)   // 👴 용인 할아버지 댁 (갈 때만 불러온다)   // 🧸 군포시가족센터 2층 (장난감도서관 갈 때만 불러온다)
const ConvenienceStore = React.lazy(() => import('./ConvenienceStore.jsx'));   // 🏪 세븐일레븐 장보기 (슈퍼 가기 때만 불러온다)   // 어린이집 교실 (등원할 때만 불러온다)
import * as THREE from 'three';
import { ADV_FLOORS, ADV_HOME_FLOOR } from './adventureData.js';
import { VOICE } from './voiceLines.js';
import { dressYuna, dressParent } from './peopleModel.js';
import { STORE_BY_ID } from './storeData.js';
import TRIP_TOY from './adventureTripToy.json';
import { TOY, TOY_BY_ID, buildToyCenter, makeHomeToy, loadRented, saveRented } from './AdventureToy.js';
import { buildComplex, TRIP, COMPLEX } from './AdventureOutdoor.js';
import { buildTraffic } from './AdventureTraffic.js';
import { buildWalk, buildTreasureBasket, makeFind, findThumbs } from './AdventureWalk.js';
import { FIND_INFO, FLOWERS, SEASON_FINDS, seasonNow, playgroundRect, WX_LABEL } from './adventureWalkData.js';
import { makePet, buildParking, planParking, buildFleet, buildRamps, buildLandmarks, buildGate, GATE, makeRoadCheck, makeRoadGraph, buildDestParking, makePilotCabin, DAD_CAR, makeScooter, buildDaycareYard, daycarePitH, DAYCARE_YARD_BOX } from './AdventureExtras.js';

const JUA = "'Paperlogy', 'Gowun Dodum', sans-serif";
const HOME = ADV_HOME_FLOOR;
const WALL_H = 2.2, T = 0.12;
const HALL_Z = -6.96, LZ0 = -9.96, LX1 = 3.6;   // 엘리베이터 대기 공간: z LZ0~HALL_Z, x 0~LX1 (북쪽 벽 z=LZ0 에 엘리베이터)
const END_Z = -14.4;                     // 복도 북쪽 끝
const EX1 = 0.95, EX2 = 2.7;             // 엘리베이터 두 대의 가운데 x (타는 건 첫째)
const BTN_X = (EX1 + EX2) / 2;           // 부르는 버튼
// 1층: 복도 x F1X0~F1X1 · z LZ0~F1Z1, 양 끝(z SZ0~SZ1)에 길이 ST 계단으로 DROP 만큼 내려가면 바깥
const F1X0 = -2.5, F1X1 = 6.2, F1Z1 = LZ0 + 3.0, SZ0 = LZ0 + 0.5, SZ1 = LZ0 + 2.5, ST = 1.5, DROP = 0.9;
// 우리 동(420동) 바닥: 서쪽 x0 = 복도 바깥 난간, 동쪽 x1 = 베란다, 남쪽 z1 = 끝집(1404호) 끝. 길이 34m (adventureComplex.json 과 같아야 함)
const HB = { x0: -1.72, x1: 10.12, z0: -27.04, z1: 6.96 };
const FLOOR_H = 2.6;                     // 한 층 높이 (1층 바닥 y=0, 2층 바닥 2.55 쯤)
const POS_KEY = 'bps_adv_pos_v1';        // 유나가 마지막으로 있던 곳 (다음에 거기서 시작)
// 420동 동쪽 주차장: 차 앞이 건물 쪽(x PK_X0), 1층 통로 앞(z PK_GAP)은 사람 다니는 건널목. 아빠 차는 통로 바로 남쪽 칸(0번)
const PK_X0 = 11.4, PK_X1 = 16.4, PK_GAP = [-10.9, -6.0];
const PK_STALLS = [[-6.0, -3.5], [-3.5, -1.0], [-1.0, 1.5], [1.5, 4.0], [4.0, 6.5], [-13.4, -10.9], [-15.9, -13.4], [-18.4, -15.9], [-20.9, -18.4], [-23.4, -20.9], [-25.9, -23.4]];
// 산책 친구 소리 (생생 카드의 강아지·고양이와 같은 녹음)
const PET_SOUND = { dog: { id: 'dog', soundUrl: 'https://assets.mixkit.co/active_storage/sfx/1/1-preview.mp3' }, cat: { id: 'cat', soundUrl: 'https://assets.mixkit.co/active_storage/sfx/93/93-preview.mp3' } };
const PET_NAMES = { dog: '강아지', cat: '고양이' };
// 산책 친구 고르기 사진 (Pexels, IMAGE_CREDITS.md)
const PET_PHOTOS = { dog: '/adventure/pet-dog.jpg', cat: '/adventure/pet-cat.jpg', none: '/adventure/pet-none.jpg' };
const POCKET_KEY = 'bps_adv_pocket_v1';   // 주머니: 주운 것 { acorn: 개수, chestnut: 개수 }
const loadPocket = () => { try { return JSON.parse(localStorage.getItem(POCKET_KEY) || '{}') || {}; } catch { return {}; } };
function heightAt1(x, z) {
  if (x >= F1X0 && x <= F1X1 && z > LZ0 - 3 && z < F1Z1 + 0.1) return 0;
  const onStair = z > SZ0 - 0.05 && z < SZ1 + 0.05;
  if (onStair && x < F1X0 && x > F1X0 - ST) return -0.18 * Math.min(5, Math.ceil((F1X0 - x) / 0.3));
  if (onStair && x > F1X1 && x < F1X1 + ST) return -0.18 * Math.min(5, Math.ceil((x - F1X1) / 0.3));
  const pit = daycarePitH(x, z); if (pit != null) return -DROP + pit;   // 한라어린이집 반지하 입구 계단
  return -DROP;
}
const inCorridor = (x, z) => z < 4.3 && (x < -0.05 || z < -6.9);   // 집 밖(복도·대기 공간)인지 (x<0 이라도 넓힌 방은 집 안)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ─────────────────────────────── 길찾기 격자 ───────────────────────────────
const CELL = 0.2, BODY = 0.17;
// 층마다 격자 범위 [x0, z0, 칸 수 W, 칸 수 H]
const GRID14 = [-1.8, -15.0, 62, 112];
function makeNav(solids, [GX0, GZ0, GW, GH]) {
  const cellOf = (x, z) => [Math.floor((x - GX0) / CELL), Math.floor((z - GZ0) / CELL)];
  const centerOf = (i, j) => [GX0 + (i + 0.5) * CELL, GZ0 + (j + 0.5) * CELL];
  const blocked = new Uint8Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const [x, z] = centerOf(i, j);
    for (const r of solids) if (x > r[0] - BODY && x < r[2] + BODY && z > r[1] - BODY && z < r[3] + BODY) { blocked[j * GW + i] = 1; break; }
  }
  const free = (i, j) => i >= 0 && j >= 0 && i < GW && j < GH && !blocked[j * GW + i];
  const freeAt = (x, z) => { const [i, j] = cellOf(x, z); return free(i, j); };
  const nearestFree = (i, j) => {
    if (free(i, j)) return [i, j];
    for (let r = 1; r < 14; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) === r && free(i + di, j + dj)) return [i + di, j + dj];
    }
    return null;
  };
  const sight = (x0, z0, x1, z1) => {
    const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.08));
    for (let k = 0; k <= n; k++) if (!freeAt(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n)) return false;
    return true;
  };
  const find = (sx, sz, tx, tz) => {
    const s = nearestFree(...cellOf(sx, sz)), e = nearestFree(...cellOf(tx, tz));
    if (!s || !e) return [];
    const N = GW * GH, gs = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const si = s[1] * GW + s[0], ei = e[1] * GW + e[0];
    const h = (k) => { const dx = Math.abs(k % GW - e[0]), dz = Math.abs(Math.floor(k / GW) - e[1]); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const open = [si]; gs[si] = 0;
    const fs = new Float32Array(N).fill(Infinity); fs[si] = h(si);
    while (open.length) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (fs[open[k]] < fs[open[bi]]) bi = k;
      const cur = open.splice(bi, 1)[0];
      if (cur === ei) break;
      if (closed[cur]) continue; closed[cur] = 1;
      const ci = cur % GW, cj = Math.floor(cur / GW);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di, nj = cj + dj;
        if (!free(ni, nj)) continue;
        if (di && dj && (!free(ci + di, cj) || !free(ci, cj + dj))) continue;   // 모서리를 비스듬히 뚫지 않게
        const nk = nj * GW + ni, ng = gs[cur] + (di && dj ? 1.414 : 1);
        if (ng < gs[nk]) { gs[nk] = ng; fs[nk] = ng + h(nk); from[nk] = cur; open.push(nk); }
      }
    }
    if (from[ei] < 0 && ei !== si) return [];
    const cells = []; for (let k = ei; k >= 0; k = from[k]) { cells.push(k); if (k === si) break; }
    cells.reverse();
    const pts = cells.map(k => { const [x, z] = centerOf(k % GW, Math.floor(k / GW)); return { x, z }; });
    if (freeAt(tx, tz) && pts.length) pts[pts.length - 1] = { x: tx, z: tz };
    // 쭉 보이는 곳까지는 한 번에 (꺾이는 점만 남김)
    const out = []; let ax = sx, az = sz, k = 0;
    while (k < pts.length) {
      let far = k;
      for (let m = pts.length - 1; m > k; m--) if (sight(ax, az, pts[m].x, pts[m].z)) { far = m; break; }
      out.push(pts[far]); ax = pts[far].x; az = pts[far].z; k = far + 1;
    }
    return out;
  };
  return { find, freeAt };
}

// ─────────────────────────────── 그림 재료 ───────────────────────────────
function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const repeatTex = (tex) => { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; return tex; };
const woodTex = () => repeatTex(canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#e2b47c'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = ['#dcab70', '#e6ba84', '#d9a56a', '#e3b47a'][i]; c.fillRect(0, i * 64, w, 64);
    c.strokeStyle = 'rgba(120,70,30,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke();
    const off = (i % 2) * 128 + 40; c.beginPath(); c.moveTo(off, i * 64); c.lineTo(off, i * 64 + 64); c.stroke();
    c.strokeStyle = 'rgba(150,95,45,0.12)'; c.lineWidth = 1;
    for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(0, i * 64 + 8 + k * 11); c.bezierCurveTo(80, i * 64 + 4 + k * 11, 170, i * 64 + 14 + k * 11, w, i * 64 + 8 + k * 11); c.stroke(); }
  }
}));
const tileTex = (a, b, line) => repeatTex(canvasTex(128, 128, (c, w, h) => {
  c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; c.fillRect(0, 0, 64, 64); c.fillRect(64, 64, 64, 64);
  c.strokeStyle = line; c.lineWidth = 2; c.strokeRect(0, 0, 64, 64); c.strokeRect(64, 0, 64, 64); c.strokeRect(0, 64, 64, 64); c.strokeRect(64, 64, 64, 64);
}));
function labelMesh(text, w, h, o = {}) {
  const tex = canvasTex(256, Math.round(256 * h / w), (c, cw, ch) => {
    c.fillStyle = o.bg || '#ffffff'; c.fillRect(0, 0, cw, ch);
    c.fillStyle = o.fg || '#374151'; c.font = `bold ${Math.round(ch * (o.size || 0.62))}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, cw / 2, ch / 2 + ch * 0.04);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
}
// 엘리베이터 층 표시 (주황 숫자). draw(글자) 로 바꾼다
function makeDisplay() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  let last = null;
  const draw = (txt) => {
    if (txt === last) return; last = txt;
    const c = cv.getContext('2d'); c.fillStyle = '#111827'; c.fillRect(0, 0, 128, 64);
    c.fillStyle = '#ffb020'; c.font = 'bold 46px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 64, 35);
    tex.needsUpdate = true;
  };
  return { tex, draw };
}

// ─────────────────────────────── 신발 ───────────────────────────────
// 신발 한 짝 (원점 = 밑창 바닥 가운데, 앞코가 +z). kind: velcro(찍찍이 운동화) · flat(단화) · crocs(크록스)
const SHOE_KINDS = [
  { id: 'crocsY', kind: 'crocs', color: '#ffd43b', x: 0.22, row: 0 },
  { id: 'crocsM', kind: 'crocs', color: '#63e6be', x: 0.57, row: 0 },
  { id: 'flatR', kind: 'flat', color: '#e03131', x: 0.92, row: 0 },
  { id: 'velcroP', kind: 'velcro', color: '#ff6fa5', x: 0.22, row: 1 },
  { id: 'velcroB', kind: 'velcro', color: '#4dabf7', x: 0.57, row: 1 },
  { id: 'flatV', kind: 'flat', color: '#b197fc', x: 0.92, row: 1 }
];
const SHOE_ROW_Z = [3.32, 4.2];
function makeShoe(kind, color) {
  const g = new THREE.Group();
  const M = (c) => new THREE.MeshLambertMaterial({ color: c });
  const col = new THREE.Color(color), dark = '#' + col.clone().multiplyScalar(0.55).getHexString();
  const add = (geo, mat, x, y, z, sc, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (sc) m.scale.set(...sc); m.rotation.x = rx; m.castShadow = true; g.add(m); return m; };
  const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 14);
  const disc = (r) => new THREE.CylinderGeometry(r, r, 0.006, 16);
  if (kind === 'velcro') {
    add(new THREE.BoxGeometry(0.1, 0.022, 0.2), M('#f8f9fa'), 0, 0.011, 0);                         // 밑창
    add(cap(0.045, 0.1), M(color), 0, 0.054, -0.004, [1.1, 1, 0.75], Math.PI / 2);                   // 몸통
    add(new THREE.SphereGeometry(0.046, 14, 8), M('#ffffff'), 0, 0.036, 0.07, [1.08, 0.55, 0.7]);    // 앞코
    add(disc(0.032), M('#3f3f46'), 0, 0.087, -0.05, [1, 1, 1.35]);                                   // 발 넣는 곳
    [-0.005, 0.03].forEach(z => add(new THREE.BoxGeometry(0.106, 0.012, 0.026), M('#ffffff'), 0, 0.087, z, null, -0.25));   // 찍찍이 두 줄
  } else if (kind === 'flat') {
    add(new THREE.BoxGeometry(0.092, 0.016, 0.19), M(dark), 0, 0.008, 0);
    add(cap(0.04, 0.1), M(color), 0, 0.034, 0, [1.05, 1, 0.55], Math.PI / 2);
    add(disc(0.033), M('#fff0f0'), 0, 0.057, -0.022, [1, 1, 1.75]);                                 // 안창 (넓게 열림)
    add(new THREE.BoxGeometry(0.096, 0.01, 0.018), M(color), 0, 0.062, 0.028);                      // 발등 끈
    add(new THREE.BoxGeometry(0.014, 0.014, 0.012), M('#fcc419'), 0.046, 0.062, 0.028);              // 단추
    [-1, 1].forEach(k => add(new THREE.SphereGeometry(0.012, 8, 6), M('#ffffff'), k * 0.012, 0.052, 0.078, [1.2, 0.7, 0.7]));   // 리본
  } else {
    add(new THREE.BoxGeometry(0.106, 0.022, 0.2), M(dark), 0, 0.011, 0);
    add(cap(0.05, 0.095), M(color), 0, 0.05, 0, [1.05, 1, 0.8], Math.PI / 2);
    add(disc(0.036), M(dark), 0, 0.09, -0.04, [1, 1, 1.4]);
    for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.0075, 6, 5), M(dark), (i % 3 - 1) * 0.026, 0.084 - Math.floor(i / 3) * 0.008, 0.035 + Math.floor(i / 3) * 0.03, [1, 0.4, 1]);   // 구멍
    const strap = add(new THREE.TorusGeometry(0.05, 0.008, 6, 16, Math.PI), M(color), 0, 0.06, -0.03); strap.rotation.set(Math.PI / 2, 0, Math.PI);   // 뒤꿈치 끈
    [['#ff8787', -0.02], ['#74c0fc', 0.022]].forEach(([c, x]) => add(new THREE.SphereGeometry(0.011, 8, 6), M(c), x, 0.089, 0.0));   // 장식
  }
  return g;
}

// ─────────────────────────────── 엄마 · 아빠 ───────────────────────────────
// 어른 (키 약 1.75m). 다리·팔은 엉덩이·어깨에서 흔들린다
// 목욕 놀이(BathGame)의 안방 잠자리 장면도 이 엄마·아빠를 쓴다
// eslint-disable-next-line react-refresh/only-export-components
export function makeParent(kind) {
  const root = new THREE.Group();
  const L = (c) => new THREE.MeshLambertMaterial({ color: c });
  // kind: mom · dad · grandma(할머니) · grandpa(할아버지)
  const gm = kind === 'grandma', gp = kind === 'grandpa', mom = kind === 'mom' || gm;
  const skin = L('#ffe0c7'), hair = L(gm || gp ? '#c8c8c8' : mom ? '#4a3426' : '#2b2622'), top = L(gm ? '#b197fc' : gp ? '#a9744f' : mom ? '#ff8fab' : '#4dabf7'), pants = L(gm ? '#868e96' : gp ? '#495057' : mom ? '#8db4e2' : '#5c636e'), shoe = L(mom && !gm ? '#ffffff' : '#343a40');
  const add = (parent, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  const legs = [-1, 1].map(k => {
    const p = new THREE.Group(); p.position.set(k * 0.085, 0.82, 0); root.add(p);
    add(p, new THREE.CylinderGeometry(0.075, 0.065, 0.78, 10), pants, 0, -0.39, 0);
    add(p, new THREE.BoxGeometry(0.11, 0.07, 0.24), shoe, 0, -0.785, 0.04);
    return p;
  });
  add(root, new THREE.CylinderGeometry(0.17, 0.16, 0.62, 14), top, 0, 1.12, 0);                   // 몸통
  add(root, new THREE.SphereGeometry(0.17, 14, 8), top, 0, 1.42, 0).scale.set(1.12, 0.45, 0.85);   // 어깨
  add(root, new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), skin, 0, 1.5, 0);                     // 목
  const arms = [-1, 1].map(k => {
    const p = new THREE.Group(); p.position.set(k * 0.205, 1.4, 0); root.add(p);
    add(p, new THREE.CylinderGeometry(0.052, 0.045, 0.32, 10), top, 0, -0.15, 0);
    add(p, new THREE.CylinderGeometry(0.043, 0.038, 0.3, 10), skin, 0, -0.44, 0);
    add(p, new THREE.SphereGeometry(0.048, 10, 8), skin, 0, -0.61, 0);
    p.rotation.z = k * 0.08;
    return p;
  });
  const head = new THREE.Group(); head.position.set(0, 1.65, 0); root.add(head);
  add(head, new THREE.SphereGeometry(0.135, 20, 14), skin, 0, 0, 0);
  if (gm) {   // 짧은 파마머리 + 뒤에 쪽
    add(head, new THREE.SphereGeometry(0.152, 20, 14), hair, 0, 0.03, -0.02).scale.set(1.05, 0.95, 1);
    add(head, new THREE.SphereGeometry(0.07, 12, 10), hair, 0, 0.1, -0.13);
  } else if (mom) {
    add(head, new THREE.SphereGeometry(0.145, 20, 14), hair, 0, 0.025, -0.025);
    add(head, new THREE.CylinderGeometry(0.13, 0.15, 0.32, 16), hair, 0, -0.12, -0.05).scale.set(1, 1, 0.75);   // 긴 머리
    add(head, new THREE.SphereGeometry(0.03, 8, 6), L('#ffd43b'), 0.1, 0.07, -0.06);                            // 머리핀
  } else {
    add(head, new THREE.SphereGeometry(0.142, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, 0, 0.02, -0.01);
    [-1, 1].forEach(k => add(head, new THREE.TorusGeometry(0.03, 0.006, 6, 14), L('#343a40'), k * 0.05, 0.0, 0.13));   // 안경
  }
  [-1, 1].forEach(k => {
    add(head, new THREE.SphereGeometry(0.015, 8, 6), L('#2b1d16'), k * 0.05, 0.0, 0.125);
    add(head, new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshLambertMaterial({ color: '#fb7185', transparent: true, opacity: 0.45 }), k * 0.075, -0.045, 0.105).scale.set(1, 0.7, 0.4);
  });
  add(head, new THREE.SphereGeometry(0.016, 8, 6), L('#c2410c'), 0, -0.06, 0.125).scale.set(1.6, 0.6, 0.5);
  return { root, legs, arms, head, olds: meshesOf(root) };
}
// 새 모형(peopleModel)을 입힐 때 숨길 원래 조각들. 나중에 붙인 신발·헬멧·우산은 그대로 보인다
const meshesOf = (root) => { const a = []; root.traverse(o => { if (o.isMesh) a.push(o); }); return a; };

// 어린이집 선생님: 엄마 모습에 민트 윗옷 · 흰 바지 · 분홍 주머니 앞치마 (단지 마중 · 교실에서 같이 씀)
function makeDaycareTeacher() {
  const t = makeParent('mom');
  const sw = (from, to) => t.root.traverse(o => { if (o.material && o.material.color && '#' + o.material.color.getHexString() === from) { o.material = o.material.clone(); o.material.color.set(to); } });
  sw('#ff8fab', '#63e6be'); sw('#8db4e2', '#f8f9fa');
  const ap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.03), new THREE.MeshLambertMaterial({ color: '#fff0f6' })); ap.position.set(0, 1.0, 0.165); t.root.add(ap);
  const pk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.01), new THREE.MeshLambertMaterial({ color: '#f783ac' })); pk.position.set(0, 0.9, 0.183); t.root.add(pk); t.olds.push(ap, pk);
  return t;
}

// 신발 고르기 창에 쓰는 신발 그림 (작은 렌더러로 한 번 그려 두고 재사용)
let SHOE_THUMBS = null;
function shoeThumbs() {
  if (SHOE_THUMBS) return SHOE_THUMBS;
  SHOE_THUMBS = {};
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(220, 160, false);
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#d8cfc4', 2.2));
    const dl = new THREE.DirectionalLight('#ffffff', 1.6); dl.position.set(1, 2, 1.5); sc.add(dl);
    const cam = new THREE.PerspectiveCamera(30, 220 / 160, 0.01, 10); cam.position.set(0.3, 0.3, 0.44); cam.lookAt(0, 0.035, 0.005);
    SHOE_KINDS.forEach(sk => {
      const grp = new THREE.Group(); [-1, 1].forEach(k => { const sh = makeShoe(sk.kind, sk.color); sh.position.x = k * 0.06; sh.rotation.y = k * 0.06; grp.add(sh); });
      sc.add(grp); r.render(sc, cam); SHOE_THUMBS[sk.id] = r.domElement.toDataURL(); sc.remove(grp);
      grp.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    });
    r.dispose(); r.forceContextLoss();
  } catch { /* 그림 없이 색 동그라미로 */ }
  return SHOE_THUMBS;
}
const SHOE_NAMES = { velcro: '찍찍이 운동화', flat: '단화', crocs: '크록스' };

// ─────────────────────────────── 유나 ───────────────────────────────
// 유나의 방(RoomGame)도 이 유나를 쓴다
// eslint-disable-next-line react-refresh/only-export-components
export function makeYuna() {
  const root = new THREE.Group();
  const L = (c) => new THREE.MeshLambertMaterial({ color: c });
  const skin = L('#ffe0c7'), hair = L('#3b2a20'), dress = L('#ffd43b'), sock = L('#ffffff');
  const add = (parent, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  const body = new THREE.Group(); root.add(body);
  // 다리 (엉덩이에서 흔들림) + 발
  const legs = [-1, 1].map(k => {
    const p = new THREE.Group(); p.position.set(k * 0.07, 0.32, 0); body.add(p);
    add(p, new THREE.CylinderGeometry(0.045, 0.04, 0.28, 10), skin, 0, -0.14, 0);
    const foot = add(p, new THREE.SphereGeometry(0.06, 12, 8), sock, 0, -0.29, 0.025); foot.scale.set(1, 0.6, 1.45);
    return { p, foot };
  });
  // 원피스
  add(body, new THREE.CylinderGeometry(0.1, 0.2, 0.36, 16), dress, 0, 0.47, 0);
  add(body, new THREE.CylinderGeometry(0.2, 0.2, 0.03, 16), L('#fab005'), 0, 0.305, 0);
  add(body, new THREE.SphereGeometry(0.1, 12, 8), dress, 0, 0.64, 0).scale.set(1.15, 0.6, 1);
  // 팔 (어깨에서 흔들림)
  const arms = [-1, 1].map(k => {
    const p = new THREE.Group(); p.position.set(k * 0.135, 0.62, 0); body.add(p);
    add(p, new THREE.CylinderGeometry(0.036, 0.032, 0.24, 8), dress, 0, -0.07, 0).scale.y = 0.6;
    add(p, new THREE.CylinderGeometry(0.032, 0.03, 0.14, 8), skin, 0, -0.19, 0);
    add(p, new THREE.SphereGeometry(0.04, 10, 8), skin, 0, -0.27, 0);
    p.rotation.z = k * 0.12;
    return p;
  });
  // 머리
  const head = new THREE.Group(); head.position.set(0, 0.87, 0); body.add(head);
  add(head, new THREE.SphereGeometry(0.2, 24, 18), skin, 0, 0, 0);
  add(head, new THREE.SphereGeometry(0.212, 24, 18), hair, 0, 0.035, -0.035);
  const bang = add(head, new THREE.SphereGeometry(0.19, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.32), hair, 0, 0.03, 0.02); bang.rotation.x = 0.35;
  [-1, 1].forEach(k => {
    add(head, new THREE.SphereGeometry(0.085, 14, 10), hair, k * 0.235, 0.0, -0.03).scale.set(0.85, 1.25, 0.85);
    add(head, new THREE.SphereGeometry(0.035, 10, 8), L('#f472b6'), k * 0.185, 0.085, -0.01);
    add(head, new THREE.SphereGeometry(0.026, 10, 8), L('#2b1d16'), k * 0.072, 0.0, 0.186).scale.set(1, 1.15, 0.5);
    add(head, new THREE.SphereGeometry(0.008, 6, 6), L('#ffffff'), k * 0.072 + 0.008, 0.012, 0.199);
    add(head, new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshLambertMaterial({ color: '#fb7185', transparent: true, opacity: 0.5 }), k * 0.115, -0.06, 0.158).scale.set(1, 0.7, 0.4);
  });
  add(head, new THREE.SphereGeometry(0.022, 10, 8), L('#e11d48'), 0, -0.085, 0.188).scale.set(1.3, 0.7, 0.5);
  const wearShoes = (sh) => legs.forEach(l => {
    if (l.shoe) { l.shoe.removeFromParent(); l.shoe = null; }
    l.foot.visible = !sh;
    if (sh) { l.shoe = makeShoe(sh.kind, sh.color); l.shoe.position.set(0, -0.32, 0.01); l.shoe.scale.setScalar(0.95); l.p.add(l.shoe); }
  });
  return { root, body, legs, arms, head, wearShoes, olds: meshesOf(root) };
}

// ─────────────────────────────── 세상 만들기 ───────────────────────────────
// 목욕 놀이(BathGame)도 이 집(현관 오른쪽 방 · 거실)을 그대로 쓴다
// eslint-disable-next-line react-refresh/only-export-components
export function makeWorld() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#cdeafd');
  const floorG = new THREE.Group(), lobbyG = new THREE.Group(), coreG = new THREE.Group();   // 우리 층 / 1층 / 엘리베이터(늘 보임)
  scene.add(floorG, lobbyG, coreG); lobbyG.visible = false;
  const solids = [], fades = [], taps = [], doors = {};
  const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const box = (x0, z0, x1, z1, y0, y1, color, o = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), o.mat || L(color, o.matOpt));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = !!o.cast; m.receiveShadow = true;
    (o.parent || floorG).add(m); if (o.solid) solids.push([x0, z0, x1, z1]); return m;
  };
  // 벽: 가로 벽(z 가 같음)은 유나보다 남쪽이면 흐려진다
  const WALL = '#fbf6ee';
  const wall = (x0, z0, x1, z1, o = {}) => {
    const t = o.t ?? T, h = o.h ?? WALL_H, y0 = o.y0 ?? 0, ew = Math.abs(z1 - z0) < 1e-6;
    const solid = y0 < 0.5 && o.solid !== false;
    const m = ew ? box(x0, z0 - t / 2, x1, z0 + t / 2, y0, h, o.color || WALL, { solid, parent: o.parent })
      : box(x0 - t / 2, z0, x0 + t / 2, z1, y0, h, o.color || WALL, { solid, parent: o.parent });
    if (ew && !o.noFade) fades.push({ mats: [m.material], z: z0 });
    return m;
  };
  const floorRect = (x0, z0, x1, z1, mat, y = 0, parent = floorG, scale = 1.2) => {
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0); const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / scale, (z0 + uv.getY(i) * (z1 - z0)) / scale);
    const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; parent.add(m); return m;
  };
  // 여닫이문: 경첩 (hx,hz), 닫혔을 때 방향 base(회전), 열리면 base + swing
  const hinged = (id, hx, hz, w, base, swing, color, o = {}) => {
    const pivot = new THREE.Group(); pivot.position.set(hx, 0, hz); pivot.rotation.y = base; (o.parent || floorG).add(pivot);
    const mat = L(color), h = o.h || 2.0;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), mat); leaf.position.set(w / 2, h / 2, 0); leaf.castShadow = false; pivot.add(leaf);
    const knobM = L(o.knob || '#c9a227');
    [-1, 1].forEach(k => { const kn = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), knobM); kn.position.set(w - 0.09, 0.95, k * 0.05); pivot.add(kn); });
    const d = { id, pivot, base, swing, open: 0, target: 0, mats: [mat, knobM], leaf };
    doors[id] = d; if (o.fadeZ != null) fades.push({ mats: d.mats, z: o.fadeZ });
    return d;
  };
  const gates = [];

  const wood = new THREE.MeshLambertMaterial({ map: woodTex() });
  const tile = new THREE.MeshLambertMaterial({ map: tileTex('#eef2f5', '#e3e9ee', 'rgba(140,150,160,0.5)') });
  const bathTile = new THREE.MeshLambertMaterial({ map: tileTex('#dff3fb', '#cfeaf6', 'rgba(110,160,180,0.5)') });

  // ── 집 바닥 ──
  floorRect(0, 0, 10.12, 6.96, wood);
  floorRect(-1.6, 4.38, 0, 6.96, wood);                               // 복도 자리까지 넓힌 방
  floorRect(0, 2.84, 1.22, 4.38, tile, 0.004, floorG, 0.6);          // 현관
  floorRect(3.25, 0, 4.87, 1.88, bathTile, 0.004, floorG, 0.6);      // 욕실
  floorRect(8.68, 0.04, 10.08, 3.5, new THREE.MeshLambertMaterial({ map: tileTex('#e9e3da', '#ded6ca', 'rgba(140,128,112,0.45)') }), 0.004, floorG, 0.8);   // 베란다(폴딩도어~세탁기) 타일
  box(-0.06, -0.06, 10.18, 7.02, -0.25, -0.001, '#d8cfc4');           // 바닥 두께
  box(-1.66, 4.32, -0.06, 7.02, -0.25, -0.001, '#d8cfc4');

  // ── 바깥 벽 ──
  wall(0, 0, 10.12, 0);                                               // 북
  wall(-1.6, 6.96, 10.12, 6.96, { h: 0.12, color: '#e9dfd2' });          // 남 (카메라 쪽이라 턱만)
  wall(0, 0, 0, 0.35, { h: 2.4 }); wall(0, 2.55, 0, 3.15, { h: 2.4 }); wall(0, 0.35, 0, 2.55, { h: 0.6 }); wall(0, 0.35, 0, 2.55, { y0: 2.05, h: 2.4 }); wall(0, 4.05, 0, 4.38, { h: 2.4 }); wall(0, 3.15, 0, 4.05, { y0: 2.05, h: 2.4 });   // 서 + 현관문 위
  // 동 (베란다 바깥 창): 낮은 벽 + 유리
  wall(10.12, 0, 10.12, 3.5, { h: 0.95 });
  const glass = L('#bfe6ff', { transparent: true, opacity: 0.28, depthWrite: false });
  box(10.09, 0.06, 10.15, 3.5, 0.95, WALL_H, 0, { mat: glass });
  box(10.09, 3.5, 10.15, 6.9, 0.02, WALL_H, 0, { mat: glass });                             // 거실 앞: 바닥까지 통창
  solids.push([10.06, 3.5, 10.2, 6.96]);
  [0.06, 1.2, 2.34].forEach(z => box(10.08, z - 0.03, 10.16, z + 0.03, 0.95, WALL_H, '#ffffff'));
  [3.5, 4.35, 5.2, 6.05, 6.9].forEach(z => box(10.08, z - 0.03, 10.16, z + 0.03, 0, WALL_H, '#ffffff'));
  box(10.08, 3.5, 10.16, 6.9, 0, 0.05, '#ffffff');
  box(10.08, 0.06, 10.16, 6.9, WALL_H - 0.06, WALL_H, '#ffffff');

  // 샤시(미닫이 창): 남북으로 놓인 벽 x 위, z0~z1 · y0~y1 구멍에 흰 틀 + 유리 두 짝 (바깥을 본다)
  const sash = (x, z0, z1, y0, y1) => {
    const fr = '#ffffff', gm = L('#cfeaf8', { transparent: true, opacity: 0.32, depthWrite: false });
    box(x - 0.08, z0, x + 0.08, z1, y0 - 0.03, y0, fr); box(x - 0.08, z0, x + 0.08, z1, y1, y1 + 0.03, fr);   // 아래·위 틀
    box(x - 0.08, z0 - 0.03, x + 0.08, z0, y0, y1, fr); box(x - 0.08, z1, x + 0.08, z1 + 0.03, y0, y1, fr);   // 옆 틀
    box(x + 0.06, z0 - 0.02, x + 0.12, z1 + 0.02, y0 - 0.06, y0 - 0.02, '#f1f3f5');                         // 안쪽 창턱
    const half = (z1 - z0) / 2 + 0.03;
    [[z0, -0.025], [z1 - half, 0.025]].forEach(([a, dx]) => {
      const b = a + half;
      box(x + dx - 0.015, a, x + dx + 0.015, b, y0 + 0.01, y1 - 0.01, 0, { mat: gm });
      [[a, a + 0.04], [b - 0.04, b]].forEach(([p, q]) => box(x + dx - 0.02, p, x + dx + 0.02, q, y0, y1, '#f8f9fa'));
      box(x + dx - 0.02, a, x + dx + 0.02, b, y0, y0 + 0.04, '#f8f9fa'); box(x + dx - 0.02, a, x + dx + 0.02, b, y1 - 0.04, y1, '#f8f9fa');
    });
    box(x + 0.03, (z0 + z1) / 2 - 0.012, x + 0.05, (z0 + z1) / 2 + 0.012, (y0 + y1) / 2 - 0.06, (y0 + y1) / 2 + 0.06, '#adb5bd');   // 잠금 손잡이
  };
  sash(0, 0.35, 2.55, 0.6, 2.05);     // 유나 방(현관 왼쪽): 복도 쪽 큰 창
  sash(-1.6, 4.52, 6.82, 0.9, 2.08);  // 넓힌 방(현관 오른쪽): 바깥 쪽 큰 창 (벽 거의 전체)
  // ── 방 벽 ──
  // 침실 A (북서, 유나 방): 남쪽 벽에 문
  wall(0, 2.84, 1.75, 2.84); wall(2.5, 2.84, 2.57, 2.84); wall(1.75, 2.84, 2.5, 2.84, { y0: 2.0 });
  wall(2.57, 0, 2.57, 2.84);
  hinged('bedA', 1.75, 2.84, 0.75, 0, 1.45, '#fffaf2', { fadeZ: 2.84 });
  gates.push({ r: [1.75, 2.6, 2.5, 3.08], door: 'bedA' });
  // 침실 B (남서, 현관 오른쪽): 북쪽 벽에 문. 서쪽으로 복도 자리(x -1.6)까지 넓힌 방
  wall(-1.6, 4.38, 0, 4.38, { h: 2.4 }); wall(-1.6, 4.38, -1.6, 4.52, { h: 2.4 }); wall(-1.6, 6.82, -1.6, 6.96, { h: 2.4 }); wall(-1.6, 4.52, -1.6, 6.82, { h: 0.9 }); wall(-1.6, 4.52, -1.6, 6.82, { y0: 2.08, h: 2.4 });
  wall(0, 4.38, 1.75, 4.38); wall(2.5, 4.38, 2.61, 4.38); wall(1.75, 4.38, 2.5, 4.38, { y0: 2.0 });
  wall(2.61, 4.38, 2.61, 6.96);
  hinged('bedB', 1.75, 4.38, 0.75, 0, -1.45, '#fffaf2', { fadeZ: 4.38 });
  gates.push({ r: [1.75, 4.14, 2.5, 4.62], door: 'bedB' });
  // 붙박이장 (욕실 서쪽)
  box(2.63, 0.06, 3.25, 1.9, 0, WALL_H, '#f3ead9', { solid: true });
  // 욕실: 남쪽 벽에 문
  wall(3.25, 1.88, 4.15, 1.88); wall(4.8, 1.88, 4.87, 1.88); wall(4.15, 1.88, 4.8, 1.88, { y0: 2.0 });
  hinged('bath', 4.8, 1.88, 0.65, Math.PI, -1.45, '#fffaf2', { fadeZ: 1.88 });
  gates.push({ r: [4.15, 1.64, 4.8, 2.12], door: 'bath' });
  // 안방 (북동): 서쪽 벽에 문, 남쪽 벽
  wall(4.87, 0, 4.87, 2.75); wall(4.87, 2.75, 4.87, 3.48, { y0: 2.0 });
  wall(4.87, 3.48, 8.62, 3.48);
  hinged('bedC', 4.87, 3.45, 0.7, Math.PI / 2, -1.45, '#fffaf2');
  gates.push({ r: [4.63, 2.75, 5.11, 3.45], door: 'bedC' });
  // 안방 ↔ 베란다: 창이 있는 벽
  wall(8.62, 0, 8.62, 3.48, { h: 0.9 }); wall(8.62, 0, 8.62, 0.5); wall(8.62, 3.0, 8.62, 3.48); wall(8.62, 0.5, 8.62, 3.0, { y0: 1.95 });
  box(8.6, 0.5, 8.64, 3.0, 0.9, 1.95, 0, { mat: glass });
  box(8.58, 1.72, 8.66, 1.78, 0.9, 1.95, '#ffffff');

  // ── 현관: 회색 현관문 + 흰색 중문(미닫이) + 신발장 ──
  hinged('front', 0, 4.05, 0.9, Math.PI / 2, 1.7, '#8d9199', { h: 2.05, knob: '#d1d5db' });
  gates.push({ r: [-0.3, 3.15, 0.06, 4.05], door: 'front', needShoes: true });
  const frameM = L('#ffffff'), paneM = L('#dff1fb', { transparent: true, opacity: 0.35, depthWrite: false });
  const glassPanel = (w, h, parent) => {   // 흰 틀 + 유리 한 짝 (가운데가 원점, 폭은 x)
    const gp = new THREE.Group(); parent.add(gp);
    const bar = (bw, bh, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.045), frameM); m.position.set(x, y, 0); gp.add(m); };
    bar(w, 0.07, 0, 0.035); bar(w, 0.07, 0, h - 0.035); bar(0.06, h, -w / 2 + 0.03, h / 2); bar(0.06, h, w / 2 - 0.03, h / 2); bar(w, 0.04, 0, h * 0.42);
    const g = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, h - 0.12, 0.012), paneM); g.position.set(0, h / 2, 0); gp.add(g);
    return gp;
  };
  const midFixed = glassPanel(0.74, 2.1, floorG); midFixed.rotation.y = Math.PI / 2; midFixed.position.set(1.2, 0, 3.225);
  const midSlide = glassPanel(0.78, 2.1, floorG); midSlide.rotation.y = Math.PI / 2; midSlide.position.set(1.255, 0, 3.99);
  solids.push([1.16, 2.84, 1.28, 3.6]);
  box(1.14, 2.84, 1.3, 4.38, 2.1, WALL_H, '#ffffff');
  doors.mid = { id: 'mid', slide: midSlide, open: 0, target: 0 };
  gates.push({ r: [0.98, 3.6, 1.5, 4.38], door: 'mid' });
  box(0.12, 2.9, 1.1, 3.13, 0, 1.05, '#ffffff', { solid: true, cast: true });       // 신발장
  box(0.14, 2.9, 1.08, 3.14, 0.5, 0.52, '#e5e7eb');
  // 신발 (누르면 신는다)
  // 앞코가 현관문(서쪽)을 보게 가지런히, 두 줄
  const shoePairs = SHOE_KINDS.map(sk => {
    const grp = new THREE.Group(); floorG.add(grp); grp.position.set(sk.x, 0.004, SHOE_ROW_Z[sk.row]); grp.rotation.y = -Math.PI / 2;
    [-1, 1].forEach(k => { const sh = makeShoe(sk.kind, sk.color); sh.position.x = k * 0.058; sh.rotation.y = k * 0.06; grp.add(sh); });
    return { ...sk, grp };
  });

  // ── 가구 ──
  const furn = (x0, z0, x1, z1, h, color, o = {}) => box(x0, z0, x1, z1, o.y0 || 0, h, color, { solid: o.solid !== false, cast: true });
  // 거실: TV(북쪽 벽) · 러그 · 소파(남쪽, 등받이가 카메라 쪽)
  // TV장: 흰 템바보드(세로 홈) 서랍 4개
  furn(5.6, 3.56, 7.8, 3.96, 0.42, '#eceef0');
  for (let x = 5.62; x < 7.79; x += 0.036) box(x, 3.96, x + 0.022, 3.985, 0.03, 0.4, '#ffffff');
  [6.15, 6.7, 7.25].forEach(x => box(x - 0.006, 3.96, x + 0.006, 3.99, 0.03, 0.4, '#c9ccd1'));
  box(5.6, 3.56, 7.8, 3.99, 0.42, 0.44, '#f8f9fa');
  // 77인치 TV (벽에 반쯤 묻힘): 벽 홈 + 얇게 튀어나온 화면
  box(5.8, 3.54, 7.6, 3.55, 0.68, 1.78, '#d6d0c4');
  const tv = box(5.845, 3.54, 7.555, 3.575, 0.72, 1.74, 0, { mat: L('#1f2937') });
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.67, 0.96), new THREE.MeshBasicMaterial({ color: '#111827' })); tvScreen.position.set(6.7, 1.23, 3.577); floorG.add(tvScreen);
  // 스탠드 에어컨 (흰색): TV장과 폴딩도어 사이, 거실 대각선을 본다
  {
    const ac = new THREE.Group(); ac.position.set(8.1, 0, 3.82); ac.rotation.y = -Math.PI / 4; floorG.add(ac);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.82, 0.3), L('#f8f9fa')); body.position.y = 0.91; body.castShadow = true; ac.add(body);
    [1.5, 1.1].forEach(y => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 24), L('#dee2e6')); r.rotation.x = Math.PI / 2; r.position.set(0, y, 0.151); ac.add(r); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.022, 20), L('#adb5bd')); c.rotation.x = Math.PI / 2; c.position.set(0, y, 0.152); ac.add(c); });
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.04), new THREE.MeshBasicMaterial({ color: '#4dabf7' })); d.position.set(0, 0.8, 0.152); ac.add(d);
    solids.push([7.9, 3.62, 8.3, 4.02]);
  }
  // 공기청정기 (브론즈, 원통형): TV장 왼편
  {
    const pc = new THREE.Group(); pc.position.set(5.3, 0, 3.8); floorG.add(pc);
    const add = (geo, c, y) => { const m = new THREE.Mesh(geo, L(c)); m.position.y = y; m.castShadow = true; pc.add(m); };
    add(new THREE.CylinderGeometry(0.16, 0.17, 0.62, 28), '#a8794f', 0.31);   // 아래 몸통
    add(new THREE.CylinderGeometry(0.162, 0.162, 0.05, 28), '#d9c3a5', 0.645);
    add(new THREE.CylinderGeometry(0.16, 0.16, 0.36, 28), '#b58a5f', 0.85);   // 위 몸통
    add(new THREE.CylinderGeometry(0.13, 0.16, 0.04, 28), '#5c4632', 1.05);
    for (let i = 0; i < 6; i++) add(new THREE.TorusGeometry(0.168, 0.004, 4, 28).rotateX(Math.PI / 2), '#8a5f3a', 0.08 + i * 0.09);   // 흡입구 줄
    solids.push([5.12, 3.62, 5.48, 3.98]);
  }
  floorRect(5.6, 4.25, 7.8, 5.65, L('#ffd6e7'), 0.006);
  floorRect(5.75, 4.4, 7.65, 5.5, L('#ffe9f2'), 0.008);
  // 소파: 베이지 2.5인용, 오른쪽 끝이 베란다(폴딩도어) 선까지 붙는다
  {
    const SX0 = 6.3, SX1 = 8.56, sb = '#e3d3b6', sc = '#efe3cc';
    furn(SX0, 5.95, SX1, 6.6, 0.38, sb); furn(SX0, 6.6, SX1, 6.88, 0.86, '#d8c6a5');
    furn(SX0, 5.95, SX0 + 0.2, 6.88, 0.6, '#d8c6a5'); furn(SX1 - 0.2, 5.95, SX1, 6.88, 0.6, '#d8c6a5');   // 팔걸이
    const w = (SX1 - SX0 - 0.42) / 2;
    [0, 1].forEach(i => { const a = SX0 + 0.2 + 0.01 + i * w; box(a, 5.98, a + w - 0.02, 6.6, 0.38, 0.49, sc, { cast: true }); box(a, 6.42, a + w - 0.02, 6.62, 0.49, 0.84, sc, { cast: true }); });   // 방석·등쿠션
  }
  // 냉장고: 아기 방과 욕실 사이, 문이 주방(남쪽)을 본다 (양문형)
  furn(2.64, 2.1, 3.6, 2.82, 1.85, '#dfe3e8');
  box(3.115, 2.82, 3.125, 2.84, 0.05, 1.82, '#aab1bb');                                   // 가운데 틈
  [3.06, 3.18].forEach(x => box(x - 0.012, 2.84, x + 0.012, 2.87, 0.8, 1.35, '#9ca3af'));   // 손잡이
  box(2.72, 2.84, 2.92, 2.845, 1.2, 1.4, 0, { mat: L('#1f2937') });                       // 디스플레이
  // 화장대: 냉장고 왼편(동쪽)과 욕실 문 사이, 안방(동쪽)을 본다. 의자 없음, 위 수납 · 가운데 거울 · 아래 수납
  {
    const vw = '#f7f1e8';
    furn(3.62, 1.96, 4.04, 2.82, 0.8, vw);                                                 // 아래 수납
    box(4.04, 2.0, 4.055, 2.38, 0.06, 0.76, '#ece3d4'); box(4.04, 2.40, 4.055, 2.78, 0.06, 0.76, '#ece3d4');   // 아래 문 두 짝
    [2.34, 2.44].forEach(z => box(4.055, z - 0.012, 4.07, z + 0.012, 0.5, 0.62, '#b8a78f'));
    box(3.62, 1.96, 4.06, 2.82, 0.8, 0.83, '#e2d6c4');                                     // 상판
    box(3.62, 1.96, 3.68, 2.82, 0.83, 2.1, 0, { mat: L(vw) });                              // 뒤판
    box(3.68, 2.06, 3.695, 2.72, 0.95, 1.55, 0, { mat: L('#d4ecf7') });                      // 거울
    box(3.62, 1.96, 3.94, 2.82, 1.62, 2.1, vw, { cast: true });                             // 위 수납
    box(3.94, 2.0, 3.955, 2.38, 1.65, 2.07, '#ece3d4'); box(3.94, 2.40, 3.955, 2.78, 1.65, 2.07, '#ece3d4');
    [['#ffc9de', 2.2], ['#c5f6fa', 2.32], ['#ffe8a3', 2.6]].forEach(([c, z], i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12 + i * 0.03, 12), L(c)); b.position.set(3.8, 0.89 + i * 0.015, z); floorG.add(b); });
  }
  // 주방 (현관에서 오른쪽): 냉장고가 있던 자리부터 ㄱ자 싱크대 · 식탁
  furn(2.68, 4.45, 3.28, 6.36, 0.85, '#fdf6ec'); box(2.68, 4.45, 3.3, 6.36, 0.85, 0.89, '#6b7280');
  // 얼음정수기 (베이지, 냉장고가 있던 자리 위)
  furn(2.74, 4.55, 3.12, 4.95, 1.38, '#e9dcc3', { y0: 0.89 });
  box(3.12, 4.68, 3.15, 4.82, 1.02, 1.16, '#6b5d4b');                                      // 물 나오는 곳
  box(3.06, 4.62, 3.2, 4.88, 0.89, 0.92, '#cbbd9f');                                       // 물받이
  box(3.12, 4.6, 3.125, 4.9, 1.24, 1.32, 0, { mat: L('#3f3a33') });                        // 버튼판
  // 수전 (예전 가스레인지 자리)
  box(2.8, 5.45, 3.2, 6.05, 0.86, 0.9, '#d1d5db');
  box(2.73, 5.72, 2.79, 5.78, 0.89, 1.18, '#adb5bd'); box(2.73, 5.72, 2.98, 5.78, 1.14, 1.18, '#adb5bd');
  // 남쪽 싱크대: 소파 옆 끝에 3구 인덕션 + 아래 식기세척기
  furn(2.68, 6.36, 4.45, 6.9, 0.85, '#fdf6ec'); box(2.68, 6.34, 4.45, 6.9, 0.85, 0.89, '#6b7280');
  box(3.68, 6.4, 4.38, 6.86, 0.89, 0.905, '#111827');
  [[3.86, 6.54, 0.1], [4.2, 6.54, 0.1], [4.03, 6.74, 0.08]].forEach(([x, z, r]) => { const b = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 24), L('#ff8a65')); b.rotation.x = Math.PI / 2; b.position.set(x, 0.908, z); floorG.add(b); });
  box(3.68, 6.33, 4.38, 6.36, 0.08, 0.8, '#d9dde2');                                       // 식기세척기 문
  box(3.75, 6.31, 4.31, 6.33, 0.72, 0.75, '#9ca3af');
  // 싱크대 끝과 소파 사이 벽: 가로로 길고, 세로(두께)는 싱크대 깊이와 같다 + 그 앞(북쪽)으로 흰 아일랜드 식탁
  { const kw = wall(4.45, 6.66, 5.4, 6.66, { h: WALL_H, t: 0.6, noFade: true });   // 시야를 가리지 않게 투명, 테두리만 보인다
    kw.material = L('#fbf6ee', { transparent: true, opacity: 0.22, depthWrite: false }); kw.castShadow = false;
    kw.add(new THREE.LineSegments(new THREE.EdgesGeometry(kw.geometry), new THREE.LineBasicMaterial({ color: '#c9bfae' }))); }
  furn(4.66, 4.66, 5.2, 6.36, 0.88, '#ffffff'); box(4.6, 4.6, 5.26, 6.36, 0.88, 0.92, '#f8f9fa', { cast: true });   // 북쪽 끝은 TV장과 사이에 지나갈 틈을 남김
  [5.0, 5.5, 6.0].forEach(z => { furn(4.24, z - 0.15, 4.54, z + 0.15, 0.6, '#ffffff', { solid: false }); box(4.32, z - 0.07, 4.46, z + 0.07, 0, 0.58, '#ced4da'); });   // 의자(스툴)
  // 광파오븐: ㄱ자로 꺾이는 모서리 위, 문이 수전(북쪽)을 본다
  furn(2.74, 6.42, 3.26, 6.86, 1.24, '#1c1d21', { y0: 0.89 });
  box(2.78, 6.405, 3.08, 6.42, 0.95, 1.2, 0, { mat: L('#34383f') });                        // 유리 문
  box(3.1, 6.405, 3.22, 6.42, 0.95, 1.2, 0, { mat: L('#3f444c') });                         // 조작부
  box(3.13, 6.4, 3.19, 6.405, 1.12, 1.16, 0, { mat: new THREE.MeshBasicMaterial({ color: '#7dd3fc' }) });
  box(2.8, 6.39, 3.06, 6.405, 1.17, 1.19, '#c3c8cf');                                       // 손잡이
  // 유나 방 (침실 A)
  furn(0.8, 0.12, 2.5, 1.02, 0.32, '#fff0f6'); furn(2.37, 0.12, 2.5, 1.02, 0.62, '#f8b4d0'); box(0.83, 0.17, 1.95, 0.97, 0.32, 0.38, '#ffc2dc', { cast: true }); box(2.05, 0.24, 2.32, 0.9, 0.32, 0.42, '#ffffff');
  furn(0.12, 2.4, 1.6, 2.78, 0.9, '#ffe8a3'); [['#74c0fc', 0.4], ['#ff8787', 0.85], ['#69db7c', 1.3]].forEach(([c, x]) => box(x - 0.1, 2.46, x + 0.1, 2.7, 0.9, 1.08, c, { cast: true }));
  // 침실 B: 창 앞 현관 쪽(북쪽 벽)에 책꽂이 달린 컴퓨터 책상
  {
    const dk = '#e8d5b5', sh = '#dcc6a0';
    furn(-1.52, 4.46, 0.15, 5.16, 0.72, dk);
    box(-1.52, 4.44, 0.15, 4.5, 0.72, 1.75, sh); box(-1.52, 4.46, -1.48, 4.78, 0.72, 1.75, sh); box(0.11, 4.46, 0.15, 4.78, 0.72, 1.75, sh);   // 책꽂이 뒤판·옆판
    box(-1.52, 4.46, 0.15, 4.78, 1.71, 1.75, sh, { cast: true }); box(-1.52, 4.46, 0.15, 4.78, 1.2, 1.23, sh);                               // 위판·선반
    const bc = ['#ff8787', '#74c0fc', '#ffd43b', '#69db7c', '#b197fc', '#ffa94d', '#63e6be', '#f783ac'];
    for (let i = 0, x = -1.44; x < 0.05; i++) { const w = 0.05 + (i * 37 % 5) * 0.012, h = 0.2 + (i * 53 % 4) * 0.03; box(x, 4.52, x + w, 4.74, 1.23, 1.23 + h, bc[i % bc.length]); x += w + 0.012; }
    box(-0.9, 4.86, -0.3, 4.89, 0.84, 1.2, 0, { mat: L('#1f2937') }); box(-0.63, 4.88, -0.57, 4.94, 0.72, 0.84, '#4b5563');   // 모니터
    box(-0.82, 4.98, -0.4, 5.08, 0.72, 0.735, '#e9ecef');                                                                       // 키보드
    furn(-0.8, 5.28, -0.4, 5.64, 0.45, '#adb5bd', { solid: false }); box(-0.8, 5.58, -0.4, 5.64, 0.45, 0.95, '#868e96');      // 의자
  }
  // 창 앞 반대쪽(남쪽 벽): 검정 스타일러, 문이 현관(북쪽)을 본다
  furn(-1.52, 6.3, -0.9, 6.9, 1.9, '#16181c');
  box(-1.49, 6.285, -0.93, 6.3, 0.08, 1.84, 0, { mat: L('#2a2e35') });
  box(-1.0, 6.27, -0.975, 6.285, 0.75, 1.35, '#9ca3af');
  box(-1.4, 6.282, -1.2, 6.285, 1.62, 1.7, 0, { mat: new THREE.MeshBasicMaterial({ color: '#e5e7eb' }) });
  // 문 열고 들어온 앞쪽 ㄱ자 공간(동쪽 벽 + 남쪽 벽): 위는 옷걸이, 아래는 서랍
  {
    const cw = '#f3ead9', dr = '#ebe0cc', hd = '#b8a78f';
    furn(2.0, 5.25, 2.55, 6.9, 0.7, cw); furn(0.9, 6.35, 2.0, 6.9, 0.7, cw);
    [[5.3, 5.95], [6.0, 6.65]].forEach(([a, b]) => [0.06, 0.38].forEach(y => { box(1.985, a, 2.0, b, y, y + 0.28, dr); box(1.97, (a + b) / 2 - 0.06, 1.985, (a + b) / 2 + 0.06, y + 0.12, y + 0.16, hd); }));
    [[0.95, 1.45], [1.5, 1.95]].forEach(([a, b]) => [0.06, 0.38].forEach(y => { box(a, 6.335, b, 6.35, y, y + 0.28, dr); box((a + b) / 2 - 0.06, 6.32, (a + b) / 2 + 0.06, 6.335, y + 0.12, y + 0.16, hd); }));
    box(2.0, 5.25, 2.55, 5.29, 0.7, 1.98, cw); box(0.9, 6.35, 0.94, 6.9, 0.7, 1.98, cw);                                  // 옆 기둥
    box(2.0, 5.25, 2.57, 6.9, 1.95, 1.99, cw, { cast: true }); box(0.9, 6.35, 2.0, 6.92, 1.95, 1.99, cw, { cast: true });  // 위 선반
    box(2.26, 5.29, 2.29, 6.62, 1.82, 1.85, '#adb5bd'); box(0.94, 6.61, 2.29, 6.64, 1.82, 1.85, '#adb5bd');             // 봉
    const cc = ['#ffc9de', '#a5d8ff', '#ffe066', '#b2f2bb', '#d0bfff', '#ffd8a8', '#99e9f2'];
    for (let i = 0, z = 5.4; z < 6.45; i++, z += 0.17) box(2.06, z - 0.03, 2.5, z + 0.03, 1.08 + (i % 3) * 0.08, 1.8, cc[i % cc.length], { cast: true });
    for (let i = 0, x = 1.02; x < 1.95; i++, x += 0.17) box(x - 0.03, 6.4, x + 0.03, 6.86, 1.1 + (i % 3) * 0.08, 1.8, cc[(i + 3) % cc.length], { cast: true });
  }
  floorRect(-0.6, 5.6, 0.8, 6.25, L('#d0ebff'), 0.006);
  // 안방: 침대 머리가 거실 TV 쪽(남쪽 벽), 반대편 북쪽 벽은 미닫이문 4짝 붙박이장
  furn(5.85, 1.3, 7.75, 3.3, 0.36, '#f4f1ea'); furn(5.8, 3.28, 7.8, 3.42, 0.95, '#c9ada7');
  box(5.9, 1.33, 7.7, 2.6, 0.36, 0.43, '#b8d8be', { cast: true });
  [6.35, 7.25].forEach(x => box(x - 0.3, 2.75, x + 0.3, 3.1, 0.36, 0.47, '#ffffff'));
  box(4.95, 0.06, 8.55, 0.62, 0, WALL_H, '#f3ead9', { solid: true });
  for (let i = 0; i < 4; i++) {
    const x0 = 4.95 + i * 0.9, z0 = i % 2 ? 0.62 : 0.65;
    box(x0 + 0.01, z0, x0 + 0.89, z0 + 0.03, 0.04, WALL_H - 0.06, i % 2 ? '#f6efe3' : '#fbf6ee');
    const hx = i % 2 ? x0 + 0.08 : x0 + 0.82; box(hx - 0.012, z0 + 0.03, hx + 0.012, z0 + 0.045, 0.85, 1.25, '#c8b89d');
  }
  // 욕실: 욕조 · 세면대 · 변기
  furn(3.33, 0.1, 4.8, 0.78, 0.5, '#ffffff'); box(3.4, 0.17, 4.73, 0.71, 0.4, 0.46, '#a5d8ff');
  furn(3.33, 0.95, 3.72, 1.32, 0.78, '#ffffff'); furn(3.33, 1.42, 3.8, 1.8, 0.4, '#ffffff'); box(3.33, 1.44, 3.48, 1.78, 0.4, 0.78, '#ffffff');
  // 베란다 (확장형): 화분 · 작은 탁자
  const plant = (x, z) => { box(x - 0.14, z - 0.14, x + 0.14, z + 0.14, 0, 0.28, '#e9967a', { solid: true, cast: true }); [[0, 0.55, 0.22], [0.1, 0.78, 0.16], [-0.08, 0.92, 0.13]].forEach(([dx, y, r]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), L('#51cf66')); s.position.set(x + dx, y, z); s.castShadow = true; floorG.add(s); }); };
  plant(9.75, 5.55); plant(8.95, 0.35);
  {
    const cw = '#f6f1e9', dr = '#ece4d6', X0 = 8.78, X1 = 10.0, Z0 = 6.32, Z1 = 6.92;
    furn(X0, Z0, X1, Z1, 0.85, cw);                                                              // 아래 수납
    box(X0, Z0 - 0.02, X1, Z0, 0.82, 0.85, '#e2d6c4');
    for (let i = 0; i < 3; i++) { const a = X0 + 0.02 + i * 0.4; box(a, Z0 - 0.015, a + 0.38, Z0, 0.06, 0.8, dr); box(a + 0.17, Z0 - 0.03, a + 0.21, Z0 - 0.015, 0.68, 0.72, '#b8a78f'); }
    box(X0, Z1 - 0.04, X1, Z1, 0.85, 1.5, cw);                                                  // 가운데 뒤판
    box(X0, Z0, X0 + 0.03, Z1, 0.85, 1.5, cw); box(X1 - 0.03, Z0, X1, Z1, 0.85, 1.5, cw);        // 가운데 옆판
    box(X0 + 0.05, Z0 - 0.12, X1 - 0.05, Z1 - 0.06, 0.86, 0.89, '#ddd3c3');                      // 앞으로 당겨 쓰는 선반
    [X0 + 0.06, X1 - 0.06].forEach(x => box(x - 0.012, Z0 - 0.12, x + 0.012, Z1 - 0.06, 0.88, 0.9, '#adb5bd'));   // 레일
    // 커피머신 + 컵
    box(9.2, 6.4, 9.55, 6.78, 0.89, 1.27, '#2f3238', { cast: true }); box(9.24, 6.38, 9.51, 6.4, 1.08, 1.14, '#5b616b');
    box(9.3, 6.36, 9.45, 6.44, 0.89, 0.91, '#868e96');
    { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.07, 14), L('#ffffff')); cup.position.set(9.375, 0.945, 6.42); floorG.add(cup); }
    box(9.7, 6.5, 9.88, 6.8, 0.89, 1.0, '#c9a27e');                                              // 캡슐 통
    box(X0, Z0 + 0.12, X1, Z1, 1.5, 2.15, cw, { cast: true });                                    // 위 수납
    for (let i = 0; i < 3; i++) { const a = X0 + 0.02 + i * 0.4; box(a, Z0 + 0.105, a + 0.38, Z0 + 0.12, 1.53, 2.12, dr); box(a + 0.17, Z0 + 0.09, a + 0.21, Z0 + 0.105, 1.56, 1.6, '#b8a78f'); }
  }
  {
    furn(9.22, 0.07, 9.98, 0.82, 1.95, '#ece7df');
    box(9.24, 0.82, 9.96, 0.835, 0.92, 1.12, 0, { mat: L('#2b2f36') });                     // 가운데 조작부
    box(9.5, 0.835, 9.7, 0.84, 0.98, 1.06, 0, { mat: new THREE.MeshBasicMaterial({ color: '#7dd3fc' }) });
    [0.5, 1.5].forEach(y => {                                                               // 아래 세탁기 · 위 건조기
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 28), L('#c3c8cf')); ring.rotation.x = Math.PI / 2; ring.position.set(9.6, y, 0.835); floorG.add(ring);
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.035, 28), L('#4b5563')); gl.rotation.x = Math.PI / 2; gl.position.set(9.6, y, 0.84); floorG.add(gl);
    });
  }
  furn(9.35, 1.6, 9.9, 2.15, 0.5, '#ffffff');
  // 폴딩도어 (거실 ↔ 베란다, 접어서 열어 둔 모습): 네 짝이 지그재그로 북쪽에 모여 있다
  {
    box(8.56, 3.54, 8.68, 6.9, 2.1, WALL_H, '#ffffff'); box(8.59, 3.54, 8.65, 6.9, 0, 0.012, '#d1d5db');
    let px = 8.62, pz = 3.6; const w = 0.8;
    for (let i = 0; i < 4; i++) {
      const a = (i % 2 ? -1 : 1) * 1.2, dx = Math.sin(a) * w, dz = Math.cos(a) * w * 0.28 + 0.06;
      const p = glassPanel(w, 2.08, floorG); p.position.set(px + dx / 2, 0, pz + dz / 2); p.rotation.y = Math.atan2(dx, dz) - Math.PI / 2 + Math.PI;
      px += dx; pz += dz;
    }
    solids.push([8.3, 3.5, 8.95, 4.15]);
  }

  // ── 장난감 (거실 러그) ──
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), new THREE.MeshLambertMaterial({ map: canvasTex(128, 64, (c, w, h) => { ['#ff6b6b', '#ffd43b', '#4dabf7', '#69db7c'].forEach((col, i) => { c.fillStyle = col; c.fillRect(i * w / 4, 0, w / 4, h); }); }) }));
  ball.position.set(6.2, 0.16, 5.0); ball.castShadow = true; floorG.add(ball);
  const teddy = new THREE.Group(); floorG.add(teddy); teddy.position.set(7.35, 0, 4.75);
  { const br = L('#c68b59'), cr = L('#f0d2a8'); const sp = (r, x, y, z, m, s) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); o.position.set(x, y, z); o.castShadow = true; if (s) o.scale.set(...s); teddy.add(o); };
    sp(0.16, 0, 0.17, 0, br, [1, 1.05, 0.9]); sp(0.13, 0, 0.42, 0, br); sp(0.05, -0.1, 0.53, 0, br); sp(0.05, 0.1, 0.53, 0, br); sp(0.06, 0, 0.39, 0.1, cr, [1, 0.8, 0.8]);
    sp(0.018, -0.045, 0.45, 0.115, L('#1f2937')); sp(0.018, 0.045, 0.45, 0.115, L('#1f2937')); sp(0.02, 0, 0.41, 0.155, L('#1f2937'));
    sp(0.06, -0.17, 0.2, 0.05, br); sp(0.06, 0.17, 0.2, 0.05, br); sp(0.07, -0.09, 0.05, 0.14, br); sp(0.07, 0.09, 0.05, 0.14, br); }
  const blocks = new THREE.Group(); floorG.add(blocks); blocks.position.set(6.0, 0, 4.55);
  const blockCols = ['#ff8787', '#ffd43b', '#74c0fc', '#69db7c', '#b197fc'];
  const blockMeshes = blockCols.map((c, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), L(c)); b.castShadow = true; b.position.set(0, 0.1 + i * 0.2, 0); b.rotation.y = i * 0.5; b.visible = i < 2; blocks.add(b); return b; });

  // ── 복도 (복도식 아파트, 서쪽이 바깥). 현관 오른쪽 방(침실 B)이 복도 자리까지 넓혀져 있어 복도는 거기서 끝나고(끝집 1404호),
  //    현관문을 나와 오른쪽(북쪽)으로 옆집(1403호)을 지나 중앙 복도에서 오른쪽으로 꺾으면 엘리베이터 대기 공간, 가장 먼(북쪽) 벽에 엘리베이터 두 대 ──
  const corr = new THREE.MeshLambertMaterial({ map: tileTex('#cfd4da', '#c6ccd3', 'rgba(110,118,128,0.35)') });
  floorRect(-1.6, END_Z, 0, 4.38, corr, 0, floorG, 0.8);
  const hallTile = new THREE.MeshLambertMaterial({ map: tileTex('#f1ece3', '#e8e1d6', 'rgba(150,140,125,0.45)') });
  floorRect(0, LZ0, LX1, HALL_Z, hallTile, 0, floorG, 0.8);
  box(-1.72, END_Z - 0.12, 0, 4.38, -0.3, -0.001, '#b8bec6');                       // 복도 바닥판
  // 위층 바닥판(천장)·위아래층 건물 벽: 집 안을 내려다볼 때는 가려서 숨긴다 (outerG)
  const outerG = new THREE.Group(); floorG.add(outerG);
  box(-1.72, END_Z - 0.12, 0.05, 4.38, 2.4, 2.56, '#e8ebee', { parent: outerG });
  box(0, LZ0, LX1, HALL_Z, 2.4, 2.56, '#f3f0ea', { parent: outerG });                      // 대기 공간 천장
  [[HALL_Z, 4.38], [END_Z - 0.12, LZ0]].forEach(([a, b]) => { box(0.02, a, 0.12, b, -12, -0.3, '#f1e9dc', { parent: outerG }); box(0.02, a, 0.12, b, 2.56, 9, '#f1e9dc', { parent: outerG }); });
  box(-1.66, 4.32, -1.54, 7.02, -12, -0.001, '#f1e9dc', { parent: outerG }); box(-1.66, 4.32, -1.54, 7.02, 2.4, 9, '#f1e9dc', { parent: outerG });
  // 난간: 콘크리트(시멘트) 벽
  box(-1.74, END_Z - 0.12, -1.5, 4.38, 0, 1.1, '#cdc8bf', { cast: true });
  box(-1.78, END_Z - 0.12, -1.46, 4.38, 1.1, 1.16, '#bdb7ad');
  box(-1.75, END_Z - 0.12, -1.49, 4.38, 0, 0.08, '#b5afa5');
  solids.push([-1.9, END_Z - 0.4, -1.5, 4.38]);
  wall(-1.6, END_Z, 0.1, END_Z, { h: 2.4, noFade: true, color: '#f1e9dc' });      // 복도 북쪽 끝
  // 옆집 1403호
  wall(0, HALL_Z, 0, -4.04, { h: 2.4 }); wall(0, -3.14, 0, 0, { h: 2.4 }); wall(0, -4.04, 0, -3.14, { y0: 2.05, h: 2.4 });
  box(-0.03, -4.04, 0.03, -3.14, 0, 2.05, '#8d9199'); { const k = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), L('#d1d5db')); k.position.set(-0.06, 0.95, -3.24); floorG.add(k); }
  solids.push([0.06, HALL_Z + 0.06, 10.4, -0.06]);
  const winBars = (z0, z1, see, y0 = 1.0, y1 = 1.9) => { if (!see) box(-0.07, z0, -0.02, z1, y0, y1, 0, { mat: L('#bcd9ea') }); for (let z = z0; z <= z1 + 0.01; z += 0.16) box(-0.09, z - 0.012, -0.06, z + 0.012, y0, y1, '#9ca3af'); box(-0.1, z0 - 0.04, -0.02, z1 + 0.04, y0 - 0.04, y0, '#e5e7eb'); };
  winBars(0.35, 2.55, true, 0.6, 2.05); winBars(-2.4, -1.2); winBars(-6.2, -5.0);
  const plate = (txt, z) => { const m = labelMesh(txt, 0.34, 0.16, { bg: '#374151', fg: '#ffffff' }); m.rotation.y = -Math.PI / 2; m.position.set(-0.07, 1.7, z); floorG.add(m); };
  plate(`${HOME}04`, 2.9); plate(`${HOME}03`, -2.9);
  box(-0.22, -6.6, -0.06, -6.4, 0, 0.5, '#e03131', { solid: true, cast: true });   // 소화기
  // 중앙 복도 건너편 1402호 (엘리베이터 대기 공간 북쪽)
  wall(0, LZ0, 0, -12.5, { h: 2.4 }); wall(0, -13.4, 0, END_Z, { h: 2.4 }); wall(0, -13.4, 0, -12.5, { y0: 2.05, h: 2.4 });
  box(-0.03, -13.4, 0.03, -12.5, 0, 2.05, '#8d9199'); { const k = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), L('#d1d5db')); k.position.set(-0.06, 0.95, -12.6); floorG.add(k); }
  plate(`${HOME}02`, -12.0); winBars(-11.6, -10.6);
  solids.push([0.06, END_Z - 0.4, 10.4, LZ0 - 1.8]);
  // ── 엘리베이터 대기 공간 (복도에서 오른쪽(동쪽)으로 꺾어 들어감) ──
  const HW = '#e9e4da';
  wall(0, HALL_Z, LX1, HALL_Z, { h: 2.4, t: 0.16, color: HW, noFade: true });                 // 남쪽 벽 (옆집과 사이)
  wall(LX1, LZ0, LX1, HALL_Z, { h: 2.4, t: 0.16, color: HW });                                // 안쪽 끝 벽
  solids.push([LX1, LZ0 - 2, 10.4, HALL_Z]);
  box(LX1 - 0.3, -7.6, LX1 - 0.08, -7.2, 0, 0.9, '#a5d8a0', { solid: true, cast: true });     // 화분 받침
  { const s = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), L('#51cf66')); s.position.set(LX1 - 0.19, 1.15, -7.4); floorG.add(s); }
  // 가장 먼(북쪽) 벽: 엘리베이터 두 대 (늘 보임 = coreG)
  [[0, EX1 - 0.5], [EX1 + 0.5, EX2 - 0.5], [EX2 + 0.5, LX1]].forEach(([a, b]) => wall(a, LZ0, b, LZ0, { h: 2.4, t: 0.16, color: HW, parent: coreG, noFade: true }));
  [EX1, EX2].forEach(xc => { wall(xc - 0.5, LZ0, xc + 0.5, LZ0, { y0: 2.08, h: 2.4, t: 0.16, color: HW, parent: coreG, noFade: true }); [-1, 1].forEach(k => box(xc + k * 0.5 - 0.04, LZ0 - 0.1, xc + k * 0.5 + 0.04, LZ0 + 0.1, 0, 2.1, '#9aa1ab', { parent: coreG })); box(xc - 0.54, LZ0 - 0.1, xc + 0.54, LZ0 + 0.1, 2.08, 2.14, '#9aa1ab', { parent: coreG }); });
  const floorSign = { mesh: null, set(n) { if (this.mesh) { coreG.remove(this.mesh); } const m = labelMesh(`${n}F`, 0.5, 0.28, { bg: '#1c7ed6', fg: '#ffffff' }); m.position.set(BTN_X, 1.85, LZ0 + 0.09); coreG.add(m); this.mesh = m; } };
  floorSign.set(HOME);
  // 부르는 버튼 (두 엘리베이터 사이, 아이 손 높이)
  box(BTN_X - 0.09, LZ0 + 0.07, BTN_X + 0.09, LZ0 + 0.11, 0.82, 1.2, '#d1d5db', { parent: coreG });
  const callMat = new THREE.MeshLambertMaterial({ color: '#f8f9fa', emissive: '#000000' });
  const callBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 20), callMat); callBtn.rotation.x = Math.PI / 2; callBtn.position.set(BTN_X, 1.0, LZ0 + 0.12); coreG.add(callBtn);
  const callHit = box(BTN_X - 0.3, LZ0 + 0.05, BTN_X + 0.3, LZ0 + 0.3, 0.6, 1.5, 0, { parent: coreG, mat: new THREE.MeshBasicMaterial({ visible: false }) });
  // 엘리베이터 두 대 (문은 남쪽, 칸은 북쪽)
  const steel = L('#c9ced6'), carWall = L('#e7e2d6');
  const elevs = [EX1, EX2].map(xc => {
    const g = new THREE.Group(); coreG.add(g);
    const leaves = [-1, 1].map(k => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.08, 0.05), steel); m.position.set(xc + k * 0.25, 1.04, LZ0); g.add(m); return m; });
    const disp = makeDisplay();
    const dm = new THREE.MeshBasicMaterial({ map: disp.tex });
    const out = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), dm); out.position.set(xc, 2.25, LZ0 + 0.09); g.add(out);
    const inn = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), dm); inn.rotation.y = Math.PI; inn.position.set(xc, 2.2, LZ0 - 0.1); g.add(inn);
    // 칸 안
    const Z = LZ0;
    box(xc - 0.75, Z - 1.64, xc + 0.75, Z - 0.06, -0.02, 0, '#6b7280', { parent: g });
    box(xc - 0.8, Z - 1.72, xc + 0.8, Z - 1.64, 0, 2.35, 0, { parent: g, mat: carWall });
    box(xc - 0.8, Z - 1.64, xc - 0.75, Z - 0.06, 0, 2.35, 0, { parent: g, mat: carWall }); box(xc + 0.75, Z - 1.64, xc + 0.8, Z - 0.06, 0, 2.35, 0, { parent: g, mat: carWall });
    box(xc - 0.8, Z - 1.72, xc + 0.8, Z - 0.06, 2.35, 2.4, '#fffdf5', { parent: g });
    box(xc - 0.55, Z - 1.64, xc + 0.55, Z - 1.62, 0.9, 2.0, 0, { parent: g, mat: L('#cfe3ee') });   // 거울
    box(xc - 0.7, Z - 1.6, xc + 0.7, Z - 1.56, 0.85, 0.89, '#9aa1ab', { parent: g });              // 손잡이
    box(xc + 0.725, Z - 0.5, xc + 0.75, Z - 0.3, 0.8, 1.5, '#aab1bb', { parent: g });              // 버튼판
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), L('#fff3bf')); b.position.set(xc + 0.72, 0.9 + Math.floor(i / 2) * 0.16, Z - 0.44 + (i % 2) * 0.08); g.add(b); }
    solids.push([xc - 0.85, Z - 1.8, xc - 0.75, Z], [xc + 0.75, Z - 1.8, xc + 0.85, Z], [xc - 0.85, Z - 1.85, xc + 0.85, Z - 1.64]);
    return { xc, leaves, disp, door: 0 };
  });
  const carLight = new THREE.PointLight('#fff4d6', 0.9, 4); carLight.position.set(EX1, 2.1, LZ0 - 0.8); coreG.add(carLight);

  // ── 1층 (도착했을 때만 보임): 엘리베이터에서 내리면 동서로 긴 복도, 양쪽 끝에 밖으로 내려가는 계단, 바깥 마당 ──
  const solids1 = [], trees1 = [];
  const upper1 = [];   // 위에서 내려다볼 때 가리는 천장·위층·벽 윗부분 (유나가 건물 안·근처에 있으면 숨김)
  const b1 = (x0, z0, x1, z1, y0, y1, color, o = {}) => { const m = box(x0, z0, x1, z1, y0, y1, color, { ...o, parent: lobbyG }); if (o.solid1) solids1.push([x0, z0, x1, z1]); return m; };
  const W1 = '#f5efe4', FAC = '#efe6d8';
  floorRect(F1X0, LZ0, F1X1, F1Z1, new THREE.MeshLambertMaterial({ map: tileTex('#fbf7ef', '#f3ecdf', 'rgba(170,150,120,0.4)') }), 0.001, lobbyG, 1.0);
  b1(F1X0 - 0.1, LZ0 - 2.7, F1X1 + 0.1, F1Z1 + 0.1, -DROP, 0, '#d6d0c6');                 // 바닥판 (밖에서 보면 기단)
  // 북쪽 벽 (엘리베이터 문이 있는 가운데는 coreG)
  b1(F1X0, LZ0 - 0.08, 0, LZ0 + 0.08, 0, 2.4, W1); b1(LX1, LZ0 - 0.08, F1X1, LZ0 + 0.08, 0, 2.4, W1);
  solids1.push([F1X0 - 0.2, LZ0 - 3, F1X1 + 0.2, LZ0 + 0.05]);
  b1(-2.3, LZ0 + 0.08, -0.7, LZ0 + 0.42, 0, 1.3, '#cbd5e1', { solid1: true });              // 우편함
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) b1(-2.25 + i * 0.31, LZ0 + 0.42, -2.0 + i * 0.31, LZ0 + 0.44, 0.2 + j * 0.27, 0.42 + j * 0.27, '#94a3b8');
  // 남쪽 벽 + 창
  b1(F1X0, F1Z1 - 0.08, F1X1, F1Z1 + 0.08, 0, 0.9, W1); upper1.push(b1(F1X0, F1Z1 - 0.08, F1X1, F1Z1 + 0.08, 1.9, 2.4, W1));
  upper1.push(b1(F1X0, F1Z1 - 0.02, F1X1, F1Z1 + 0.02, 0.9, 1.9, 0, { mat: L('#d6f0ff', { transparent: true, opacity: 0.3, depthWrite: false }) }));
  for (let x = F1X0; x <= F1X1 + 0.01; x += (F1X1 - F1X0) / 6) upper1.push(b1(x - 0.04, F1Z1 - 0.06, x + 0.04, F1Z1 + 0.06, 0.9, 1.9, '#9aa1ab'));
  solids1.push([F1X0 - 0.2, F1Z1 - 0.05, F1X1 + 0.2, F1Z1 + 0.4]);
  // 양 끝 벽: 계단으로 열린 곳만 뚫림
  [F1X0, F1X1].forEach(x => {
    b1(x - 0.08, LZ0, x + 0.08, SZ0, 0, 2.4, W1); b1(x - 0.08, SZ1, x + 0.08, F1Z1, 0, 2.4, W1); upper1.push(b1(x - 0.08, SZ0, x + 0.08, SZ1, 2.1, 2.4, W1));
    solids1.push([x - 0.1, LZ0, x + 0.1, SZ0], [x - 0.1, SZ1, x + 0.1, F1Z1 + 0.1]);
  });
  { const m = labelMesh('1F', 0.5, 0.28, { bg: '#2f9e44', fg: '#ffffff' }); m.position.set(BTN_X, 1.85, LZ0 + 0.09); lobbyG.add(m); }
  // 천장 (위층 건물 = 420동 전체는 AdventureOutdoor.js 가 그린다)
  upper1.push(b1(F1X0 - 0.1, LZ0 - 2.7, F1X1 + 0.1, F1Z1 + 0.1, 2.4, 2.55, '#f3f0ea'));
  b1(F1X0 - 0.1, LZ0 - 2.7, F1X1 + 0.1, LZ0 - 1.8, 0, 2.55, FAC); b1(F1X0 - 0.1, LZ0 - 1.8, 0.1, LZ0 - 0.08, 0, 2.55, FAC); b1(3.5, LZ0 - 1.8, F1X1 + 0.1, LZ0 - 0.08, 0, 2.55, FAC);
  // 계단 (양쪽 끝, 다섯 칸 내려감) + 콘크리트 옆벽
  [-1, 1].forEach(dir => {
    const x0 = dir < 0 ? F1X0 : F1X1;
    for (let i = 0; i < 5; i++) { const a = x0 + dir * 0.3 * i, b = x0 + dir * 0.3 * (i + 1); b1(Math.min(a, b), SZ0, Math.max(a, b), SZ1, -DROP, -0.18 * (i + 1), i % 2 ? '#d4cec4' : '#ddd7cd'); }
    const xa = Math.min(x0, x0 + dir * ST), xb = Math.max(x0, x0 + dir * ST);
    [[SZ0 - 0.15, SZ0], [SZ1, SZ1 + 0.15]].forEach(([za, zb]) => b1(xa, za, xb, zb, -DROP, 0.75, '#cdc8bf', { cast: true, solid1: true }));
  });
  // 420동 1층 (로비 둘레는 집이라 막힘): 북쪽·남쪽 덩어리 + 동쪽 계단으로 나가는 통로 양옆. 2층부터 꼭대기는 AdventureOutdoor.js
  const f1Mat = L('#efe7da'), f1Win = L('#a9c6db');
  const f1 = (x0, z0, x1, z1) => {
    const m = b1(x0, z0, x1, z1, -DROP, 2.55, 0, { mat: f1Mat, cast: true }); solids1.push([x0, z0, x1, z1]);
    // 1층 집 창 (서쪽·동쪽 벽)
    for (let z = z0 + 1.2; z < z1 - 1.6; z += 3.5) [x0 - 0.02, x1 + 0.02].forEach(x => b1(x - 0.02, z, x + 0.02, z + 1.6, 0.15, 1.65, 0, { mat: f1Win }));
    return m;
  };
  f1(HB.x0, HB.z0, HB.x1, LZ0 - 2.7);
  f1(HB.x0, F1Z1 + 0.1, HB.x1, HB.z1);
  f1(F1X1 + 0.08, LZ0 - 2.7, HB.x1, SZ0 - 0.15); f1(F1X1 + 0.08, SZ1 + 0.15, HB.x1, F1Z1 + 0.1);
  b1(F1X1 + ST, SZ0 - 0.15, HB.x1, SZ1 + 0.15, 2.4, 2.55, 0, { mat: f1Mat });   // 통로 천장
  // 바깥: 1층 둘레 보도 (단지 · 길 · 나무 · 다른 동은 AdventureOutdoor.js 의 buildComplex, 유나의 모험 화면에서만 만든다)
  floorRect(F1X0 - ST - 2.5, LZ0 - 4, F1X1 + ST + 2.5, F1Z1 + 3.2, new THREE.MeshLambertMaterial({ map: tileTex('#e6e0d4', '#ddd6c8', 'rgba(150,140,125,0.4)') }), -DROP + 0.01, lobbyG, 0.8);
  // 벤치 (1층 앞 보도)
  b1(4.0, F1Z1 + 2.2, 5.4, F1Z1 + 2.6, -DROP + 0.4, -DROP + 0.46, '#c08457', { cast: true, solid1: true }); [4.1, 5.2].forEach(x => b1(x, F1Z1 + 2.25, x + 0.1, F1Z1 + 2.55, -DROP, -DROP + 0.4, '#6b7280'));

  // ── 멀리 보이는 동네 (높은 층 느낌) ──
  { const far = new THREE.Group(); floorG.add(far);
    floorRect(-90, -60, 90, 90, L('#b9dba0'), -42, far, 1);
    [[-28, -10, 9, 30], [-40, 14, 10, 22], [-30, 34, 9, 36], [24, -22, 12, 28], [-55, -6, 10, 40], [-24, 60, 9, 26], [40, 30, 10, 34]].forEach(([x, z, w, h]) => box(x - w / 2, z - w / 2, x + w / 2, z + w / 2, -42, -42 + h, '#e9e4dc', { parent: far })); }

  // ── 빛 ──
  const hemi = new THREE.HemisphereLight('#ffffff', '#eadfd2', 1.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff3dd', 1.5); sun.position.set(-8, 18, 8); sun.target.position.set(4, 0, -1); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 15, bottom: -15, near: 1, far: 60 });

  return { scene, sun, hemi, f1Mats: [f1Mat, f1Win], floorG, lobbyG, outerG, upper1, solids, solids1, trees1, fades, taps, doors, gates, shoePairs, ball, teddy, blocks, blockMeshes, tvScreen, tv, callBtn, callMat, callHit, elevs, floorSign };
}

// ─────────────────────────────── 화면 ───────────────────────────────
const HINTS = {
  home: '🏠 가고 싶은 곳을 콕! 밖에 나가려면 현관으로 가요',
  shoes: '🚪 현관문 쪽을 콕! 누르면 신발을 골라요',
  door: '🚪 현관문으로 나가요',
  corridor: '🚶 복도를 따라 가다가 오른쪽으로 꺾으면 엘리베이터예요',
  call: '🔘 엘리베이터 버튼을 콕! 눌러요',
  enter: '🛗 문이 열렸어요! 안으로 들어가요',
  pick: '🔢 몇 층으로 갈까요? 버튼을 콕!',
  lobby: '↔️ 왼쪽이나 오른쪽 계단으로 밖에 나가요',
};

// 운전 스틱 (플레이스테이션 패드 왼쪽 스틱처럼): 동그라미 안 손잡이를 밀면 민 방향·거리만큼 (-1~1), 놓으면 가운데로
// ⏩ 건너뛰기 지도: 길(회색) · 가는 길(분홍) 위로 아빠 차가 슝 지나가는 2.8초
// 킥보드 타기 버튼 그림: 이모지 🛴 는 색을 못 바꿔서, 유나 킥보드(로즈 핑크 · 검은 핸들 · 검은 밀대)를 작은 그림으로
function ScooterIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" style={{ verticalAlign: 'middle', marginRight: '4px' }} aria-hidden="true">
      <path d="M23 26 L25 5" stroke="#26262b" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M21.5 5 H28.5" stroke="#26262b" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M5 23.5 H25" stroke="#e6a2ad" strokeWidth="4" strokeLinecap="round" />
      <path d="M8 22 C7 17 9 14 12 14 H19 C20.5 14 20.5 17 19 17 H12 Z" fill="#e6a2ad" />
      <path d="M12.5 14.6 H18.5" stroke="#26262b" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M9 15 L10 9" stroke="#c9ccd1" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7 9 H13" stroke="#26262b" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="8" cy="26" r="3.6" fill="#26262b" /><circle cx="8" cy="26" r="2" fill="#c9707f" />
      <circle cx="24.5" cy="27" r="2.6" fill="#26262b" /><circle cx="24.5" cy="27" r="1.3" fill="#c9707f" />
    </svg>
  );
}

// 놀이터 흙바닥 그림판: AdventureWalk 가 만든 캔버스(흙 + 손가락으로 판 홈)를 그대로 붙여 손가락으로 그린다
function ChalkBoard({ ck, onClose }) {
  const boxRef = useRef(null);
  useEffect(() => {
    const box = boxRef.current, cv = ck.view; if (!box || !cv) return undefined;
    box.appendChild(cv);
    let id = null;
    const uv = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    const down = (e) => { e.preventDefault(); id = e.pointerId; try { cv.setPointerCapture(id); } catch { /* 무시 */ } ck.down(...uv(e)); };
    const move = (e) => { if (e.pointerId === id) ck.line(...uv(e)); };
    const up = (e) => { if (e.pointerId === id) { id = null; ck.up(); } };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    return () => { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); ck.up(); if (cv.parentNode === box) box.removeChild(cv); };
  }, [ck]);
  const cbtn = { border: 'none', borderRadius: '22px', minHeight: '50px', padding: '0 18px', fontFamily: JUA, fontSize: '1.1rem', cursor: 'pointer', touchAction: 'manipulation', whiteSpace: 'nowrap' };
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'rgba(60,40,20,0.5)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '12px', boxSizing: 'border-box', zIndex: 5 }}>
      <div style={{ fontFamily: JUA, fontSize: '1.35rem', color: '#ffffff', textShadow: '0 2px 4px rgba(0,0,0,0.4)' }}>✋ 흙바닥에 손가락으로 그림을 그려요</div>
      <div ref={boxRef} style={{ width: 'min(100%, calc((100% - 150px) * 1.5), 900px)', aspectRatio: '3 / 2', maxHeight: 'calc(100% - 140px)' }} />
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button onClick={() => ck.clear()} style={{ ...cbtn, background: '#f1f3f5', color: '#495057' }}>🖐️ 흙 고르기</button>
        <button onClick={onClose} style={{ ...cbtn, background: '#40c057', color: '#ffffff' }}>✅ 다 그렸어요</button>
      </div>
    </div>
  );
}

function SkipMap({ data, onDone }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return undefined;
    const { pts, from, i, j, dest } = data;
    const route = [from, ...pts.slice(i)], cum = [0];
    for (let k = 1; k < route.length; k++) cum.push(cum[k - 1] + Math.hypot(route[k][0] - route[k - 1][0], route[k][1] - route[k - 1][1]));
    const sEnd = cum[Math.min(j - i + 1, cum.length - 1)];
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    route.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
    const pad = Math.max(x1 - x0, z1 - z0) * 0.12 + (data.walk ? 18 : 30); x0 -= pad; x1 += pad; z0 -= pad; z1 += pad;
    const roads = data.walk ? COMPLEX.roads.filter(r => !r.tunnel) : [...COMPLEX.roads, ...TRIP.roads].filter(r => !r.tunnel && r.w >= 5);
    let raf = 0, done = false; const t0 = performance.now(), DUR = data.walk ? 2000 : 2800;
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sc = Math.min((W - 40) / (x1 - x0), (H - 110) / (z1 - z0)), ox = (W - (x1 - x0) * sc) / 2, oy = 80 + (H - 110 - (z1 - z0) * sc) / 2;
      const P = ([x, z]) => [ox + (x - x0) * sc, oy + (z - z0) * sc];
      c.fillStyle = '#e9f5db'; c.fillRect(0, 0, W, H);
      c.lineCap = 'round'; c.lineJoin = 'round';
      roads.forEach(r => { c.strokeStyle = r.w >= 10 ? '#adb5bd' : '#ced4da'; c.lineWidth = Math.max(2, r.w * sc); c.beginPath(); r.pts.forEach((p, k) => { const [a, b] = P(p); if (k) c.lineTo(a, b); else c.moveTo(a, b); }); c.stroke(); });
      if (data.walk) {   // 단지 지도: 아파트 동 (420동은 주황)
        c.font = "bold 13px 'Paperlogy', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle';
        COMPLEX.buildings.forEach(b => {
          const home = b.name === '420동'; c.fillStyle = home ? '#ffd8a8' : '#dee2e6'; c.strokeStyle = home ? '#e8590c' : '#adb5bd'; c.lineWidth = home ? 3 : 1.5;
          c.beginPath(); b.pts.forEach((p, k) => { const [a, bb] = P(p); if (k) c.lineTo(a, bb); else c.moveTo(a, bb); }); c.closePath(); c.fill(); c.stroke();
          if (b.name) { const m = b.pts.reduce((q, p) => [q[0] + p[0] / b.pts.length, q[1] + p[1] / b.pts.length], [0, 0]), [a, bb] = P(m); c.fillStyle = home ? '#d9480f' : '#868e96'; c.fillText(b.name, a, bb); }
        });
      }
      c.strokeStyle = 'rgba(255,111,165,0.9)'; c.lineWidth = 7; c.beginPath(); route.forEach((p, k) => { const [a, b] = P(p); if (k) c.lineTo(a, b); else c.moveTo(a, b); }); c.stroke();
      const k0 = Math.min(1, (performance.now() - t0) / DUR), e = k0 < 0.5 ? 2 * k0 * k0 : 1 - Math.pow(-2 * k0 + 2, 2) / 2, s = sEnd * e;
      let m = 0; while (m < cum.length - 2 && cum[m + 1] < s) m++;
      const f = (s - cum[m]) / ((cum[m + 1] - cum[m]) || 1), cx = route[m][0] + (route[m + 1][0] - route[m][0]) * f, cz = route[m][1] + (route[m + 1][1] - route[m][1]) * f;
      c.font = '34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const [ex, ez] = P(route[route.length - 1]); c.fillText(data.mark || (dest === 'grand' ? '👵' : dest === 'home' ? '🏠' : dest === 'toy' ? '🧸' : '📍'), ex, ez - 14);
      const [px, pz] = P([cx, cz]); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px, pz, 22, 0, Math.PI * 2); c.fill(); c.fillText(data.walk ? '👧' : '🚗', px, pz + 2);
      c.fillStyle = '#e8590c'; c.font = "bold 30px 'Paperlogy', sans-serif"; c.fillText(data.title ? data.title : data.walk ? '슝~ 420동 앞으로!' : dest === 'grand' ? '슝~ 할머니 댁으로!' : dest === 'home' ? '슝~ 우리 집으로!' : dest === 'toy' ? '슝~ 장난감도서관으로!' : '슝~ 빨리 가요!', W / 2, 42);
      if (k0 < 1) raf = requestAnimationFrame(draw); else if (!done) { done = true; setTimeout(onDone, 350); }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [data]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', borderRadius: '26px' }} />;
}

const STICK_R = 62;
function DriveStick({ onMove }) {
  const baseRef = useRef(null), knobRef = useRef(null), idRef = useRef(null);
  const set = (x, y) => { if (knobRef.current) knobRef.current.style.transform = `translate(${x * STICK_R}px, ${y * STICK_R}px)`; onMove(x, y); };
  const move = (e) => {
    const r = baseRef.current.getBoundingClientRect();
    let x = (e.clientX - (r.left + r.width / 2)) / STICK_R, y = (e.clientY - (r.top + r.height / 2)) / STICK_R;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    set(x, y);
  };
  const end = (e) => { if (idRef.current !== e.pointerId) return; idRef.current = null; set(0, 0); };
  useEffect(() => () => onMove(0, 0), []);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={baseRef} onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => { e.preventDefault(); idRef.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 못 잡아도 됨 */ } move(e); }}
      onPointerMove={(e) => { if (idRef.current === e.pointerId) move(e); }}
      onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
      style={{ position: 'absolute', left: '18px', bottom: '18px', width: `${STICK_R * 2 + 44}px`, height: `${STICK_R * 2 + 44}px`, borderRadius: '50%', background: 'radial-gradient(circle, rgba(30,41,59,0.55) 0%, rgba(30,41,59,0.35) 70%)', border: '4px solid rgba(255,255,255,0.75)', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 20px -10px rgba(0,0,0,0.6)' }}>
      {[['▲', { top: '4px' }], ['▼', { bottom: '4px' }], ['◀', { left: '8px' }], ['▶', { right: '8px' }]].map(([a, pos]) => (
        <span key={a} style={{ position: 'absolute', ...pos, color: 'rgba(255,255,255,0.8)', fontSize: '1rem', pointerEvents: 'none' }}>{a}</span>))}
      <div ref={knobRef} style={{ width: '74px', height: '74px', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #5c6b7a, #2b3440 70%)', border: '4px solid rgba(255,255,255,0.9)', boxShadow: '0 6px 12px -4px rgba(0,0,0,0.6), inset 0 -4px 8px rgba(0,0,0,0.35)', pointerEvents: 'none' }} />
    </div>
  );
}

export default function AdventureGame(props) {
  const [run, setRun] = useState(0);
  return <AdventureScene key={run} {...props} onRestart={() => setRun(r => r + 1)} />;
}

function AdventureScene({ audio, speak, onRestart, songs = [], playSong, stopSong, nowSong }) {
  const wrapRef = useRef(null), canvasRef = useRef(null), apiRef = useRef({}), rootRef = useRef(null);
  const nowSongRef = useRef(nowSong); nowSongRef.current = nowSong;   // 지금 나오는 동요 제목 (차 화면에 보임)
  const [songPick, setSongPick] = useState(false);   // 🎵 노래 고르기 (차 안 시점)
  const kidVoiceRef = useRef(null);
  // ── 전체화면: 진짜 전체화면(Fullscreen API, 아이패드 Safari 는 webkit 접두사)을 먼저 시도하고, 안 되는 기기(아이폰 등)는 화면에 꽉 채움 ──
  const [full, setFull] = useState(false);
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const toggleFull = () => {
    const el = rootRef.current;
    if (!full) {
      setFull(true);
      const req = el && (el.requestFullscreen || el.webkitRequestFullscreen);
      if (req) { try { const r = req.call(el); if (r && r.catch) r.catch(() => { }); } catch { /* 꽉 채우기로 대신 */ } }
    } else {
      setFull(false);
      if (fsElement()) { const exit = document.exitFullscreen || document.webkitExitFullscreen; try { const r = exit.call(document); if (r && r.catch) r.catch(() => { }); } catch { /* 무시 */ } }
    }
  };
  useEffect(() => {   // 기기 쪽에서 전체화면을 끄면(Esc, 아래로 쓸기) 같이 작게
    const onChange = () => { if (!fsElement()) setFull(false); };
    document.addEventListener('fullscreenchange', onChange); document.addEventListener('webkitfullscreenchange', onChange);
    return () => { document.removeEventListener('fullscreenchange', onChange); document.removeEventListener('webkitfullscreenchange', onChange); if (fsElement() === rootRef.current) { const exit = document.exitFullscreen || document.webkitExitFullscreen; try { exit.call(document); } catch { /* 무시 */ } } };
  }, []);
  const [shoePick, setShoePick] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [petPick, setPetPick] = useState(false);   // 산책 친구 고르기 창
  const [pocket, setPocket] = useState(loadPocket);   // 주머니 (주운 것)
  const [pocketOpen, setPocketOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);    // 🏪 세븐일레븐 안
  const [ygOpen, setYgOpen] = useState(false);       // 👴 용인 할아버지 댁
  const [smOpen, setSmOpen] = useState(false);       // 👵 삼익소월 할머니 댁 안
  const [toyOpen, setToyOpen] = useState(false);      // 🧸 가족센터 안    // 🏪 세븐일레븐 안
  const [classOpen, setClassOpen] = useState(false);  // 🏫 어린이집 교실
  const [chalk, setChalk] = useState(null);           // 놀이터 바닥 그림판 (AdventureWalk 의 CK)
  const [flash, setFlash] = useState(false);          // 주차하고 내릴 때 잠깐 하얗게
  const [skipMap, setSkipMap] = useState(null);       // ⏩ 건너뛰기: 작은 지도에서 차가 슝 지나감
  const [wx, setWx] = useState(null);                 // 지금 날씨 (Open-Meteo, AdventureWalk.js)
  const [flowers, setFlowers] = useState(() => { try { return JSON.parse(localStorage.getItem('bps_adv_flowers_v1') || '{}') || {}; } catch { return {}; } });   // 만난 꽃
  const [found, setFound] = useState(null);           // 방금 주운 것 (화면 가운데 크게)   // 처음 밖에 나왔을 때 잠깐 '밖에 나왔어요!'   // 현관문으로 나가려는데 신발이 없으면 신발 고르기 창
  const [ui, setUi] = useState({ hint: 'home', hintText: '', mode: 'home', floor: HOME, busy: false, done: false, target: null });

  useEffect(() => {
    const cv = canvasRef.current, wrap = wrapRef.current;
    let alive = true; const timers = [];
    const later = (fn, ms) => { timers.push(setTimeout(() => { if (alive) fn(); }, ms)); };
    const say = (t) => { try { speak(t); } catch { /* 무시 */ } };
    dropPics();   // 다른 메뉴가 쌓아 둔 그림을 비우고 시작
    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, stencil: true });   // stencil: 어린이집 계단 구덩이 자리는 땅을 그리지 않음
    // 아이패드 · 핸드폰(터치 기기)은 가볍게: 그림자 지도 1024 · 부드러운 그림자 끔 · 해상도는 프레임이 늦으면 한 단계씩 낮춤
    const LOW = (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) || /iPad|iPhone|Android/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = LOW ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    const DPR_MAX = Math.min(window.devicePixelRatio || 1, LOW ? 1.5 : 2), perf = { cap: DPR_MAX, acc: 0, n: 0, good: 0 };
    const W = makeWorld(), BASKET = buildTreasureBasket(W), nav14 = makeNav(W.solids, GRID14);
    const SEASON = seasonNow();
    if (LOW) { W.sun.shadow.mapSize.set(1024, 1024); }
    // 아파트 단지 (1층 밖). 길찾기는 단지 전체 격자 하나로 1층 로비까지 같이 한다
    // 단지 지상 주차(단지 안 길 양옆, 최대 460칸 · 후면주차)와 지하주차장 입구: 칸을 먼저 정해 나무가 그 자리를 피하게
    const PLAN = planParking({ exclude: [[F1X0 - ST - 4, LZ0 - 5, F1X1 + ST + 6, F1Z1 + 5], [HB.x1 - 0.2, HB.z0 - 1.5, PK_X1 + 0.3, HB.z1 + 1.5], GATE.clear, playgroundRect(1.5), DAYCARE_YARD_BOX] });
    const OUT = buildComplex(W.lobbyG, {
      groundY: -DROP,
      home: { ...HB, baseY: 2.55, top: 2.55 + (ADV_FLOORS - 1) * FLOOR_H, homeFloor: HOME, floorH: FLOOR_H, mark: 3.5 },
      skip: [[F1X0 - ST - 4, LZ0 - 5, F1X1 + ST + 6, F1Z1 + 5], [HB.x1 - 0.2, HB.z0 - 1.5, PK_X1 + 0.3, HB.z1 + 1.5], GATE.clear, playgroundRect(1.5), DAYCARE_YARD_BOX, ...PLAN.boxes]
    });
    W.solids1.forEach(r => OUT.nav.blockRect(r));
    if (OUT.homeRec) OUT.homeRec.mats.push(...W.f1Mats);   // 1층 벽도 420동과 같이 흐려진다
    const nav1 = OUT.nav;
    const FLEET = buildFleet(W.lobbyG, nav1, PLAN, -DROP), RAMPS = buildRamps(W.lobbyG, nav1, PLAN, -DROP);
    const PARK = buildParking(W.lobbyG, nav1, { x0: PK_X0, x1: PK_X1, groundY: -DROP, walk: [HB.x1, PK_X0], gap: PK_GAP, stalls: PK_STALLS, dad: 0, empty: [1] });
    const LMK = buildLandmarks(W.lobbyG, OUT, -DROP), GT = buildGate(W.lobbyG, nav1, -DROP);
    const YARD = buildDaycareYard(W.lobbyG, nav1, -DROP, OUT.group);   // 한라어린이집: 지상 대문 → ㄱ자 계단 → 반지하 입구
    // 차가 다닐 수 있는 곳: 찻길 + 아빠 차 칸에서 길(x≈19)로 나가는 곳
    const onRoad = makeRoadCheck([[PK_X0, PK_GAP[1] - 1.5, 21.5, PK_STALLS[0][1] + 1.5]]);
    const ROADS = makeRoadGraph();   // 바닥을 누르면 찻길을 따라 그곳으로 (자동 운전)
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 2500);
    const yuna = makeYuna(); W.scene.add(yuna.root);
    // 엄마 또는 아빠 (무작위): 현관문이 열리면 복도에 나타나 기다리고, 유나가 나가면 자동으로 손을 잡고 옆에서 같이 걷는다. 집 안에서는 유나 혼자
    const PK = Math.random() < 0.5 ? 'mom' : 'dad', PN = PK === 'mom' ? '엄마' : '아빠';
    const par = makeParent(PK); W.scene.add(par.root);
    // 아빠 차 탈 때 오는 다른 한 사람 (아빠 또는 엄마)
    const PK2 = PK === 'mom' ? 'dad' : 'mom', par2 = makeParent(PK2); par2.root.visible = false; W.scene.add(par2.root);
    // 실제 같은 유나·엄마·아빠 모형 (불러오기 전에는 예전 모습). 그리기 직전에 sync 로 자세를 맞춘다
    const real = { fit: true, lambert: true, cast: true }; dressYuna(yuna, { ...real, size: 1.14 }).catch(() => {}); dressParent(par, PK, real).catch(() => {}); dressParent(par2, PK2, real).catch(() => {});
    const P2 = { x: 0, z: 0, rot: 0 };
    const PW = { x: -1.05, z: 3.1 };   // 기다리는 자리
    const P = { x: PW.x, z: PW.z, rot: Math.PI / 2 };
    const marker = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.2, 28), new THREE.MeshBasicMaterial({ color: '#ff6fa5', transparent: true, opacity: 0, depthWrite: false }));
    marker.rotation.x = -Math.PI / 2; marker.position.y = 0.02; W.scene.add(marker);
    const pin = new THREE.Group(); { const pm = new THREE.MeshBasicMaterial({ color: '#ff4d8d' }); const c = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 16), pm); c.rotation.x = Math.PI; c.position.y = 0.55; const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), pm); b.position.y = 1.45; pin.add(c, b); }
    pin.visible = false; W.scene.add(pin);
    const E = W.elevs[0];
    W.elevs[1].disp.draw('1');
    const g = {
      t: 0, mode: 'home', x: 6.6, z: 5.0, rot: Math.PI, path: [], pending: null, phase: 0, moving: false, shoes: false, pressT: -9, happyUntil: 0, stepT: 0,
      holding: false, pside: 1, el: { floor: 7, target: null, state: 'idle', humT: 0 }, said: {}, knockT: -9, markerT: -9, blocks: 2, ball: { vx: 0, vz: 0, hop: 0 }, tvOn: false,
      y: 0, outside: false, wide: false, tourUntil: 0, cam: new THREE.Vector3(6.6, 8, 11), look: new THREE.Vector3(6.6, 0.3, 4.6), fov: 42, lastUi: '',
      scripts: [], tweens: [], engineOn: false, yunaIn: false, petIn: false, liftY: 0, yScale: 1
    };
    const once = (key, fn) => { if (!g.said[key]) { g.said[key] = true; fn(); } };
    const pop = (emoji, x, y, z) => {
      const v = new THREE.Vector3(x, y, z).project(camera), el = document.createElement('span');
      el.textContent = emoji; el.style.cssText = `position:absolute;left:${(v.x + 1) / 2 * 100}%;top:${(1 - v.y) / 2 * 100}%;font-size:2rem;pointer-events:none;animation:advPop 1.2s ease-out forwards;margin:-1rem 0 0 -1rem;`;
      wrap.appendChild(el); later(() => el.remove(), 1250);
    };

    // ── 누를 수 있는 것 ──
    const addTap = (objs, stand, look, act, during) => { const i = W.taps.length; W.taps.push({ stand, look, act, during }); objs.forEach(o => o.traverse(c => { c.userData.tap = i; })); return objs; };
    const tapObjs = [];
    const wearShoe = (sp) => {
      if (g.shoes === sp.id) return false;
      const prev = W.shoePairs.find(o => o.id === g.shoes); if (prev) prev.grp.visible = true;   // 신던 신발은 제자리에
      g.shoes = sp.id; sp.grp.visible = false; yuna.wearShoes(sp); audio.playPopSound(); pop('👟', g.x, 0.6, g.z); g.happyUntil = g.t + 1.2;
      return !prev;
    };
    // 현관 바닥 신발은 보기만 한다 (현관문 앞에 있어 문 쪽을 누르면 신발이 먼저 눌려 고르기 창이 안 뜨던 문제). 신발은 고르기 창에서만 신는다
    // 신발 고르기 창에서 고르면 바로 신고, 가려던 곳으로 계속 간다
    const pickShoe = (id) => {
      const sp = W.shoePairs.find(o => o.id === id); if (!sp) return;
      wearShoe(sp); setShoePick(false); g.picking = false; say(VOICE.advShoesPicked());
      const goal = g.afterShoes; g.afterShoes = null;
      if (goal) later(() => { if (g.mode === 'home') goTo(goal.x, goal.z, null); }, 900);
    };
    const closePick = () => { setShoePick(false); g.picking = false; g.afterShoes = null; };
    tapObjs.push(...addTap([par.root], null, null, () => { audio.playPopSound(); for (let i = 0; i < 3; i++) later(() => pop('💗', P.x, 1.9, P.z), i * 150); }));
    tapObjs.push(...addTap([W.ball], null, null, () => kickBall()));
    tapObjs.push(...addTap([W.teddy], [7.35, 5.2], [7.35, 4.75], () => { audio.playPopSound(); for (let i = 0; i < 4; i++) later(() => pop('💗', 7.35 + (Math.random() - 0.5) * 0.4, 0.9, 4.75), i * 140); g.happyUntil = g.t + 1.5; say(VOICE.advTeddy()); }));
    tapObjs.push(...addTap([W.blocks], [6.0, 5.0], [6.0, 4.55], () => {
      if (g.blocks < 5) { W.blockMeshes[g.blocks].visible = true; g.blocks++; audio.playFreq(500 + g.blocks * 90, 'triangle', 0.12, 0.35); if (g.blocks === 5) { g.happyUntil = g.t + 1.5; pop('⭐', 6.0, 1.3, 4.55); say(VOICE.advBlocks()); } }
      else { g.blocks = 1; W.blockMeshes.forEach((b, i) => { b.visible = i < 1; }); audio.playNoise(0.3, 0.35, 700, 0.8); pop('💥', 6.0, 0.6, 4.55); }
    }));
    // 🧸 장난감도서관에서 빌린 장난감: 곰인형 · 블록 자리에 놓는다 (새로 빌리면 바뀜, 빌린 게 없으면 원래 곰인형 · 블록)
    const HOME_SLOTS = [{ x: 7.35, z: 4.75, rot: -0.6, old: W.teddy }, { x: 6.0, z: 4.55, rot: 0.5, old: W.blocks }];
    const slotToy = [null, null];
    const toySound = (id) => {
      const f = (fr, ty, d, v, ms = 0) => later(() => audio.playFreq(fr, ty, d, v), ms);
      if (id === 'car') { f(440, 'square', 0.15, 0.12); f(440, 'square', 0.2, 0.12, 220); }
      else if (id === 'horse') [0, 260, 520, 780].forEach(ms => later(() => audio.playNoise(0.06, 0.3, 900, 0.9), ms));
      else if (id === 'slide') for (let i = 0; i < 8; i++) f(1200 - i * 100, 'sine', 0.08, 0.12, i * 70);
      else if (id === 'kitchen') for (let i = 0; i < 6; i++) f(300 + Math.random() * 300, 'sine', 0.06, 0.12, i * 120);
      else if (id === 'tent') for (let i = 0; i < 6; i++) later(() => audio.playPopSound(), i * 110);
      else if (id === 'dino') { f(110, 'sawtooth', 0.6, 0.18); later(() => audio.playNoise(0.4, 0.15, 260, 0.6), 50); }
      else if (id === 'xylo') [523, 587, 659, 698, 784, 880, 988].forEach((fr, i) => f(fr, 'triangle', 0.3, 0.22, i * 200));
      else if (id === 'train') { f(587, 'square', 0.25, 0.1); f(740, 'square', 0.35, 0.1, 280); for (let i = 0; i < 8; i++) later(() => audio.playNoise(0.05, 0.15, 500, 0.7), 700 + i * 220); }
      else { audio.playPopSound(); [784, 988, 1175].forEach((fr, i) => f(fr, 'sine', 0.18, 0.15, 120 + i * 110)); }
    };
    const playHomeToy = (i) => {
      const h = slotToy[i]; if (!h) return;
      h.tapT = g.t; g.happyUntil = g.t + 1.5; toySound(h.id); say(VOICE.toyPlay(h.id));
      const s = HOME_SLOTS[i]; for (let k = 0; k < 3; k++) later(() => pop(k === 1 ? '💗' : TOY_BY_ID[h.id].emoji, s.x + (Math.random() - 0.5) * 0.4, 1.0, s.z), k * 160);
    };
    HOME_SLOTS.forEach((s, i) => { s.tapI = W.taps.length; addTap([], [s.x, s.z + 0.45], [s.x, s.z], () => playHomeToy(i)); });
    function applyHomeToys(ids) {
      HOME_SLOTS.forEach((s, i) => {
        const old = slotToy[i]; if (old) { const oi = tapObjs.indexOf(old.root); if (oi >= 0) tapObjs.splice(oi, 1); W.floorG.remove(old.root); old.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); slotToy[i] = null; }
        const id = ids[i];
        s.old.visible = !id; s.old.position.y = id ? -50 : 0;   // 원래 장난감은 치움 (누르기도 안 되게 멀리)
        if (!id) return;
        const h = makeHomeToy(id); h.id = id; h.tapT = -99;
        h.root.position.set(s.x, 0, s.z); h.root.rotation.y = s.rot; W.floorG.add(h.root);
        h.root.traverse(c => { c.userData.tap = s.tapI; }); tapObjs.push(h.root);
        slotToy[i] = h;
      });
    }
    applyHomeToys(loadRented());
    tapObjs.push(...addTap([W.tv, W.tvScreen], [6.7, 4.6], [6.7, 3.6], () => { g.tvOn = !g.tvOn; audio.playFreq(g.tvOn ? 880 : 440, 'sine', 0.1, 0.3); if (!g.tvOn) W.tvScreen.material.color.set('#111827'); }));
    tapObjs.push(...addTap([W.callBtn, W.callHit], [BTN_X, LZ0 + 0.6], [BTN_X, LZ0], () => pressCall()));
    // 단지의 동: 누르면 그 동 앞으로 걸어가서 '여기는 ○○동이에요'
    OUT.buildings.forEach(b => {
      if (!b.mine || !/^\d+동$/.test(b.name)) return;
      const n = parseInt(b.name, 10);
      // 서는 곳: 건물 남쪽 앞 (카메라가 유나 남쪽 위에 있어서 그래야 건물이 화면 위쪽에 보인다)
      const st = b.home ? { x: F1X0 - ST - 1.2, z: (SZ0 + SZ1) / 2 } : nav1.nearestFreePoint(b.c[0], b.bb[3] + 3) || nav1.nearestFreePoint(b.c[0], b.c[1]);
      if (!st) return;
      const objs = [b.mesh, ...b.extra]; objs.forEach(o => { o.userData.bRec = b; });
      tapObjs.push(...addTap(objs, [st.x, st.z], [b.c[0], b.c[1]], () => {
        g.happyUntil = g.t + 1.2; audio.playPopSound(); pop(b.home ? '🏠' : '🏢', g.x, g.y + 1.6, g.z); say(VOICE.advDong(n));
      }));
    });

    // 아빠 차: 누르면 옆으로 가서 빵빵 + 불 깜빡
    const carStand = nav1.nearestFreePoint((PARK.dadRect[0] + PARK.dadRect[2]) / 2, PK_GAP[1] - 0.5) || nav1.nearestFreePoint(PK_X0 - 0.6, (PARK.dadRect[1] + PARK.dadRect[3]) / 2);
    const carC = [(PARK.dadRect[0] + PARK.dadRect[2]) / 2, (PARK.dadRect[1] + PARK.dadRect[3]) / 2];
    const carGreet = (tap) => {
      g.carFlashUntil = g.t + 1.8; g.happyUntil = g.t + 1.4;
      if (tap) { audio.playFreq(415, 'square', 0.13, 0.22); later(() => audio.playFreq(415, 'square', 0.2, 0.22), 230); }
      say(tap && g.t - (g.carSaidT ?? -99) < 15 ? VOICE.advDadCarBeep() : VOICE.advDadCar()); g.carSaidT = g.t;
      for (let i = 0; i < 4; i++) later(() => pop(['💗', '🚗'][i % 2], carC[0] + (Math.random() - 0.5) * 1.5, g.y + 2.2, carC[1] + (Math.random() - 0.5)), i * 160);
    };
    // 지하주차장 입구: 누르면 입구 옆으로 가서 안내
    RAMPS.list.forEach(r => tapObjs.push(...addTap([r.root], r.stand, r.look, () => { audio.playPopSound(); pop('🅿️', g.x, g.y + 1.6, g.z); say(VOICE.advGarage()); })));
    if (PARK.dadCar && carStand) tapObjs.push(...addTap([PARK.dadCar.root], [carStand.x, carStand.z], carC, () => startBoarding()));
    // 상가 · 관리사무소 · 한라어린이집: 누르면 앞으로 가서 안내
    LMK.forEach(lm => {
      const st = (lm.stand && nav1.nearestFreePoint(lm.stand[0], lm.stand[1])) || nav1.nearestFreePoint(lm.c[0], lm.rec.bb[3] + 3) || nav1.nearestFreePoint(lm.c[0], lm.c[1]);
      if (!st) return;
      lm.st = st;
      lm.objs.forEach(o => { o.userData.bRec = lm.rec; });
      tapObjs.push(...addTap(lm.objs, [st.x, st.z], lm.c, () => {
        g.happyUntil = g.t + 1.2; audio.playPopSound(); pop(lm.kind === 'shop' ? '🏪' : lm.kind === 'daycare' ? '🧸' : '🏢', g.x, g.y + 1.6, g.z);
        if (lm.show) { g.showAt = lm.show; g.showUntil = g.t + 5; }   // 가게 앞(길 쪽)은 카메라가 유나 뒤에서 가게를 보게
        say(lm.kind === 'shop' ? VOICE.advShop() : lm.kind === 'daycare' ? VOICE.advDaycare() : VOICE.advOffice());
      }));
    });
    // 정문 차단기: 누르면 앞으로 가서 막대를 올려 본다
    { const st = nav1.nearestFreePoint(GT.stand[0], GT.stand[1]);
      if (st) tapObjs.push(...addTap(GT.tapObjs, [st.x, st.z], GT.look, () => { GT.lift(g.t); audio.playFreq(988, 'square', 0.12, 0.12); pop('🚧', g.x, g.y + 1.6, g.z); say(VOICE.advGate()); })); }

    // ── 아빠 차 타기 (g.mode 'board') → 운전 (g.mode 'drive') ──
    // 차 칸 자세(앞 = +x). 차 기준 (lx 앞, lz 오른쪽) → 세상 좌표
    const DC = PARK.dadCar;
    // 차 안 시점 (👀 시점 바꾸기): 겉모습은 레이어 2, 실내는 레이어 1. 차 안에서는 겉모습을 끄고 실내를 켠다
    const CAB = DC ? makePilotCabin(DAD_CAR) : null;
    if (DC) { DC.root.traverse(o => o.layers.set(2)); camera.layers.enable(2); DC.root.add(CAB.root); }
    const syncCabin = () => {
      if (!CAB) return;
      CAB.setPeople(g.grandIn ? { fl: 'dad', fr: 'grandpa', rr: 'grandma', tr: 'mom', tl: 'yuna' } : { fl: 'dad', rr: 'mom', rl: 'yuna' });
      CAB.setPet((g.pet === 'dog' || g.pet === 'cat') && g.petIn ? g.pet : null);
      CAB.root.traverse(o => o.layers.set(1));
    };
    const CAR0 = DC ? { x: DC.root.position.x, z: DC.root.position.z } : { x: 0, z: 0 };
    const C = { x: CAR0.x, z: CAR0.z, h: 0, v: 0, steer: 0 };
    const carW = (lx, lz) => [C.x + lx * Math.cos(C.h) + lz * Math.sin(C.h), C.z - lx * Math.sin(C.h) + lz * Math.cos(C.h)];
    const DOOR = { fl: { v: 0, t: 0 }, rl: { v: 0, t: 0 }, fr: { v: 0, t: 0 }, rr: { v: 0, t: 0 } };
    const doorOpen = (id) => { DOOR[id].t = 1; audio.playNoise(0.18, 0.2, 1100, 0.8); };
    const doorClose = (id) => { DOOR[id].t = 0; later(() => { audio.playNoise(0.14, 0.45, 170, 0.9); audio.playFreq(85, 'sine', 0.14, 0.3); }, 520); };
    // 엄마·아빠 (A1 = 손잡고 온 사람 par, A2 = 나중에 오는 사람 par2)
    const actor = (mdl, S, kind) => ({ mdl, S, kind, path: [], phase: 0, reach: 0, face: null, seated: false, moving: false });
    const A1 = actor(par, P, PK), A2 = actor(par2, P2, PK2);
    const AD = PK === 'dad' ? A1 : A2, AM = PK === 'mom' ? A1 : A2;
    // 할머니 · 할아버지: 304호에 다녀오면(g.samSeen) 삼익소월아파트 382동 앞에 배웅 나와 계신다 (누르면 아빠 차에 타심). 그 전엔 안 보임
    const DEST = TRIP.dest, GPA = makeParent('grandpa'), GMA = makeParent('grandma'); W.scene.add(GPA.root, GMA.root);
    buildDestParking(W.scene, -DROP);
    const TR = buildTraffic(W.scene, -DROP);   // 큰길 신호등 · 횡단보도 · 지나가는 버스 · 트럭 · 승용차
    const AGP = actor(GPA, { x: 0, z: 0, rot: 0 }, 'grandpa'), AGM = actor(GMA, { x: 0, z: 0, rot: 0 }, 'grandma');
    const resetGrand = () => {
      const dx = DEST.stand[0] - DEST.park[0], dz = DEST.stand[1] - DEST.park[1], l = Math.hypot(dx, dz) || 1, px = -dz / l, pz = dx / l, rot = Math.atan2(-dx, -dz);
      [[AGP, 0.55], [AGM, -0.55]].forEach(([A, k]) => { Object.assign(A, { seated: false, path: [], reach: 0, lift: 0, face: rot }); A.S.x = DEST.stand[0] + px * k; A.S.z = DEST.stand[1] + pz * k; A.S.rot = rot; A.mdl.root.scale.setScalar(1); });
      g.grandIn = false;
    };
    resetGrand();
    const nearGrand = (r = 9) => Math.hypot(C.x - DEST.park[0], C.z - DEST.park[1]) < r;
    const walkTo = (A, x, z) => { let p = nav1.find(A.S.x, A.S.z, x, z); if (!p.length || Math.hypot(p[p.length - 1].x - x, p[p.length - 1].z - z) > 0.5) p = [...p, { x, z }]; A.path = p; A.face = null; };
    const walkPts = (A, pts) => { A.path = pts.map(([x, z]) => ({ x, z })); A.face = null; };   // 곧장 걷기 (할머니 댁 주차장은 길찾기 밖)
    const stepActor = (A, dt) => {
      A.moving = false;
      if (A.path.length) {
        const q = A.path[0], dx = q.x - A.S.x, dz = q.z - A.S.z, d = Math.hypot(dx, dz), st = 1.7 * dt;
        if (d <= st) { A.S.x = q.x; A.S.z = q.z; A.path.shift(); }
        else { A.S.x += dx / d * st; A.S.z += dz / d * st; A.moving = true; let da = Math.atan2(dx, dz) - A.S.rot; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; A.S.rot += da * Math.min(1, dt * 10); }
      } else if (A.face != null) { let da = A.face - A.S.rot; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; A.S.rot += da * Math.min(1, dt * 6); }
      if (A.moving) A.phase += dt * 9;
      const ps = A.moving ? Math.sin(A.phase) : 0;
      A.mdl.legs[0].rotation.x = ps * 0.45; A.mdl.legs[1].rotation.x = -ps * 0.45;
      A.mdl.arms.forEach((a, i) => a.rotation.set(-A.reach * 1.25 + (i ? ps : -ps) * 0.35, 0, (i ? 0.08 : -0.08)));
      A.mdl.root.position.set(A.S.x, -DROP + (A.lift || 0), A.S.z); A.mdl.root.rotation.y = A.S.rot;
      A.mdl.root.visible = !A.seated && (A.kind.startsWith('grand') ? !!(g.samSeen || g.grandIn) : true);
    };
    // 짧은 움직임 (차에 올라타기 등): k 0→1
    const tween = (dur, f, end) => g.tweens.push({ t0: g.t, dur, f, end });
    const facing = (x0, z0, x1, z1) => Math.atan2(x1 - x0, z1 - z0);
    const enterCar = (A, id, lz) => {
      const [tx, tz] = carW(id[0] === 'f' ? 0.45 : -0.75, lz), sx = A.S.x, sz = A.S.z;
      A.face = facing(sx, sz, tx, tz); doorOpen(id);
      tween(0.9, (k) => { const e = k * k * (3 - 2 * k); A.S.x = sx + (tx - sx) * e; A.S.z = sz + (tz - sz) * e; A.lift = Math.sin(k * Math.PI) * 0.25; A.mdl.root.scale.setScalar(1 - e * 0.35); },
        () => { A.seated = true; A.lift = 0; A.mdl.root.scale.setScalar(1); DC.setSeat(id, A.kind); audio.playFreq(1500, 'square', 0.05, 0.12); });
    };
    const runScript = (sc, dt) => {
      while (sc.length) {
        const s0 = sc[0];
        if (s0[0] === 'do') { sc.shift(); s0[1](); continue; }
        if (s0[0] === 'wait') { s0[1] -= dt; if (s0[1] <= 0) { sc.shift(); continue; } break; }
        if (s0[0] === 'until') { if (s0[1]()) { sc.shift(); continue; } break; }
        sc.shift();
      }
    };
    const startBoarding = () => {
      if (g.mode !== 'lobby' || !DC) return;
      Object.assign(g, { mode: 'board', path: [], pending: null, holding: false, wide: false, tourUntil: 0, yunaIn: false, petIn: false, liftY: 0, yScale: 1, tweens: [] });
      setPetPick(false); setPocketOpen(false);
      Object.assign(C, { x: CAR0.x, z: CAR0.z, h: 0, v: 0, steer: 0 });
      // 시동: 문 열림 삑삑 → 실제 시동 거는 소리(public/adventure/car-start.mp3, 1.1초쯤 시동이 걸림) → 그때 불이 켜지고 → 소리가 끝나면 안내
      g.engineOn = false; g.engT = g.t + 99;
      audio.playFreq(1320, 'square', 0.08, 0.15); later(() => audio.playFreq(1320, 'square', 0.08, 0.15), 160);
      later(() => audio.playItemSound({ id: 'carStart', soundUrl: '/adventure/car-start.mp3' }), 420);
      later(() => { if (g.mode !== 'board') return; g.engineOn = true; g.carFlashUntil = 0; g.engT = g.t + 2.5; for (let i = 0; i < 4; i++) later(() => pop(['💨', '🚗'][i % 2], carC[0] - 2 + Math.random(), g.y + 1.6, carC[1] + (Math.random() - 0.5)), i * 160); }, 420 + 1150);
      later(() => { if (g.mode === 'board') say(VOICE.advEngine()); }, 420 + 3300);
      // 다른 한 사람은 1층 동쪽 계단에서 나온다
      const sp = nav1.nearestFreePoint(F1X1 + ST + 0.7, (SZ0 + SZ1) / 2) || { x: F1X1 + ST + 0.7, z: (SZ0 + SZ1) / 2 };
      Object.assign(A2, { seated: false, path: [], reach: 0, lift: 0 }); Object.assign(A1, { seated: false, path: [], reach: 0, lift: 0 });
      P2.x = sp.x; P2.z = sp.z; P2.rot = Math.PI / 2; par2.root.visible = true;
      const [ysx, ysz] = carW(-0.95, -1.5), [hx, hz] = carW(-1.6, -1.85), [wx, wz] = carW(-2.6, -2.2);
      const [fx, fz] = carW(0.15, -1.55), [mx, mz] = carW(-0.95, 1.55);
      g.path = nav1.find(g.x, g.z, ysx, ysz); if (!g.path.length) g.path = [{ x: ysx, z: ysz }];
      g.pending = () => { g.rot = facing(g.x, g.z, ...carW(-0.75, -0.9)); };
      walkTo(AD, hx, hz); walkTo(AM, wx, wz);
      later(() => { if (g.mode === 'board') say(VOICE.advJoin(PK2)); }, 7900);
      // 아빠: 유나를 카시트에 → 운전석
      g.scripts = [[
        ['until', () => !g.path.length && !AD.path.length],
        ['wait', 0.3],
        ['do', () => { doorOpen('rl'); AD.face = facing(AD.S.x, AD.S.z, g.x, g.z); }],
        ['wait', 0.8],
        ['do', () => {
          AD.reach = 1; const sx = g.x, sz = g.z, [tx, tz] = carW(-0.75, -0.75);
          if (pet) PS.hopV = 2.6;
          tween(1.2, (k) => { const e = k * k * (3 - 2 * k); g.x = sx + (tx - sx) * e; g.z = sz + (tz - sz) * e; g.liftY = Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.5) * 0.55; g.yScale = 1 - e * 0.3; },
            () => { g.yunaIn = true; g.petIn = true; DC.setSeat('rl', 'yuna'); audio.playFreq(1800, 'square', 0.04, 0.2); later(() => audio.playFreq(1400, 'square', 0.05, 0.2), 90); say(VOICE.advSeat()); for (let i = 0; i < 3; i++) later(() => pop('💗', tx, -DROP + 1.9, tz - 0.6), i * 150); });
        }],
        ['wait', 1.5],
        ['do', () => { AD.reach = 0; }],
        ['wait', 1.6],
        ['do', () => doorClose('rl')],
        ['wait', 0.7],
        ['do', () => walkTo(AD, fx, fz)],
        ['until', () => !AD.path.length],
        ['do', () => enterCar(AD, 'fl', -0.85)],
        ['until', () => AD.seated],
        ['wait', 0.4],
        ['do', () => doorClose('fl')],
        ['until', () => AM.seated && DOOR.rr.t === 0 && DOOR.rr.v < 0.02 && DOOR.fl.v < 0.02],
        ['do', () => { say(VOICE.advFamilyIn()); g.happyUntil = g.t + 1; }],
        ['wait', 3.2],
        ['do', () => { g.mode = 'drive'; g.camDrive = true; say(VOICE.advDrive()); audio.playFreq(330, 'square', 0.18, 0.2); later(() => audio.playFreq(415, 'square', 0.25, 0.2), 200); }]
      ], [
        // 엄마: 유나가 탄 뒤 차 뒤로 돌아 조수석 뒤 문으로
        ['until', () => g.yunaIn],
        ['wait', 0.6],
        ['do', () => walkTo(AM, mx, mz)],
        ['until', () => !AM.path.length],
        ['do', () => enterCar(AM, 'rr', 0.85)],
        ['until', () => AM.seated],
        ['wait', 0.4],
        ['do', () => doorClose('rr')]
      ]];
    };
    // 운전: 차의 몇 곳이 모두 찻길 위여야 움직인다 (정문은 섬·내려간 막대도 막음)
    // 찻길은 차 가운데 줄(앞 · 가운데 · 뒤)만 보고 모서리는 조금 나가도 됨 (좁은 길에서도 돌 수 있게). 정문 섬·차단기는 차 전체로
    const CAR_PTS = [[2.45, 0], [2.45, -0.9], [2.45, 0.9], [-2.45, 0], [-2.45, -0.9], [-2.45, 0.9], [0, -0.95], [0, 0.95]];
    const ROAD_PTS = [[2.0, 0], [0, 0], [-2.0, 0]];
    const carBlocked = (x, z, h) => {
      const c = Math.cos(h), s2 = Math.sin(h);
      for (const [lx, lz] of CAR_PTS) { const gb = GT.blocks(x + lx * c + lz * s2, z - lx * s2 + lz * c); if (gb && !(gb === 'island' && g.auto)) return gb; }   // 자동 운전은 섬 모서리를 스쳐도 지나감
      for (const [lx] of ROAD_PTS) if (!onRoad(x + lx * c, z - lx * s2, g.auto ? 0.9 : 0.35)) return 'road';   // 자동 운전은 길모퉁이를 조금 더 봐줌
      return null;
    };
    const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
    const ctl = { up: false, down: false, left: false, right: false, ax: 0, ay: 0 };   // ax·ay: 화면 스틱 (-1~1, 위 = -1)
    const honk = () => { if (g.mode !== 'drive') return; audio.playFreq(415, 'square', 0.3, 0.2); audio.playFreq(330, 'square', 0.3, 0.16); g.carFlashUntil = g.t + 0.6; pop('📯', C.x, -DROP + 2.4, C.z); };
    // 바닥을 누른 곳까지 찻길로 자동 운전 (스틱·화살표를 움직이면 직접 운전으로)
    // 우측통행: 폭 7m 이상 길은 가는 방향 오른쪽 차로 가운데(길 폭의 1/4)로. 정문 차로 점은 그대로
    const laneOff = (ax, az, bx, bz) => { const nr = onRoad.near((ax + bx) / 2, (az + bz) / 2); return nr && nr.w >= 7 ? nr.w / 4 : 0; };
    const keepRight = (pts) => pts.map((p, i) => {
      if (p[2]) return p;
      let ox = 0, oz = 0, n = 0;
      [[pts[i - 1], p], [p, pts[i + 1]]].forEach(([a, b]) => {
        if (!a || !b) return; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.01) return;
        const k = laneOff(a[0], a[1], b[0], b[1]); ox += -dz / L * k; oz += dx / L * k; n++;
      });
      return n ? [p[0] + ox / n, p[1] + oz / n] : p;
    });
    const driveTo = (x, z, quiet) => {
      let pts = ROADS.route(C.x, C.z, x, z); if (!pts || pts.length < 2) return;
      pts = keepRight(pts);
      g.auto = { pts, i: 0, stuck: 0, ph: null, phUntil: 0, best: 1e9, bestT: g.t };
      if (quiet) g.autoSaidT = g.t;
      marker.position.set(pts[pts.length - 1][0], -DROP + 0.03, pts[pts.length - 1][1]); marker.scale.setScalar(4); g.markerT = g.t;
      audio.playFreq(660, 'sine', 0.06, 0.15);
      if (!quiet && g.t - (g.autoSaidT ?? -99) > 20) { g.autoSaidT = g.t; say(VOICE.advAutoDrive()); }
    };
    // 할머니 · 할아버지 태우기 (g.mode 'pickup'): 유나 · 엄마는 3열로, 할아버지는 조수석, 할머니는 조수석 뒤
    const startPickup = () => {
      if (g.mode !== 'drive' || g.grandIn) return;
      if (!nearGrand() || Math.abs(C.v) > 1) {   // 멀리 있으면 먼저 382동 앞까지 자동 운전
        driveTo(DEST.park[0], DEST.park[1], true); if (g.auto) g.auto.then = 'pickup'; return;
      }
      g.auto = null; C.v = 0; g.mode = 'pickup'; g.tweens = [];
      const dx = DEST.stand[0] - C.x, dz = DEST.stand[1] - C.z, lz = dx * Math.sin(C.h) + dz * Math.cos(C.h);
      const around = lz < 0 ? [carW(3.5, -1.8), carW(3.5, 1.8)] : [];   // 차 왼쪽에 계시면 앞으로 돌아서 오른쪽(조수석 쪽)으로
      const [gx, gz] = carW(0.15, 1.6), [mx, mz] = carW(-0.95, 1.6);
      say(VOICE.advGrandHello()); g.happyUntil = g.t + 1.5;
      for (let i = 0; i < 4; i++) later(() => pop(['👵', '👴', '💗'][i % 3], DEST.stand[0] + (Math.random() - 0.5), -DROP + 2.2, DEST.stand[1] + (Math.random() - 0.5)), i * 180);
      const ding = () => { audio.playFreq(1500, 'square', 0.05, 0.12); later(() => audio.playFreq(1900, 'square', 0.05, 0.12), 90); };
      g.scripts = [[
        ['wait', 2.2],
        ['do', () => doorOpen('rl')], ['wait', 0.8],
        ['do', () => { DC.setSeat('rl', null, false); DC.setSeat('tl', 'yuna'); ding(); say(VOICE.advSeat3()); const [px, pz] = carW(-1.8, -1); for (let i = 0; i < 3; i++) later(() => pop('💗', px, -DROP + 2, pz), i * 150); }],
        ['wait', 1.0], ['do', () => doorClose('rl')],
        ['wait', 0.4], ['do', () => doorOpen('rr')], ['wait', 0.8],
        ['do', () => { DC.setSeat('rr', null); DC.setSeat('tr', 'mom'); ding(); }],
        ['wait', 0.5], ['do', () => walkPts(AGM, [...around, [mx, mz]])],
        ['until', () => !AGM.path.length], ['do', () => enterCar(AGM, 'rr', 0.85)],
        ['until', () => AGM.seated], ['wait', 0.4], ['do', () => doorClose('rr')],
        ['until', () => AGP.seated && DOOR.fr.t === 0 && DOOR.fr.v < 0.02 && DOOR.rr.v < 0.02],
        ['do', () => { g.grandIn = true; say(VOICE.advGrandIn()); g.happyUntil = g.t + 1.5; for (let i = 0; i < 5; i++) later(() => pop(['🎉', '💗', '🚗'][i % 3], C.x + (Math.random() - 0.5) * 2, -DROP + 2.4, C.z + (Math.random() - 0.5) * 2), i * 160); }],
        ['wait', 4.5],
        ['do', () => { g.mode = 'drive'; audio.playFreq(330, 'square', 0.18, 0.2); later(() => audio.playFreq(415, 'square', 0.25, 0.2), 200); }]
      ], [
        ['wait', 5.2], ['do', () => walkPts(AGP, [...around, [gx, gz]])],   // 할아버지는 조수석으로
        ['until', () => !AGP.path.length], ['do', () => enterCar(AGP, 'fr', 0.85)],
        ['until', () => AGP.seated], ['wait', 0.4], ['do', () => doorClose('fr')]
      ]];
    };
    // 화면 버튼: 할머니 댁 가기 / (할머니 할아버지가 타셨으면) 우리 집 가기
    const goGrand = () => {
      if (g.mode !== 'drive' || g.inSam) return;
      if (g.grandIn || g.samSeen) { driveTo(CAR0.x, CAR0.z, true); say(VOICE.advHomeGo()); }
      else if (nearGrand(14)) { C.v = 0; g.auto = null; startSamik(); }
      else { driveTo(DEST.park[0], DEST.park[1], true); if (g.auto) g.auto.then = 'samik'; say(VOICE.advGrandGo()); g.autoSaidT = g.t; }
    };
    // ── 👵 삼익소월 382동 304호: 차를 세우면 SamikHouse 화면(공동현관 호출 · 엘리베이터 · 집 안) → 나오면 할머니 할아버지가 382동 앞에서 배웅 ──
    const startSamik = () => {
      if (g.mode !== 'drive' || g.inSam || g.grandIn) return;
      g.auto = null; C.v = 0; g.skipping = null; setSkipMap(null);
      Object.keys(ctl).forEach(k => { if (typeof ctl[k] === 'boolean') ctl[k] = false; });
      g.inSam = true; setFlash(true); later(() => setFlash(false), 300); setSmOpen(true); savePos();
    };
    const leaveSamik = () => {
      setSmOpen(false); g.inSam = false; g.samSeen = true; resetGrand(); g.samSeen = true;
      const fx = Math.cos(C.h), fz = -Math.sin(C.h);
      g.cam.set(C.x - fx * 9.5, -DROP + 6.4, C.z - fz * 9.5); g.look.set(C.x + fx * 4, -DROP + 0.6, C.z + fz * 4);
      setFlash(true); later(() => setFlash(false), 280);
      g.happyUntil = g.t + 3; later(() => { if (g.mode === 'drive' && !g.grandIn) say(VOICE.smSeeOff()); }, 600);
    };
    // ── 🧸 장난감도서관(군포시가족센터): 차로 가서 → 지하주차장 경사로로 내려가고 → ToyCenter 화면(엘리베이터 · 2층) ──
    const TOYC = buildToyCenter(W.lobbyG, -DROP);
    const nearToy = (r = 8) => Math.hypot(C.x - TOY.park[0], C.z - TOY.park[1]) < r;
    const startToyPark = () => {
      if (g.mode !== 'drive' || g.toyPark) return;
      const v0 = Math.max(0, C.v || 0);
      g.auto = null; C.v = 0; g.skipping = null; setSkipMap(null);
      Object.keys(ctl).forEach(k => { if (typeof ctl[k] === 'boolean') ctl[k] = false; });
      // 지금 차 자리 · 방향에서 경사로 입구까지 부드러운 곡선(베지어) → 경사로
      const [sx, sz] = TOYC.start, [ex, ez] = TOYC.dir;
      const fx = Math.cos(C.h), fz = -Math.sin(C.h), turn = Math.acos(clamp(fx * ex + fz * ez, -1, 1)), dist0 = Math.hypot(sx - C.x, sz - C.z), dd = clamp(Math.max(dist0 / 2.5, turn * 3.2), 1, Math.max(1, dist0 * 0.55));   // 많이 꺾어야 하면 크게 돈다
      const c1 = [C.x + fx * dd, C.z + fz * dd], c2 = [sx - ex * dd, sz - ez * dd], pts = [];
      for (let i = 0; i < 24; i++) { const u = i / 24, a = (1 - u) ** 3, b = 3 * (1 - u) ** 2 * u, c = 3 * (1 - u) * u * u, d = u ** 3; pts.push([a * C.x + b * c1[0] + c * c2[0] + d * sx, a * C.z + b * c1[1] + c * c2[1] + d * sz, 0]); }
      pts.push(...TOYC.down);
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      g.toyPark = { s: 0, v: v0, pitch: 0, pts, cum, len: cum[cum.length - 1] };
      say(VOICE.toyPark()); audio.playFreq(660, 'sine', 0.1, 0.15);
    };
    const goToy = () => {
      if (g.mode !== 'drive' || g.toyPark) return;
      if (nearToy(9) && Math.abs(C.v) < 1.5) { startToyPark(); return; }
      driveTo(TOY.park[0], TOY.park[1], true); if (g.auto) g.auto.then = 'toy';
      say(VOICE.toyGo()); g.autoSaidT = g.t;
    };
    const leaveToy = () => {
      setToyOpen(false); g.inToy = false; g.toyPark = null;
      const [dx, dz] = TOYC.dir;
      Object.assign(C, { x: TOY.park[0] - dx * 1.5, z: TOY.park[1] - dz * 1.5, h: Math.atan2(dz, -dx), v: 0, steer: 0 });
      DC.root.position.set(C.x, -DROP, C.z); DC.root.rotation.y = C.h; DC.root.rotation.z = 0; g.x = C.x; g.z = C.z; g.y = -DROP;
      const fx = Math.cos(C.h), fz = -Math.sin(C.h);
      g.cam.set(C.x - fx * 9.5, -DROP + 6.4, C.z - fz * 9.5); g.look.set(C.x + fx * 4, -DROP + 0.6, C.z + fz * 4);
      setFlash(true); later(() => setFlash(false), 280);
      say(VOICE.toyHome()); later(() => { if (g.mode === 'drive' && !g.auto && !g.toyPark) driveTo(CAR0.x, CAR0.z, true); }, 1800);
    };
    // ── 👴 용인 할아버지 댁 (기흥 하마비마을 동일하이빌 210동 506호): 단지 정문 밖 큰길로 나가면 → 고속도로 지도로 슝 → GrandpaHouse 화면 ──
    //  20km 가까이 멀어서 3D 로는 큰길(장난감도서관 가는 길 130m 쯤)까지만 달리고 나머지는 GrandpaHouse 가 그린다
    const YG = (() => { const r = TRIP_TOY.route, a = r[7], b = r[6]; return { x: a[0], z: a[1], h: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) }; })();
    const startYongin = () => {
      if (g.mode !== 'drive' || g.inYg) return;
      g.auto = null; C.v = 0; g.skipping = null; setSkipMap(null);
      Object.keys(ctl).forEach(k => { if (typeof ctl[k] === 'boolean') ctl[k] = false; });
      g.inYg = true; setFlash(true); later(() => setFlash(false), 300); setYgOpen(true); savePos();
    };
    const goYongin = () => {
      if (g.mode !== 'drive' || g.toyPark || g.inYg) return;
      say(VOICE.ygGo()); g.autoSaidT = g.t;
      if (Math.hypot(C.x - YG.x, C.z - YG.z) < 14) { later(startYongin, 1500); return; }
      driveTo(YG.x, YG.z, true); if (g.auto) g.auto.then = 'yongin';
    };
    const leaveYongin = () => {
      setYgOpen(false); g.inYg = false;
      Object.assign(C, { x: YG.x, z: YG.z, h: YG.h, v: 0, steer: 0 });
      DC.root.position.set(C.x, -DROP, C.z); DC.root.rotation.y = C.h; DC.root.rotation.z = 0; g.x = C.x; g.z = C.z; g.y = -DROP;
      const fx = Math.cos(C.h), fz = -Math.sin(C.h);
      g.cam.set(C.x - fx * 9.5, -DROP + 6.4, C.z - fz * 9.5); g.look.set(C.x + fx * 4, -DROP + 0.6, C.z + fz * 4);
      setFlash(true); later(() => setFlash(false), 280);
      say(VOICE.toyHome()); later(() => { if (g.mode === 'drive' && !g.auto && !g.toyPark && !g.inYg) driveTo(CAR0.x, CAR0.z, true); }, 1800);
    };
    // ⏩ 건너뛰기: 남은 길이 길면 작은 지도로 슝 지나가서 도착 130m 앞에서 다시 운전 (차 속도는 그대로)
    const destOf = () => { const P = g.auto && g.auto.pts, e = P && P[P.length - 1]; if (!e) return 'there'; if (g.auto.then === 'yongin') return 'yongin'; return Math.hypot(e[0] - TOY.park[0], e[1] - TOY.park[1]) < 15 ? 'toy' : Math.hypot(e[0] - DEST.park[0], e[1] - DEST.park[1]) < 15 ? 'grand' : Math.hypot(e[0] - CAR0.x, e[1] - CAR0.z) < 15 ? 'home' : 'there'; };
    const startSkip = () => {
      if (g.mode !== 'drive' || !g.auto || g.skipping || !(g.remain > 300)) return;
      const P = g.auto.pts; let acc = 0, j = P.length - 1;
      while (j > g.auto.i && acc < 130) { acc += Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); j--; }
      g.skipping = { j, dest: destOf() };
      setSkipMap({ pts: P.map(p => [p[0], p[1]]), from: [C.x, C.z], i: g.auto.i, j, dest: g.skipping.dest, key: g.t });
      audio.playFreq(880, 'sine', 0.12, 0.15); later(() => audio.playFreq(1320, 'sine', 0.2, 0.15), 120);
      say(VOICE.advSkip());
    };
    const finishSkip = () => {
      const A = g.auto, sk = g.skipping; g.skipping = null; setSkipMap(null);
      if (!A || !sk || g.mode !== 'drive') return;
      const P = A.pts, j = sk.j, q = P[Math.min(j + 1, P.length - 1)];
      C.x = P[j][0]; C.z = P[j][1]; C.h = Math.atan2(-(q[1] - C.z), q[0] - C.x); C.v = 4; C.steer = 0;
      Object.assign(A, { i: Math.min(j + 1, P.length - 1), ph: null, best: 1e9, bestT: g.t, stuck: 0 });
      if (A.cum) { A.s = A.cum[j]; for (let k = 0; k <= j; k++) if (P[k][2]) A.gp[k] = true; }   // 경로에서 지나온 거리도 내린 자리로 (안 그러면 건너뛰기 전 자리를 보고 돌아섬) · 건너뛴 정문 점은 지난 것으로
      TR.cars.forEach(c => { const p = c.root.position; if (Math.hypot(p.x - C.x, p.z - C.z) < 10) c.s = Math.min(c.lane.len - 3, c.s + 24); });   // 내린 자리에 겹친 차는 앞으로
      DC.root.position.set(C.x, -DROP, C.z); DC.root.rotation.y = C.h; g.x = C.x; g.z = C.z; g.routeT = 0;
      const fx = Math.cos(C.h), fz = -Math.sin(C.h);
      g.cam.set(C.x - fx * 9.5, -DROP + 6.4, C.z - fz * 9.5); g.look.set(C.x + fx * 4, -DROP + 0.6, C.z + fz * 4);
      setFlash(true); later(() => setFlash(false), 280);
      say(sk.dest === 'grand' ? VOICE.advSkipGrand() : sk.dest === 'home' ? VOICE.advSkipHome() : VOICE.advSkipThere());
    };
    // 다시 열었을 때 운전하던 자리에서 (가족이 탄 채로)
    const restoreCar = (sv) => {
      if (!DC || !onRoad(sv.x, sv.z, 0.5)) return false;
      Object.assign(g, { mode: 'drive', x: sv.x, z: sv.z, holding: false, restored: true, engineOn: true, yunaIn: true, petIn: true, outside: true, camDrive: true, path: [], pending: null });
      g.y = -DROP; g.el.floor = 1; E.disp.draw('1'); setOutside(1);
      Object.assign(C, { x: sv.x, z: sv.z, h: sv.h || 0, v: 0, steer: 0 });
      DC.root.position.set(C.x, -DROP, C.z); DC.root.rotation.y = C.h;
      A1.seated = A2.seated = true; DC.setSeat('fl', 'dad');
      if (sv.grandIn) { AGP.seated = AGM.seated = true; g.grandIn = true; DC.setSeat('fr', 'grandpa'); DC.setSeat('rr', 'grandma'); DC.setSeat('rl', null, false); DC.setSeat('tl', 'yuna'); DC.setSeat('tr', 'mom'); }
      else { DC.setSeat('rl', 'yuna'); DC.setSeat('rr', 'mom'); }
      const fx = Math.cos(C.h), fz = -Math.sin(C.h);
      g.cam.set(C.x - fx * 9.5, -DROP + 6.4, C.z - fz * 9.5); g.look.set(C.x + fx * 4, -DROP + 0.6, C.z + fz * 4);
      return true;
    };
    const parkCar = () => {
      if (g.mode !== 'drive' && g.mode !== 'board') return;
      g.skipping = null; setSkipMap(null); g.toyPark = null;
      g.auto = null; resetGrand(); DC.setSeat('tl', null); DC.setSeat('tr', null); DC.setSeat('rl', null, true);
      Object.assign(C, { x: CAR0.x, z: CAR0.z, h: 0, v: 0, steer: 0 });
      DC.root.position.set(C.x, -DROP, C.z); DC.root.rotation.y = 0; DC.root.rotation.z = 0;
      Object.keys(DOOR).forEach(id => { DOOR[id].v = DOOR[id].t = 0; DC.setDoor(id, 0); DC.setSeat(id, null); });
      Object.keys(ctl).forEach(k => { ctl[k] = false; });
      g.scripts = []; g.tweens = [];
      Object.assign(g, { mode: 'lobby', engineOn: false, yunaIn: false, petIn: false, liftY: 0, yScale: 1, path: [], pending: null, x: carStand.x, z: carStand.z, rot: 0, holding: true });
      g.y = heightAt1(g.x, g.z);
      [A1, A2].forEach(A => { A.seated = false; A.path = []; A.reach = 0; A.lift = 0; A.mdl.root.scale.setScalar(1); });
      par.root.visible = true; par2.root.visible = false; P.x = g.x + 0.7; P.z = g.z;
      g.cam.set(g.x, g.y + 14, g.z + 9.5); g.look.set(g.x, g.y, g.z);
      if (pet) placePet();
      setFlash(true); later(() => setFlash(false), 450);
      say(VOICE.advCarOut()); audio.playFreq(1320, 'square', 0.08, 0.15);
    };

    // ── 산책 친구 (강아지·고양이): 목줄을 잡고 유나 앞쪽(엄마·아빠 반대편)에서 걷고, 멈추면 둘레를 킁킁 ──
    let pet = null;
    const PS = { x: 0, z: 0, y: 0, rot: 0, phase: 0, hop: 0, hopV: 0, wx: 0, wz: 0, wT: 0, sniff: 0 };
    const petHolder = new THREE.Group(); W.scene.add(petHolder);
    const LN = 16, lpos = new Float32Array(LN * 6), leashGeo = new THREE.BufferGeometry();
    leashGeo.setAttribute('position', new THREE.BufferAttribute(lpos, 3));
    { const idx = []; for (let i = 0; i < LN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } leashGeo.setIndex(idx); }
    const leashMat = new THREE.MeshBasicMaterial({ color: '#f03e3e', side: THREE.DoubleSide });
    const leash = new THREE.Mesh(leashGeo, leashMat); leash.frustumCulled = false; leash.visible = false; W.scene.add(leash);
    const petTapIdx = W.taps.length; W.taps.push({ stand: null, look: null, act: () => petTap() }); tapObjs.push(petHolder);
    const placePet = () => {
      const fx = Math.sin(g.rot), fz = Math.cos(g.rot);
      PS.x = g.x + fx * 0.6 + fz * 0.45 * g.pside; PS.z = g.z + fz * 0.6 - fx * 0.45 * g.pside;
      if (!nav1.freeAt(PS.x, PS.z)) { PS.x = g.x - fx * 0.5; PS.z = g.z - fz * 0.5; }
      PS.y = heightAt1(PS.x, PS.z); PS.rot = g.rot; PS.wT = 0;
    };
    const setPet = (kind, greet) => {
      if (pet) { petHolder.remove(pet.root); pet.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); pet = null; }
      g.pet = kind;
      if (kind === 'dog' || kind === 'cat') {
        pet = makePet(kind); pet.root.scale.setScalar(1.15); petHolder.add(pet.root);
        pet.root.traverse(o => { o.userData.tap = petTapIdx; });
        leashMat.color.set(kind === 'cat' ? '#4dabf7' : '#f03e3e');
        placePet(); PS.hopV = 2.2;
        if (greet) { audio.playItemSound(PET_SOUND[kind]); later(() => say(VOICE.advPetWith(kind)), 900); for (let i = 0; i < 3; i++) later(() => pop('💗', PS.x, PS.y + 0.9, PS.z), i * 150); }
      }
      g.lastUi = ''; savePos();
    };
    const petTap = () => {
      if (!pet) return;
      PS.hopV = 2.4; audio.playItemSound(PET_SOUND[g.pet]); g.happyUntil = g.t + 1;
      for (let i = 0; i < 3; i++) later(() => pop('💗', PS.x + (Math.random() - 0.5) * 0.4, PS.y + 0.9, PS.z), i * 140);
    };
    // ── 나무 밑 도토리·밤: 누르면 그 옆으로 걸어가 줍는다 ──
    const pocketNow = loadPocket();
    const nuts = [];
    {
      const kinds = SEASON_FINDS[SEASON];
      const trees = OUT.trees.filter(tr => OUT.inside(tr.x, tr.z) && (SEASON !== 'spring' || tr.c * 7.3 % 1 < 0.4)), shuf = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const near = shuf(trees.filter(tr => Math.hypot(tr.x - 4, tr.z + 10) < 55)), far = shuf(trees.filter(tr => Math.hypot(tr.x - 4, tr.z + 10) >= 55));
      const ringGeo = new THREE.RingGeometry(0.46, 0.6, 32).rotateX(-Math.PI / 2), hitGeo = new THREE.SphereGeometry(1.0, 8, 6);
      const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
      [...near.slice(0, 12), ...far.slice(0, 26)].forEach(tr => {
        const kind = kinds[Math.floor(Math.random() * kinds.length)], a = Math.random() * Math.PI * 2, rr = 0.6 + Math.random() * 0.9;
        let p = { x: tr.x + Math.cos(a) * rr, z: tr.z + Math.sin(a) * rr };
        if (kind === 'cicada') p = { x: tr.x, z: tr.z + 0.62 * tr.s };   // 매미 허물: 나무줄기 남쪽 (카메라 쪽)에 붙어 있음
        else if (!nav1.freeAt(p.x, p.z)) { p = nav1.nearestFreePoint(p.x, p.z); if (!p) return; }
        const n = makeFind(kind);
        if (kind === 'cicada') { n.root.position.set(tr.x, -DROP + 0.85 * tr.s, tr.z + 0.17 * tr.s); n.root.rotation.x = -0.15; }
        else { n.root.position.set(p.x, -DROP + 0.02, p.z); n.root.rotation.y = Math.random() * Math.PI * 2; }
        W.lobbyG.add(n.root);
        const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.8, depthWrite: false })); ring.position.set(p.x, -DROP + 0.03, p.z); W.lobbyG.add(ring);   // 반짝이는 동그라미 (위에서도 찾기 쉽게)
        const hit = new THREE.Mesh(hitGeo, hitMat); hit.position.set(p.x, -DROP + (kind === 'cicada' ? 0.85 * tr.s : 0.3), p.z); W.lobbyG.add(hit);
        const st = nav1.nearestFreePoint(p.x, p.z + 0.45) || nav1.nearestFreePoint(p.x, p.z) || p;
        const nut = { kind, x: p.x, z: p.z, root: n.root, ring, hit, taken: false, ph: Math.random() * 6 };
        nuts.push(nut);
        const taps = addTap([n.root, hit], [st.x, st.z], [p.x, p.z], () => pickNut(nut)); nut.tap = taps[0].userData.tap; tapObjs.push(...taps);
      });
    }
    const pickNut = (nut) => {
      if (nut.taken) return;
      nut.taken = true; g.pickUntil = g.t + 0.9; g.focusUntil = g.t + 2.8;
      later(() => {
        nut.root.visible = false; nut.ring.visible = false; nut.hit.visible = false;
        audio.playPopSound(); [660, 880, 1175].forEach((f, i) => later(() => audio.playFreq(f, 'triangle', 0.12, 0.25), i * 90));
        pocketNow[nut.kind] = (pocketNow[nut.kind] || 0) + 1;
        try { localStorage.setItem(POCKET_KEY, JSON.stringify(pocketNow)); } catch { /* 저장 못 해도 괜찮음 */ }
        setFound({ kind: nut.kind, key: g.t }); say(VOICE.advPick(nut.kind)); g.happyUntil = g.t + 1.6;
        later(() => { setFound(null); setPocket({ ...pocketNow }); BASKET.refresh(pocketNow); }, 2600);
      }, 450);
    };
    let WALK = null;   // 놀이터 · 꽃 · 이웃 · 다람쥐 · 날씨 (AdventureWalk.js, 아래 goTo 뒤에 만듦)
    BASKET.refresh(pocketNow);
    // 집 안 보물 바구니: 누르면 앞으로 가서 '유나가 주워 온 보물들이에요!'
    tapObjs.push(...addTap([BASKET.root], [BASKET.x - 0.55, BASKET.z], [BASKET.x, BASKET.z], () => {
      const n = BASKET.refresh(pocketNow); audio.playPopSound(); g.happyUntil = g.t + 1.4;
      say(n ? VOICE.advTreasure() : VOICE.advTreasureEmpty());
      if (n) Object.keys(FIND_INFO).filter(k => pocketNow[k] > 0).slice(0, 4).forEach((k, i) => later(() => pop({ acorn: '🌰', chestnut: '🌰', leaf: '🍁', petal: '🌸', cicada: '🦗', pinecone: '🌲' }[k], BASKET.x, 0.9, BASKET.z), i * 180));
    }));

    const openPet = () => { if (g.mode !== 'lobby') return; g.path = []; g.pending = null; setPetPick(true); say(VOICE.advPetAsk()); };

    const kickBall = () => {
      const b = W.ball.position, d = Math.hypot(b.x - g.x, b.z - g.z);
      if (d > 0.9) { goTo(b.x - (b.x - g.x) / d * 0.45, b.z - (b.z - g.z) / d * 0.45, () => kickBall()); return; }
      const dx = (b.x - g.x) / (d || 1), dz = (b.z - g.z) / (d || 1);
      g.ball.vx = dx * 3.2 + (Math.random() - 0.5); g.ball.vz = dz * 3.2 + (Math.random() - 0.5); g.ball.hop = 2.2;
      audio.playFreq(180, 'sine', 0.12, 0.5); audio.playNoise(0.06, 0.3, 900, 1); once('ball', () => say(VOICE.advBall()));
    };
    const pressCall = () => {
      g.pressT = g.t; audio.playFreq(1200, 'sine', 0.08, 0.3);
      if (g.el.state !== 'idle') return;
      W.callMat.emissive.set('#ff9f1c'); W.callMat.color.set('#ffe8a3');
      g.el.state = 'coming'; say(VOICE.advCalled());
    };

    // ── 걷기 ──
    const goTo = (x, z, then) => {
      if (g.mode !== 'home' && g.mode !== 'lobby') return;
      if (WALK) WALK.stopAct();   // 놀이 중이면 내려와서 간다
      const p = (g.mode === 'lobby' ? nav1 : nav14).find(g.x, g.z, x, z);
      g.path = p; g.pending = then || null;
      if (p.length) { const e = p[p.length - 1]; marker.position.set(e.x, (g.mode === 'lobby' ? heightAt1(e.x, e.z) : 0) + 0.02, e.z); g.markerT = g.t; }
      else if (then) then();
    };
    const goTap = (i) => {
      const tp = W.taps[i]; if (!tp) return;
      if (WALK && WALK.tapDuring(tp)) return;   // 그네 타는 중에 그네를 또 누르면 더 높이 등
      if (!tp.stand) { tp.act(); return; }
      const arrive = () => { g.rot = Math.atan2(tp.look[0] - g.x, tp.look[1] - g.z); tp.act(); };
      if (Math.hypot(tp.stand[0] - g.x, tp.stand[1] - g.z) < 0.3) arrive(); else goTo(tp.stand[0], tp.stand[1], arrive);
    };
    WALK = buildWalk({
      W, OUT, nav: nav1, Y: -DROP, g, yuna, par, P, PN, audio, say, pop, later, addTap, tapObjs, goTo, VOICE, season: SEASON, makePerson: makeParent,
      keepClear: [[F1X0 - ST - 4, LZ0 - 5, F1X1 + ST + 6, F1Z1 + 5], [HB.x1 - 0.2, HB.z0 - 1.5, PK_X1 + 0.3, HB.z1 + 1.5], GATE.clear],
      getPocket: () => pocketNow,
      usePocket: (k) => { pocketNow[k] = Math.max(0, (pocketNow[k] || 0) - 1); try { localStorage.setItem(POCKET_KEY, JSON.stringify(pocketNow)); } catch { /* 무시 */ } setPocket({ ...pocketNow }); BASKET.refresh(pocketNow); },
      onWeather: (w) => setWx(w), onFlowers: (f) => setFlowers(f),
      openChalk: (ck) => setChalk(ck), closeChalkUi: () => setChalk(null), meow: () => audio.playItemSound(PET_SOUND.cat)
    });
    const gateBlocks = (x, z) => {
      if (g.mode !== 'home') return false;
      // 엘리베이터 문
      for (const e of W.elevs) if (z > LZ0 - 0.35 && z < LZ0 + 0.25 && Math.abs(x - e.xc) < 0.55 && !(e === E && e.door > 0.85 && g.el.state === 'open')) {
        if (g.t - g.knockT > 4) { g.knockT = g.t; if (g.el.state === 'idle') say(VOICE.advCallHint()); }
        return true;
      }
      for (const gt of W.gates) {
        const [x0, z0, x1, z1] = gt.r;
        if (x < x0 || x > x1 || z < z0 || z > z1) continue;
        const d = W.doors[gt.door];
        if (gt.needShoes && !g.shoes) {   // 신발이 없으면 멈추고 신발 고르기 창을 연다
          const goal = g.path[g.path.length - 1]; if (goal) g.afterShoes = goal;
          if (!g.picking) { g.picking = true; setShoePick(true); say(VOICE.advShoesNeed()); }
          g.path = []; g.pending = null; return true;
        }
        if (d.target === 0) { d.target = 1; audio.playNoise(0.25, 0.18, gt.door === 'mid' ? 1400 : 500, 0.7); if (gt.door === 'front') audio.playFreq(140, 'triangle', 0.15, 0.3); }
        if (d.open < 0.75) return true;
      }
      return false;
    };

    // ── 엘리베이터 ──
    const setOutside = (n) => { W.floorG.visible = n !== 1; W.lobbyG.visible = n === 1; W.floorSign.mesh.visible = n !== 1; if (n !== 1) W.floorSign.set(n); };
    const ding = () => { audio.playFreq(1046, 'sine', 0.35, 0.35); later(() => audio.playFreq(784, 'sine', 0.5, 0.35), 220); };
    const doorSound = () => audio.playNoise(0.7, 0.16, 420, 0.5);
    const pressFloor = (n) => {
      if (g.mode !== 'ride' || g.el.state !== 'open') return;
      g.pressT = g.t; audio.playFreq(1200, 'sine', 0.08, 0.3);
      if (n === Math.round(g.el.floor)) { say(VOICE.advHere(n)); return; }
      g.el.target = n; g.el.state = 'closing'; doorSound(); say(VOICE.advGo(n));
    };
    // 🛴 킥보드: 유나는 의자에 앉고 같이 걷던 사람(par, 엄마로 바뀌었으면 par2 가 par 자세를 따라 함)이 뒤에서 손잡이를 밀어 준다 (단지 밖에서만)
    const SC = makeScooter(); SC.root.visible = false; W.lobbyG.add(SC.root); SC.root.scale.setScalar(1.15);
    // 킥보드 탈 때 쓰는 헬멧 (킥보드와 같은 로즈 핑크 + 흰 줄 + 숨구멍 + 챙 + 턱끈)
    const HELMET = new THREE.Group(); HELMET.visible = false; yuna.head.add(HELMET);
    { const M = (c) => new THREE.MeshLambertMaterial({ color: c }), add = (geo, mat, x, y, z, r, sc) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (r) m.rotation.set(...r); if (sc) m.scale.set(...sc); m.castShadow = true; HELMET.add(m); return m; };
      const pink = M('#e6a2ad'), white = M('#ffffff'), dark = M('#26262b');
      add(new THREE.SphereGeometry(0.245, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), pink, 0, 0.03, -0.02, [-0.18, 0, 0], [1, 0.95, 1.08]);
      add(new THREE.TorusGeometry(0.243, 0.012, 6, 30), M('#c9707f'), 0, 0.03, -0.02, [Math.PI / 2 - 0.18, 0, 0], [1, 1.08, 1]);   // 아래 테두리
      [-0.07, 0.07].forEach(x => add(new THREE.BoxGeometry(0.035, 0.012, 0.42), white, x, 0.262, -0.04, [-0.18, 0, 0]));   // 흰 줄 두 개
      [-1, 1].forEach(k => add(new THREE.BoxGeometry(0.06, 0.012, 0.025), dark, k * 0.16, 0.2, -0.02, [0, 0, k * 0.65]));   // 숨구멍
      add(new THREE.SphereGeometry(0.11, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.3), pink, 0, 0.1, 0.2, [1.35, 0, 0], [1.25, 1, 0.5]);   // 앞 챙
      [-1, 1].forEach(k => add(new THREE.CylinderGeometry(0.007, 0.007, 0.2, 6), dark, k * 0.13, -0.09, 0.02, [0.15, 0, k * -0.35]));   // 턱끈
      add(new THREE.BoxGeometry(0.05, 0.03, 0.02), dark, 0, -0.18, 0.09);   // 버클
    }
    const toggleScoot = () => {
      if (g.mode !== 'lobby' || !g.outside || g.y > -0.8) return;
      const wk = WALK ? WALK.weather().kind : 'clear';
      if (!g.scoot && (wk === 'rain' || wk === 'snow')) { audio.playFreq(330, 'sine', 0.2, 0.3); say(VOICE.advScootWet(wk)); return; }   // 비 · 눈 오는 날은 못 탄다
      if (g.trip) return;
      if (WALK) WALK.stopAct();
      g.scoot = !g.scoot; g.path = []; g.pending = null;
      audio.playFreq(g.scoot ? 880 : 520, 'sine', 0.12, 0.3);
      say(g.scoot ? VOICE.advScootOn(g.momSwap ? 'mom' : PK) : VOICE.advScootOff());
    };
    // ── 🎒 어린이집 가기: 420동 뒷길(서쪽 x≈-9 산책로)을 따라 엄마 손 잡고 한라어린이집까지 → 선생님 마중 → 교실(DaycareRoom) ──
    // 아빠와 나와 있었으면 아빠는 회사에 가고 엄마(par2)가 같이 간다: g.momSwap 동안 par 자세를 par2 가 그대로 따라 하고 par 는 숨긴다
    const DCARE = LMK.find(l => l.kind === 'daycare' && l.st) || null;
    const TEACH = makeDaycareTeacher(); TEACH.root.visible = false; W.scene.add(TEACH.root); dressParent(TEACH, 'teacher', { lambert: true, cast: true }).catch(() => {});
    const TS = { x: 0, z: 0, rot: 0, tx: 0, tz: 0, wave: 0, phase: 0 };
    const pathLen = (pts, x, z) => { let L = 0, px = x, pz = z; pts.forEach(p => { L += Math.hypot(p.x - px, p.z - pz); px = p.x; pz = p.z; }); return L; };
    const startSchool = () => {
      if (g.mode !== 'lobby' || !g.outside || g.y > -0.8 || g.trip || !DCARE) return;
      if (WALK) WALK.stopAct();
      if (g.scoot) g.scoot = false;
      g.wide = false; g.tourUntil = 0; g.holding = true;
      if (PK === 'dad' && !g.momSwap) { g.momSwap = true; say(VOICE.advSchoolDad()); } else say(VOICE.advSchoolGo());
      const pts = [];
      if (g.x > -6) { const b = nav1.nearestFreePoint(-9.5, clamp(g.z, -150, 55)); if (b) pts.push(...nav1.find(g.x, g.z, b.x, b.z)); }   // 먼저 420동 뒷길로
      const from = pts.length ? pts[pts.length - 1] : { x: g.x, z: g.z };
      pts.push(...nav1.find(from.x, from.z, DCARE.st.x, DCARE.st.z));
      if (!pts.length) pts.push({ x: DCARE.st.x, z: DCARE.st.z });
      g.path = pts; g.pending = arriveSchool;
      g.trip = { stage: 'walk', total: pathLen(pts, g.x, g.z), mid: false };
      showTeacher();   // 선생님은 계단 아래 입구 앞에서 기다린다
      audio.playFreq(880, 'sine', 0.12, 0.15); later(() => audio.playFreq(1175, 'sine', 0.2, 0.15), 120);
    };
    const skipSchool = () => {
      if (!g.trip || g.trip.stage !== 'walk') return;
      const pts = [[g.x, g.z], ...g.path.map(p => [p.x, p.z])];
      g.path = []; g.pending = null; g.trip.stage = 'skip';
      setSkipMap({ walk: true, trip: true, title: '슝~ 한라어린이집으로!', mark: '🧸', pts, from: pts[0], i: 0, j: pts.length - 1, dest: 'home', key: g.t });
      audio.playFreq(880, 'sine', 0.12, 0.15); later(() => audio.playFreq(1320, 'sine', 0.2, 0.15), 120);
    };
    const finishSchoolSkip = () => {
      setSkipMap(null);
      if (!g.trip || g.trip.stage !== 'skip' || g.mode !== 'lobby') return;
      const st = DCARE.st, dx = st.x - g.x, dz = st.z - g.z;
      g.x = st.x; g.z = st.z; g.y = heightAt1(g.x, g.z); P.x += dx; P.z += dz; g.cam.x += dx; g.cam.z += dz; g.look.set(g.x, g.y, g.z);
      if (g.pet === 'dog' || g.pet === 'cat') placePet();
      setFlash(true); later(() => setFlash(false), 280);
      arriveSchool();
    };
    // 도착: 대문이 열리고 → 엄마 손 잡고 ㄱ자 계단을 내려감 → 아래에서 기다리던 선생님께 인사 → 엄마 빠이빠이 → 선생님과 반지하 입구로
    const showTeacher = () => { const tp = YARD.teacher; Object.assign(TS, { x: tp.x, z: tp.z, tx: tp.x, tz: tp.z, rot: Math.atan2(YARD.down[4].x - tp.x, YARD.down[4].z - tp.z), wave: 0 }); TEACH.root.visible = true; };
    function arriveSchool() {
      if (!g.trip) return;
      g.trip.stage = 'gate'; g.holding = true; g.rot = Math.atan2(YARD.down[0].x - g.x, YARD.down[0].z - g.z);
      showTeacher(); g.trip.gateT = g.t + 0.8; g.trip.doorT = null;
      say(VOICE.advSchoolArrive()); audio.playFanfare();
      later(() => { audio.playFreq(330, 'triangle', 0.35, 0.12); later(() => audio.playFreq(392, 'triangle', 0.25, 0.1), 200); }, 800);   // 끼익~ 대문
      later(() => { if (!g.trip) return; g.trip.stage = 'down'; g.path = YARD.down.map(p => ({ x: p.x, z: p.z })); g.pending = atBottom; say(VOICE.advDcStairs()); }, 2600);
    }
    function atBottom() {
      if (!g.trip) return;
      g.trip.stage = 'greet'; g.rot = Math.atan2(TS.x - g.x, TS.z - g.z);
      later(() => { if (!g.trip) return; TS.wave = g.t + 2.5; g.trip.bowUntil = g.t + 1.4; say(VOICE.advTeacherHi()); for (let i = 0; i < 3; i++) later(() => pop(['👋', '💗'][i % 2], TS.x, g.y + 2.1, TS.z), i * 160); }, 300);
      later(() => { if (!g.trip) return; g.trip.stage = 'bye'; g.holding = false; g.trip.byeT = g.t; say(VOICE.advSchoolBye()); g.happyUntil = g.t + 1.5; }, 5000);
      later(() => { if (!g.trip) return; g.trip.stage = 'in'; g.trip.doorT = g.t; audio.playFreq(660, 'sine', 0.1, 0.15); g.path = [{ x: YARD.doorIn.x, z: YARD.doorIn.z }, { x: YARD.doorInside.x, z: YARD.doorInside.z }]; g.pending = null; TS.tx = YARD.doorInside.x; TS.tz = YARD.doorInside.z; }, 8600);
      later(() => { if (!g.trip) return; g.trip.stage = 'class'; setFlash(true); later(() => setFlash(false), 280); g.inClass = true; setClassOpen(true); savePos(); }, 10600);
    }
    // 하원: 반지하 입구에서 엄마 만나기 → 선생님 빠이빠이 → 엄마 손 잡고 계단을 올라가 대문 밖으로
    const leaveSchool = () => {
      setClassOpen(false); g.inClass = false;
      if (!g.trip) return;
      const din = YARD.doorIn, up = [...YARD.down].reverse().concat([YARD.front]);
      g.x = din.x; g.z = din.z; g.y = heightAt1(g.x, g.z); g.rot = Math.atan2(up[0].x - g.x, up[0].z - g.z); g.path = []; g.pending = null; g.holding = true;
      P.x = YARD.momWait.x; P.z = YARD.momWait.z; P.yy = heightAt1(P.x, P.z);
      g.cam.set(g.x, g.y + 14, g.z + 9.5); g.look.set(g.x, g.y, g.z);
      showTeacher(); TS.wave = g.t + 3.5; g.trip.doorT = g.t - 1; g.trip.gateT = g.t - 2;
      g.trip.stage = 'home'; g.happyUntil = g.t + 1.6; say(VOICE.advPickup());
      later(() => { if (!g.trip) return; g.trip.doorT = null; g.path = up.map(p => ({ x: p.x, z: p.z })); g.pending = () => { if (!g.trip) return; g.trip.gateT = null; audio.playFreq(330, 'triangle', 0.2, 0.1); later(() => { TEACH.root.visible = false; YARD.setGate(0); g.trip = null; }, 600); }; }, 3600);
      later(() => { TS.wave = g.t + 2.5; }, 6000);
    };
    // 단지를 돌아다니다가 420동 앞(아빠 차 세워 둔 자리 옆)으로 바로 돌아온다
    const HOME_FRONT = carStand || nav1.nearestFreePoint(HB.x1 + 0.6, (PK_GAP[0] + PK_GAP[1]) / 2) || { x: HB.x1 + 0.6, z: (PK_GAP[0] + PK_GAP[1]) / 2 };   // 아빠 차 세워 둔 자리 옆
    const goHomeBld = () => {
      if (g.mode !== 'lobby' || !g.outside || g.homeJump || g.trip) return;
      if (WALK) WALK.stopAct();
      // 걸어가지 않고 지도에서 슝~ (자동차 건너뛰기처럼): 갈 길을 지도에 그리고 끝나면 그 자리로
      const path = nav1.find(g.x, g.z, HOME_FRONT.x, HOME_FRONT.z), pts = [[g.x, g.z], ...path.map(p => [p.x, p.z])];
      if (pts.length < 2) pts.push([HOME_FRONT.x, HOME_FRONT.z]);
      g.wide = false; g.tourUntil = 0; g.path = []; g.pending = null; g.homeJump = true;
      setSkipMap({ walk: true, pts, from: pts[0], i: 0, j: pts.length - 1, dest: 'home', key: g.t });
      audio.playFreq(880, 'sine', 0.12, 0.15); later(() => audio.playFreq(1320, 'sine', 0.2, 0.15), 120);
      say(VOICE.advGoHome());
    };
    const finishHomeJump = () => {
      setSkipMap(null);
      if (!g.homeJump) return; g.homeJump = false;
      if (g.mode !== 'lobby') return;
      const dx = HOME_FRONT.x - g.x, dz = HOME_FRONT.z - g.z;
      g.x = HOME_FRONT.x; g.z = HOME_FRONT.z; g.path = []; g.pending = null;
      g.rot = Math.atan2(carC[0] - g.x, carC[1] - g.z);
      g.y = heightAt1(g.x, g.z); P.x += dx; P.z += dz;
      if (!g.holding || !nav1.freeAt(P.x, P.z)) { P.x = g.x + 0.7; P.z = g.z; }
      g.cam.x += dx; g.cam.z += dz; g.look.set(g.x, g.y, g.z);
      if (g.pet === 'dog' || g.pet === 'cat') placePet();
      setFlash(true); later(() => setFlash(false), 280);
    };
    // ── 🛒 슈퍼 가기: 지도에서 슝~ 정문 옆 세븐일레븐 앞으로 → 문 열고 들어가 장보기(ConvenienceStore) ──
    const SHOP = LMK.find(l => l.kind === 'shop' && l.st) || null;
    const startShop = () => {
      if (g.mode !== 'lobby' || !g.outside || g.homeJump || g.shopJump || g.trip || g.inShop || !SHOP) return;
      if (WALK) WALK.stopAct();
      if (g.scoot) g.scoot = false;
      const st = SHOP.st, path = nav1.find(g.x, g.z, st.x, st.z), pts = [[g.x, g.z], ...path.map(p => [p.x, p.z])];
      if (pts.length < 2) pts.push([st.x, st.z]);
      g.wide = false; g.tourUntil = 0; g.path = []; g.pending = null; g.shopJump = true;
      setSkipMap({ walk: true, shop: true, pts, from: pts[0], i: 0, j: pts.length - 1, dest: 'shop', mark: '🏪', title: '슝~ 세븐일레븐으로!', key: g.t });
      audio.playFreq(880, 'sine', 0.12, 0.15); later(() => audio.playFreq(1320, 'sine', 0.2, 0.15), 120);
      say(VOICE.storeGo());
    };
    const finishShopJump = () => {
      setSkipMap(null);
      if (!g.shopJump) return; g.shopJump = false;
      if (g.mode !== 'lobby' || !SHOP) return;
      const st = SHOP.st, dx = st.x - g.x, dz = st.z - g.z;
      g.x = st.x; g.z = st.z; g.path = []; g.pending = null; g.y = heightAt1(g.x, g.z);
      const look = SHOP.show || SHOP.c; g.rot = Math.atan2(look[0] - g.x, look[1] - g.z);
      P.x += dx; P.z += dz; if (!g.holding || !nav1.freeAt(P.x, P.z)) { P.x = g.x + 0.7; P.z = g.z; }
      g.cam.x += dx; g.cam.z += dz; g.look.set(g.x, g.y, g.z);
      if (g.pet === 'dog' || g.pet === 'cat') placePet();
      g.showAt = look; g.showUntil = g.t + 3; g.happyUntil = g.t + 1.2;
      setFlash(true); later(() => setFlash(false), 280);
      later(() => { if (g.mode !== 'lobby') return; setFlash(true); later(() => setFlash(false), 280); g.inShop = true; setShopOpen(true); }, 1400);   // 문 앞에서 잠깐 → 안으로
    };
    const leaveShop = (bought) => {
      setShopOpen(false); g.inShop = false;
      if (SHOP) { const look = SHOP.show || SHOP.c; g.rot = Math.atan2(g.x - look[0], g.z - look[1]); }
      setFlash(true); later(() => setFlash(false), 280);
      if (bought && bought.length) { g.happyUntil = g.t + 2; say(VOICE.storeBye()); for (let i = 0; i < Math.min(5, bought.length); i++) later(() => pop(STORE_BY_ID[bought[i]].emoji, g.x, g.y + 1.7, g.z), 300 + i * 220); }
      else say(VOICE.storeOut());
    };
    const toggleWide = () => { g.wide = !g.wide; g.tourUntil = 0; audio.playFreq(g.wide ? 700 : 520, 'sine', 0.12, 0.3); };
    const reset = () => { g.noSave = true; try { localStorage.removeItem(POS_KEY); } catch { /* 무시 */ } };
    const pickPet = (kind) => { setPetPick(false); setPet(kind, true); };
    apiRef.current = { goToy, leaveToy, goYongin, leaveYongin, leaveSamik, rentToys: (ids) => { saveRented(ids); applyHomeToys(ids); }, startShop, finishShopJump, leaveShop, startSchool, skipSchool, finishSchoolSkip, leaveSchool, toggleScoot, closeChalk: () => { setChalk(null); WALK.closeChalk(); }, goHomeBld, finishHomeJump, openPocket: () => setPocketOpen(true), pressFloor, pickShoe, closePick, toggleWide, reset, pickPet, openPet, closePet: () => { setPetPick(false); if (!g.pet) g.pet = 'none'; },
      ctl: (k, v) => { if (g.mode === 'drive' || !v) ctl[k] = v; }, stick: (x, y) => { ctl.ax = x; ctl.ay = y; }, honk, parkCar, goGrand, startSkip, finishSkip,
      toggleView: () => { if (g.mode !== 'drive' || !CAB) return; g.inCar = !g.inCar; if (g.inCar) syncCabin(); audio.playFreq(g.inCar ? 880 : 660, 'sine', 0.08, 0.15); },
      dadSongAsk: () => say(VOICE.advSongAsk()) };
    // 키보드로도 운전 (화살표 · WASD · 스페이스 빵빵)
    const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
    const onKey = (e) => {
      if (g.mode !== 'drive') return;
      const k = KEYS[e.code]; if (k) { ctl[k] = e.type === 'keydown'; e.preventDefault(); }
      else if (e.code === 'Space' && e.type === 'keydown' && !e.repeat) { honk(); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
    const onOpen = () => {
      const n = Math.round(g.el.floor);
      if (g.mode === 'home') { W.callMat.emissive.set('#000000'); W.callMat.color.set('#f8f9fa'); say(VOICE.advArrive()); return; }
      if (n === 1) {
        g.mode = 'exit'; g.path = [{ x: EX1, z: LZ0 + 0.9 }, { x: EX1 - 0.3, z: LZ0 + 1.5 }];
        g.pending = () => { g.mode = 'lobby'; g.rot = -Math.PI / 2; };
        say(VOICE.advLobby());
      } else say(VOICE.advWrong(n));
    };
    const stepElevator = (dt) => {
      const el = g.el;
      if (el.state === 'coming' || el.state === 'moving') {
        const tgt = el.state === 'coming' ? HOME : el.target, dir = Math.sign(tgt - el.floor);
        el.floor += dir * dt / 0.55;
        if (g.t - el.humT > 0.5) { el.humT = g.t; audio.playFreq(62, 'sine', 0.55, 0.22); }
        if ((dir > 0 && el.floor >= tgt) || (dir < 0 && el.floor <= tgt) || dir === 0) {
          el.floor = tgt; if (el.state === 'moving') setOutside(tgt);
          el.state = 'opening'; ding(); later(doorSound, 350);
        }
      } else if (el.state === 'opening') { E.door = Math.min(1, E.door + dt / 1.1); if (E.door >= 1) { el.state = 'open'; onOpen(); } }
      else if (el.state === 'closing') { E.door = Math.max(0, E.door - dt / 1.1); if (E.door <= 0) el.state = 'moving'; }
      E.leaves.forEach((m, k) => { m.position.x = E.xc + (k ? 1 : -1) * (0.25 + E.door * 0.48); });
      const n = Math.round(el.floor);
      E.disp.draw(el.state === 'coming' || el.state === 'moving' ? `${(el.state === 'coming' ? HOME : el.target) > el.floor ? '▲' : '▼'}${n}` : `${n}`);
    };

    // 밖에 나오면 한 번: 오늘 날씨 → 계절에 주울 것 (날씨를 아직 못 받았으면 받은 뒤에)
    const sayWeather = (ms) => later(() => {
      if (g.said.wx || g.mode !== 'lobby') return; g.said.wx = true;
      const w = WALK.weather(), night = new Date().getHours() >= 19 || new Date().getHours() < 6;
      say(VOICE.advWeather(night && w.kind === 'clear' ? 'night' : w.snowy && w.kind !== 'snow' ? 'snowy' : w.kind));
      later(() => { if (g.mode === 'lobby' && !g.act) say(w.temp <= 3 ? VOICE.advCold() : w.temp >= 29 ? VOICE.advHot() : VOICE.advSeason(SEASON)); }, 4800);
      if (w.temp <= 3) later(() => { if (g.mode === 'lobby' && !g.act) say(VOICE.advSeason(SEASON)); }, 9500);
    }, ms);
    // ── 지난번 위치 저장 · 거기서 시작 (집 안·복도 = home, 1층·단지 = out. 엘리베이터 안은 저장하지 않음) ──
    const savePos = () => {
      if (g.noSave) return;
      const ax = g.act && g.act.exit ? g.act.exit : g;
      const area = g.inClass ? 'class' : g.mode === 'lobby' ? 'out' : g.mode === 'home' ? 'home' : g.mode === 'drive' ? 'car' : null;   // class: 어린이집 교실에서 끄면 다음에도 교실에서
      const tp = g.inYg ? { x: YG.x, z: YG.z, h: YG.h } : g.toyPark && TOYC ? { x: TOY.park[0] - TOYC.dir[0] * 1.5, z: TOY.park[1] - TOYC.dir[1] * 1.5, h: Math.atan2(TOYC.dir[1], -TOYC.dir[0]) } : null;   // 가족센터 안에서 끄면 다음엔 건물 앞 찻길에서
      const car = area === 'car' ? { x: +(tp ? tp.x : C.x).toFixed(2), z: +(tp ? tp.z : C.z).toFixed(2), h: +(tp ? tp.h : C.h).toFixed(3), grandIn: !!g.grandIn } : {};
      if (area) try { localStorage.setItem(POS_KEY, JSON.stringify({ area, x: +ax.x.toFixed(2), z: +ax.z.toFixed(2), rot: +g.rot.toFixed(2), shoes: g.shoes || null, pet: g.pet || null, ...car })); } catch { /* 저장 못 해도 괜찮음 */ }
    };
    {
      let sv = null; try { sv = JSON.parse(localStorage.getItem(POS_KEY) || 'null'); } catch { sv = null; }
      if (sv && Number.isFinite(sv.x) && Number.isFinite(sv.z)) {
        const sp = sv.shoes && W.shoePairs.find(o => o.id === sv.shoes);
        if (sp) { g.shoes = sp.id; sp.grp.visible = false; yuna.wearShoes(sp); }
        if (sv.area === 'car' && restoreCar(sv)) { /* 운전하던 자리에서 */ }
        else if (sv.area === 'class' && DCARE) {   // 어린이집 교실에서 껐으면 교실에서 (하원하면 어린이집 문 앞)
          const st = DCARE.st;
          Object.assign(g, { mode: 'lobby', x: st.x, z: st.z, rot: sv.rot || 0, holding: true, restored: true, inClass: true, trip: { stage: 'class', total: 0, mid: true } });
          if (PK === 'dad') g.momSwap = true;   // 아빠는 회사에 가고 엄마가 데리러 온다
          g.y = heightAt1(g.x, g.z); g.outside = g.y < -0.8;
          g.el.floor = 1; E.disp.draw('1'); setOutside(1);
          P.x = g.x + 0.7; P.z = g.z;
          g.cam.set(g.x, g.y + 14, g.z + 9.5); g.look.set(g.x, g.y, g.z);
          setClassOpen(true);
        }
        else if (sv.area === 'out' && nav1.freeAt(sv.x, sv.z)) {
          Object.assign(g, { mode: 'lobby', x: sv.x, z: sv.z, rot: sv.rot || 0, holding: true, restored: true });
          g.y = heightAt1(g.x, g.z); g.outside = g.y < -0.8;
          g.el.floor = 1; E.disp.draw('1'); setOutside(1);
          P.x = g.x + 0.7; P.z = g.z;
          g.cam.set(g.x, g.y + 14, g.z + 9.5); g.look.set(g.x, g.y, g.z);
        } else if (sv.area === 'home' && nav14.freeAt(sv.x, sv.z) && (g.shoes || !inCorridor(sv.x, sv.z))) {
          Object.assign(g, { x: sv.x, z: sv.z, rot: sv.rot || 0, restored: true });
          g.cam.set(g.x, 8, g.z + 6); g.look.set(g.x, 0.3, g.z);
        }
        if (sv.pet === 'dog' || sv.pet === 'cat') setPet(sv.pet, false); else if (sv.pet === 'none') g.pet = 'none';
      }
    }
    if (g.mode === 'lobby' && g.outside && !g.pet) later(() => { if (!g.pet && !g.inClass) openPet(); }, 3500);   // 단지에서 시작했는데 아직 친구를 안 골랐으면

    // ── 터치 ──
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
    ray.layers.enable(2);   // 아빠 차 겉모습
    const onDown = (e) => {
      if (g.mode !== 'home' && g.mode !== 'lobby' && g.mode !== 'drive') return;
      if (g.trip || g.inClass || g.inShop) return;   // 어린이집 가는 중에는 화면을 눌러도 길을 바꾸지 않는다
      const r = cv.getBoundingClientRect();
      ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1));
      ray.setFromCamera(ndc, camera);
      if (g.mode === 'drive') {
        if (g.inCar) return;   // 차 안 시점에서는 바닥 누르기 없음
        if (!g.grandIn && g.samSeen && ray.intersectObjects([GPA.root, GMA.root], true).length) { startPickup(); return; }   // 할머니 · 할아버지를 누르면 태우러
        plane.constant = DROP; if (ray.ray.intersectPlane(plane, hit)) driveTo(hit.x, hit.z); return;
      }
      const shown = (o) => { for (; o; o = o.parent) if (o.visible === false) return false; return true; };   // 숨긴 것(신고 간 신발 등)은 못 누름
      const hs = ray.intersectObjects(tapObjs, true).filter(h => shown(h.object) && !(h.object.userData.bRec?.fade < 0.5));   // 흐려진 동은 못 누름 (그 뒤 땅을 누른 것)
      if (g.mode === 'lobby') g.tourUntil = 0;
      if (hs.length && hs[0].object.userData.tap != null) { goTap(hs[0].object.userData.tap); return; }
      const lob = g.mode === 'lobby', out = lob || inCorridor(g.x, g.z);
      plane.constant = -g.y;
      let ok = !!ray.ray.intersectPlane(plane, hit);
      // 복도에서는 바닥이 아닌 곳(벽·하늘·먼 곳)을 눌러도 그 방향으로 몇 걸음 걸어간다
      if (out && (!ok || (!lob && Math.hypot(hit.x - g.x, hit.z - g.z) > 6))) { const d = ray.ray.direction, l = Math.hypot(d.x, d.z) || 1; hit.set(g.x + d.x / l * 4, 0, g.z + d.z / l * 4); ok = true; }
      // 땅을 눌렀어도 주울 것 바로 옆(1.3m 안)이면 그걸 누른 걸로 친다
      if (ok && lob) { let best = null, bd = 1.3; nuts.forEach(nt => { if (nt.taken || nt.kind === 'cicada' || nt.tap == null) return; const d = Math.hypot(nt.x - hit.x, nt.z - hit.z); if (d < bd) { bd = d; best = nt; } }); if (best) { goTap(best.tap); return; } }
      if (ok) { audio.playFreq(660, 'sine', 0.05, 0.15); if (lob) goTo(hit.x, hit.z, null); else goTo(clamp(hit.x, -1.5, 10), clamp(hit.z, END_Z + 0.2, 6.9), null); }
    };
    cv.addEventListener('pointerdown', onDown);
    // 자동 운전 경로: 길 위에 분홍 화살표 띠 (지나간 곳은 지우고, 화살표가 가는 쪽으로 흐름)
    const routeTex = (() => {
      const c2 = document.createElement('canvas'); c2.width = 64; c2.height = 64; const x = c2.getContext('2d');
      x.fillStyle = 'rgba(255,111,165,0.55)'; x.fillRect(0, 0, 64, 64);
      x.strokeStyle = '#ffffff'; x.lineWidth = 9; x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(22, 12); x.lineTo(42, 32); x.lineTo(22, 52); x.stroke();
      const tx = new THREE.CanvasTexture(c2); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.RepeatWrapping; return tx;
    })();
    const routeMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: routeTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    routeMesh.renderOrder = 2; routeMesh.visible = false; W.scene.add(routeMesh);
    const drawRoute = (pts) => {
      const pos = [], uv = [], RW = 0.7; let run = 0;   // 띠 반폭 0.7m, 화살표 하나 = 1.6m
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.05) continue;
        const nx = -(bz - az) / L * RW, nz = (bx - ax) / L * RW, u0 = run / 1.6, u1 = (run + L) / 1.6; run += L;
        const A = [ax + nx, az + nz], B = [bx + nx, bz + nz], Cc = [bx - nx, bz - nz], D = [ax - nx, az - nz];
        [[A, u0, 0], [B, u1, 0], [Cc, u1, 1], [A, u0, 0], [Cc, u1, 1], [D, u0, 1]].forEach(([p, u, v]) => { pos.push(p[0], 0, p[1]); uv.push(u, v); });
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      routeMesh.geometry.dispose(); routeMesh.geometry = geo; routeMesh.position.y = -DROP + 0.03;
    };
    if (import.meta.env.DEV) window.__adv = { getWalk: () => WALK, THREE, camera, renderer, scene: W.scene || null, SC, g, CAB, syncCabin, goTo, goTap, pressFloor, W, OUT, PARK, PLAN, FLEET, RAMPS, nuts, pickNut, yuna, par, P, PS, setPet, getPet: () => pet, LMK, GT, C, ctl, startBoarding, parkCar, onRoad, carBlocked, A1, A2, driveTo, ROADS, AGP, AGM, startPickup, goGrand, DEST, TR, startSkip, finishSkip, WALK, BASKET };

    // ── 매 프레임 ──
    let raf = 0, last = performance.now();
    const tmp = new THREE.Vector3();
    // 손잡기: 유나와 엄마·아빠 팔이 같은 한 점(맞잡은 손)을 가리키게 돌린다
    const hv = [0, 1, 2, 3].map(() => new THREE.Vector3()), hq = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);
    const aimArm = (arm, target) => {
      arm.parent.getWorldQuaternion(hq).invert();
      const d = hv[3].subVectors(target, arm.getWorldPosition(hv[2])).applyQuaternion(hq).normalize();
      arm.quaternion.setFromUnitVectors(DOWN, d);
    };
    // 배기 연기 (회색 동그라미 몇 개를 돌려 씀)
    const puffs = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#dee2e6', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; W.lobbyG.add(m); return m; });
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)) * (g.ts || 1); last = now; g.t += dt; const t = g.t;   // g.ts: 시험할 때만 빨리 감기. 첫 프레임 시각이 만들기 전 시각보다 앞설 수 있어 0 아래는 자름
      const w = cv.clientWidth, h = cv.clientHeight;
      if (w === 0 || h === 0) return;
      if (g.inClass || g.inShop || g.inToy || g.inYg || g.inSam) return;   // 어린이집 교실(DaycareRoom) · 편의점(ConvenienceStore)을 보는 동안은 단지를 그리지 않는다
      // 2초마다 평균 프레임 시간을 보고 해상도 조절 (늦으면 0.25씩 내리고, 아주 여유가 오래 이어지면 다시 올림)
      { const d = now - (perf.last || now); perf.last = now; if (d < 250) { perf.acc += d; perf.n++; } }   // 쉬었다 돌아온 틈(교실 · 다른 탭)은 빼고
      if (perf.acc > 2000) {
        const avg = perf.acc / perf.n; perf.acc = 0; perf.n = 0;
        if (avg > 24 && perf.cap > 1) { perf.cap = Math.max(1, perf.cap - 0.25); perf.good = 0; }
        else if (avg < 15 && perf.cap < DPR_MAX) { if (++perf.good >= 3) { perf.cap = Math.min(DPR_MAX, perf.cap + 0.25); perf.good = 0; } }
        else perf.good = 0;
      }
      const dpr = perf.cap;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }

      // 걷기
      g.moving = false;
      if (g.path.length) {
        const p = g.path[0], dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz), end = g.path[g.path.length - 1];
        g.running = g.mode === 'lobby' && !g.trip && Math.hypot(end.x - g.x, end.z - g.z) > 10;   // 단지에서 먼 곳은 뛰어간다
        const stepLen = (g.trip ? (daycarePitH(g.x, g.z) != null ? 1.5 : 3.4) : g.scoot ? (g.running ? 6.8 : 3.4) : g.outside ? (g.running ? 6.2 : 2.7) : (g.running ? 5.0 : 2.1)) * dt;   // 킥보드는 더 빨리   // 걸음 2.1m/s · 먼 곳은 뛰어서 5m/s. 단지 밖은 넓어서 조금 더 빨리 (2.7 · 6.2)
        if (d < Math.max(0.04, stepLen)) { g.x = p.x; g.z = p.z; g.path.shift(); if (!g.path.length && g.pending) { const f = g.pending; g.pending = null; f(); } }
        else {
          const nx = g.x + dx / d * stepLen, nz = g.z + dz / d * stepLen;
          const want = Math.atan2(dx, dz); let da = want - g.rot; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; g.rot += da * Math.min(1, dt * 12);
          if (!gateBlocks(nx, nz)) { g.x = nx; g.z = nz; g.moving = true; g.phase += dt * (g.running ? 16 : 11); if (g.scoot) SC.roll(stepLen); if (t - g.stepT > (g.scoot ? 0.18 : 0.3)) { g.stepT = t; audio.playNoise(g.scoot ? 0.08 : 0.03, g.scoot ? 0.03 : 0.06, g.scoot ? 180 : 320, 1); } }
        }
      }
      // 1층은 계단 높이를 따라간다
      { const gy = g.mode === 'lobby' || g.mode === 'exit' ? heightAt1(g.x, g.z) : g.mode === 'board' || g.mode === 'drive' || g.mode === 'pickup' ? -DROP : 0; g.y += (gy - g.y) * Math.min(1, dt * 14); }
      if (g.mode === 'lobby' && g.y < -0.8 && !g.outside) {
        g.outside = true; audio.playFanfare(); say(VOICE.advOutside()); g.happyUntil = g.t + 3; sayWeather(11000);
        g.tourUntil = g.t + 6.5; later(() => say(VOICE.advComplex()), 4200);   // 하늘로 올라가 단지 전체를 한 번 보여 준다
        setCelebrate(true); later(() => setCelebrate(false), 4500);
        if (!g.pet) later(() => { if (!g.pet) openPet(); }, 7500);   // 단지 구경이 끝나면 산책 친구 고르기
        for (let i = 0; i < 8; i++) later(() => pop(['🎉', '⭐', '🌳', '🎈'][i % 4], g.x + (Math.random() - 0.5) * 1.2, g.y + 1.2 + Math.random() * 0.6, g.z + (Math.random() - 0.5)), 200 + i * 180);
      }
      // 엘리베이터에 탔다
      if (g.mode === 'home' && g.el.state === 'open' && g.z < LZ0 - 0.35 && Math.abs(g.x - EX1) < 0.7) {
        g.mode = 'ride'; g.path = [{ x: EX1 + 0.3, z: LZ0 - 0.6 }]; g.pending = () => { g.rot = 0; }; say(VOICE.advInside());
      }
      // ── 아빠 차 타기 · 운전 ──
      const carMode = g.mode === 'board' || g.mode === 'drive' || g.mode === 'pickup';
      if (carMode) {
        g.scripts.forEach(sc => runScript(sc, dt));
        g.tweens = g.tweens.filter(tw => { const k = Math.min(1, (t - tw.t0) / tw.dur); tw.f(k); if (k >= 1) { if (tw.end) tw.end(); return false; } return true; });
        stepActor(A1, dt); stepActor(A2, dt);
      }
      if (g.mode !== 'home' && g.mode !== 'ride') {   // 할머니 · 할아버지 (차가 가까이 오면 손을 흔드심)
        stepActor(AGP, dt); stepActor(AGM, dt);
        const wave = !g.grandIn && carMode && Math.hypot(C.x - DEST.stand[0], C.z - DEST.stand[1]) < 40;
        [AGP, AGM].forEach((A, i) => { if (wave && !A.moving && !A.seated && g.mode !== 'pickup' || (g.mode === 'pickup' && !A.path.length && !A.seated && t < g.happyUntil)) A.mdl.arms[1].rotation.set(0, 0, 2.6 + Math.sin(t * 8 + i) * 0.35); });
        // 할머니 댁 앞에 오면 한 번 안내
        if (g.mode === 'drive' && !g.grandIn) {
          if (!g.samSeen && !g.auto && nearGrand(9) && Math.abs(C.v) < 0.6 && !g.inSam) startSamik();   // 382동 앞에 세우면 304호로
          else if (g.samSeen && !nearGrand(60)) g.samSeen = false;   // 멀리 가면 배웅도 끝 (다음엔 다시 304호로)
        }
      }
      if (DC) Object.entries(DOOR).forEach(([id, d]) => { if (d.v !== d.t) { d.v += clamp(d.t - d.v, -dt / 0.55, dt / 0.55); DC.setDoor(id, d.v); } });
      if (g.mode === 'drive' && !g.skipping && !g.toyPark) {
        // 게임패드(플레이스테이션 패드 등): 왼쪽 스틱 = 핸들·앞뒤, R2 = 앞으로, L2 = 뒤로, X(첫 버튼) = 빵빵
        let pax = 0, pay = 0, pr2 = 0, pl2 = 0;
        { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const gp of pads) { if (!gp) continue;
          const dz = (v) => (Math.abs(v) < 0.15 ? 0 : v);
          pax = dz(gp.axes[0] || 0); pay = dz(gp.axes[1] || 0); pr2 = gp.buttons[7]?.value || 0; pl2 = gp.buttons[6]?.value || 0;
          const hb = !!gp.buttons[0]?.pressed; if (hb && !g.padHorn) honk(); g.padHorn = hb; break; } }
        // 앞뒤(thr)·핸들(str) 모두 -1~1: 화살표 키 + 화면 스틱 + 패드
        let thr = clamp((ctl.up ? 1 : 0) - (ctl.down ? 1 : 0) - ctl.ay - pay + pr2 - pl2, -1, 1), str = clamp((ctl.left ? 1 : 0) - (ctl.right ? 1 : 0) - ctl.ax - pax, -1, 1);
        if (g.auto && (Math.abs(thr) > 0.2 || Math.abs(str) > 0.2)) g.auto = null;   // 직접 운전하면 자동 운전 끝
        if (g.auto) {   // 자동 운전: 앞쪽 경로점을 따라가고, 막히거나 뒤에 있으면 후진하며 돌린다
          const A = g.auto, P = A.pts, last = P[P.length - 1];
          // 경로를 따라 '지나온 거리'(A.s)를 재고, 그보다 조금 앞(속도만큼)의 점을 바라보며 부드럽게 핸들을 돌린다 (꺾이는 곳 앞에서 미리 크게 꺾지 않게)
          if (!A.cum) { A.cum = [0]; for (let k = 1; k < P.length; k++) A.cum.push(A.cum[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); A.s = 0; A.gp = {}; }
          const cum = A.cum, total = cum[P.length - 1];
          const at = (s) => { let k = 1; while (k < P.length - 1 && cum[k] < s) k++; const L0 = cum[k] - cum[k - 1] || 1, u = clamp((s - cum[k - 1]) / L0, 0, 1); return [P[k - 1][0] + (P[k][0] - P[k - 1][0]) * u, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * u]; };
          for (let pass = 0, bd = 1e9, bs = A.s; pass < 2 && bd > 6; pass++) {   // 가까운 곳에서 못 찾으면(건너뛰기 등으로 차가 옮겨졌으면) 경로 전체에서
            bd = 1e9;
            for (let k = 1; k < P.length; k++) {
              if (cum[k] < A.s - 2) continue; if (pass === 0 && cum[k - 1] > A.s + 20) break;
              const ax = P[k - 1][0], az = P[k - 1][1], dx = P[k][0] - ax, dz = P[k][1] - az, l2 = dx * dx + dz * dz || 1, u = clamp(((C.x - ax) * dx + (C.z - az) * dz) / l2, 0, 1), d = Math.hypot(ax + dx * u - C.x, az + dz * u - C.z);
              if (d < bd) { bd = d; bs = cum[k - 1] + u * Math.sqrt(l2); }
            }
            if (bs > A.s) A.s = bs; }
          // 정문 차로 점은 꼭 거친다: 아직 안 지났으면 그 너머는 보지 않음
          let cap = total, gateI = -1;
          for (let k = 0; k < P.length; k++) { const q = P[k]; if (!q[2] || A.gp[k]) continue; const d = Math.hypot(q[0] - C.x, q[1] - C.z); if (d < 1.8 || ((C.x - q[0]) * q[2] > 0 && Math.abs(C.z - q[1]) < 1)) { A.gp[k] = true; continue; } cap = cum[k]; gateI = k; break; }
          A.i = P.length - 1; for (let k = 1; k < P.length; k++) if (cum[k] > A.s + 0.3) { A.i = k; break; }
          if (gateI >= 0 && gateI < A.i) A.i = gateI;
          const dEnd = Math.hypot(last[0] - C.x, last[1] - C.z);
          const Ld = clamp(3.2 + Math.abs(C.v) * 0.45, 3.5, 9), [lx, lz] = at(Math.min(A.s + Ld, cap)), dT = Math.hypot(lx - C.x, lz - C.z);
          const diff = wrapA(Math.atan2(-(lz - C.z), lx - C.x) - C.h);
          if (A.then === 'yongin' && dEnd < 14) { g.auto = null; thr = 0; str = 0; startYongin(); }   // 큰길에 나오면 그대로 고속도로 지도로
          else if (A.then === 'toy' && dEnd < 11 && C.v > 0.5 && A.i >= P.length - 3) { g.auto = null; thr = 0; str = 0; startToyPark(); }   // 멈추지 않고 그대로 꺾어 경사로로
          else if (dEnd < 2.6 && A.i === P.length - 1) {
            g.auto = null; thr = 0; str = 0; audio.playFreq(880, 'triangle', 0.12, 0.2); later(() => audio.playFreq(1175, 'triangle', 0.15, 0.2), 120);
            if (A.then === 'pickup') later(() => { C.v = 0; startPickup(); }, 700);
            else if (A.then === 'samik') later(() => { C.v = 0; startSamik(); }, 600);
            else if (A.then === 'toy') startToyPark();
            else if (!nearGrand(14)) say(VOICE.advArrived());   // 할머니 댁 앞이면 아래 '왔어요' 안내
          }
          else {
            A.diff = diff; A.h = C.h + diff;   // 가려는 방향 (길가에 닿으면 이쪽으로 비켜 돈다)
            if (dEnd < A.best - 1 || A.i > (A.bestI || 0)) { A.best = Math.min(A.best, dEnd); A.bestI = A.i; A.bestT = t; }   // 가까워지거나 경로점을 지나면 잘 가는 중
            if (t - A.bestT > 25) g.auto = null;   // 오래 가까워지지 않으면 포기 (스틱으로 직접)
            // 방향 바꾸기: 앞으로 크게 꺾기 ↔ 막히면 반대로 꺾으며 후진 (좁은 길 세 번 꺾어 돌기)
            if (A.ph && (t > A.phUntil || (A.ph === 'fwd' && Math.abs(diff) < 0.5))) A.ph = null;
            if (!A.ph && Math.abs(diff) > 1.9) { A.ph = 'fwd'; A.phUntil = t + 2.5; }
            if (A.ph === 'rev') { thr = -0.6; str = -Math.sign(diff); }
            else if (A.ph === 'fwd') { thr = 0.45; str = Math.sign(diff); }
            else {
              const ms = Math.abs(C.v) < 3 ? 0.78 : Math.abs(C.v) < 7 ? 0.6 : 0.4;
              str = clamp(Math.atan(2 * 2.89 * Math.sin(diff) / Math.max(dT, 2)) / ms, -1, 1);   // 바라보는 점을 지나는 원을 따라 (pure pursuit)
              thr = clamp(dEnd / 12, 0.3, 1) * (Math.abs(diff) > 0.7 ? 0.5 : 1);
              // 꺾이는 곳 앞에서는 미리 천천히: 앞 40m 안의 꺾이는 점마다, 거기서 낼 속도까지 브레이크(초당 3.5)로 줄일 수 있게
              for (let k = A.i; k < P.length - 1 && cum[k] - A.s < 40; k++) {
                const turn = Math.abs(wrapA(Math.atan2(P[k + 1][1] - P[k][1], P[k + 1][0] - P[k][0]) - Math.atan2(P[k][1] - P[k - 1][1], P[k][0] - P[k - 1][0])));
                if (turn < 0.35) continue;
                const vt = turn > 1 ? 2.8 : turn > 0.6 ? 4 : 6, va = Math.sqrt(vt * vt + 2 * 3.5 * Math.max(0, cum[k] - A.s - 2.5));
                thr = Math.min(thr, va / g.vmax);
              }
              if (A.then === 'toy') thr = Math.min(thr, Math.sqrt(3.2 * 3.2 + 2 * 3 * Math.max(0, dEnd - 11)) / g.vmax);   // 가족센터 앞: 경사로로 꺾기 전에 천천히
            }
          }
        }
        // 가장 빠른 속도: 큰길(폭 10m+) 16m/s · 보통 길 11 · 단지 안 6.5
        { const nr0 = onRoad.near(C.x, C.z), vm = nr0 && nr0.d < nr0.w / 2 + 1 ? (nr0.w >= 10 ? 16 : nr0.w >= 7 ? 11 : 6.5) : 6.5; g.vmax = g.vmax ? g.vmax + (vm - g.vmax) * Math.min(1, dt * (vm < g.vmax ? 4 : 1.5)) : vm; }   // 좁은 길에 들어서면 빨리 줄임
        if (Math.abs(thr) > 0.05) {   // 스틱을 민 만큼의 속도로 다가감 (반대로 밀면 세게 멈춤)
          const want = thr > 0 ? thr * g.vmax : thr * 2.5, acc = C.v * thr < 0 ? 8 : want < C.v - 0.3 ? 5 : 2.6 + Math.abs(thr) * (g.vmax > 7 ? 2 : 1);   // 줄일 때는 브레이크
          C.v += clamp(want - C.v, -acc * dt, acc * dt);
        } else C.v -= Math.sign(C.v) * Math.min(Math.abs(C.v), 3.5 * dt);
        if (C.v > g.vmax) C.v = Math.max(g.vmax, C.v - 6 * dt);
        C.v = Math.max(C.v, -2.5);
        // 신호등: 앞에 빨간불(노란불)이면 정지선 앞에 선다. 초록불이 되면 출발
        { const sig = C.v >= -0.1 ? TR.stopFor(C.x + Math.cos(C.h) * 2.4, C.z - Math.sin(C.h) * 2.4, C.h, C.v) : null;
          if (sig) {
            const va = Math.sqrt(Math.max(0, 8 * (sig.d - 0.6))); if (C.v > va) C.v = Math.max(va, C.v - 9 * dt);
            if (sig.light === 'red' && C.v < 0.4 && sig.d < 14 && g.sigWait !== sig.s) { g.sigWait = sig.s; say(VOICE.advRedLight()); }
          } else if (g.sigWait) { if (g.sigWait.light === 'green') { say(VOICE.advGreenGo()); audio.playFreq(660, 'triangle', 0.12, 0.15); } g.sigWait = null; } }
        const maxSteer = Math.abs(C.v) < 3 ? 0.78 : Math.abs(C.v) < 7 ? 0.6 : 0.4;   // 천천히 갈 때는 더 많이 꺾임
        C.steer += (str * maxSteer - C.steer) * Math.min(1, dt * 5);
        // 차선 도우미: 핸들을 거의 안 꺾으면 앞에 있는 찻길 가운데를 향해 천천히 방향을 맞춘다
        let roadH = null;
        if (C.v > 0.3 && !g.auto) {
          const fx0 = Math.cos(C.h), fz0 = -Math.sin(C.h), nr = onRoad.near(C.x + fx0 * 3.5, C.z + fz0 * 3.5);
          if (nr) {
            const sg = nr.ux * fx0 + nr.uz * fz0 >= 0 ? 1 : -1, lo = nr.w >= 7 ? nr.w / 4 : 0;   // 넓은 길은 오른쪽 차로 가운데로 (우측통행)
            const ax = nr.px + nr.ux * sg * 3 - nr.uz * sg * lo, az = nr.pz + nr.uz * sg * 3 + nr.ux * sg * lo;
            roadH = Math.atan2(-(az - C.z), ax - C.x);
            const assist = Math.max(0, 1 - Math.abs(str) * 2.5);
            if (assist > 0) C.h += wrapA(roadH - C.h) * Math.min(1, dt * 1.6) * assist;
          }
        }
        if (Math.abs(C.v) > 0.005) {
          const tryMove = (h) => { const nh = h + C.v / 2.89 * Math.tan(C.steer) * dt; return { nh, nx: C.x + Math.cos(nh) * C.v * dt, nz: C.z - Math.sin(nh) * C.v * dt }; };
          let mv = tryMove(C.h), why = carBlocked(mv.nx, mv.nz, mv.nh);
          // 가장자리에 닿으면 멈추지 말고 길 방향으로 조금씩 돌려 미끄러지듯 간다
          if (why === 'road') {
            const base = g.auto && g.auto.h != null ? g.auto.h : roadH != null ? roadH : C.h, dir = Math.sign(wrapA(base - C.h)) || Math.sign(C.steer) || 1;   // 자동 운전은 가려는 쪽으로
            for (const da of [0.12, 0.25, 0.4, -0.12, -0.25]) {
              const h2 = C.h + dir * da, m2 = tryMove(h2);
              if (!carBlocked(m2.nx, m2.nz, m2.nh)) { mv = m2; why = null; C.v *= 0.96; break; }
            }
          }
          if (!why) { C.x = mv.nx; C.z = mv.nz; C.h = mv.nh; }
          else {   // 찻길 밖 · 섬 · 내려간 차단기: 멈춤
            if (Math.abs(C.v) > 1.2) { audio.playNoise(0.12, 0.35, 220, 0.9); }
            C.v = 0;
            if (g.auto) { const A = g.auto; A.stuck += dt; if (A.stuck > 0.2) { A.stuck = 0; A.ph = A.ph === 'rev' ? 'fwd' : 'rev'; A.phUntil = t + (A.ph === 'rev' ? 1.6 : 2.5); } }
            else { g.blockUntil = t + 2.2; g.blockWhy = why; }
            if (!g.auto && t - (g.blockSaidT ?? -99) > 7) { g.blockSaidT = t; say(why === 'barIn' ? VOICE.advGateWrong() : why === 'barOut' ? VOICE.advGateIn() : VOICE.advRoadOnly()); }
          }
        }
        DC.root.position.set(C.x, -DROP, C.z); DC.root.rotation.y = C.h;
        g.x = C.x; g.z = C.z; g.y = -DROP;   // 카메라 · 해 · 건물 흐리기가 차를 따라간다
      }
      // 🧸 가족센터 지하주차장: 찻길 끝 → 경사로를 따라 내려감 → 다 내려가면 건물 안 화면
      if (g.mode === 'drive' && g.toyPark) {
        // 속도: 천천히 출발 → 평지 2.8m/s · 경사로 2.0m/s → 끝에서 사르르 멈춤
        const T = g.toyPark, rampS = T.cum[T.pts.length - TOYC.down.length], left = T.len - T.s;
        const vt = Math.min(T.s < rampS ? 2.8 : 2.0, Math.sqrt(2 * 1.2 * Math.max(0, left)) + 0.15);
        T.v += clamp(vt - T.v, -2.5 * dt, 1.6 * dt); T.s = Math.min(T.len, T.s + T.v * dt);
        const sd = T.s, at = (q) => { let k = 1; while (k < T.pts.length - 1 && T.cum[k] < q) k++; const a = T.pts[k - 1], b = T.pts[k], seg = T.cum[k] - T.cum[k - 1], u = seg > 0 ? clamp((q - T.cum[k - 1]) / seg, 0, 1) : 1; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
        const p = at(sd), p2 = at(Math.min(T.len, sd + 0.8)), p1 = at(Math.max(0, sd - 0.8));   // 앞뒤 0.8m 를 보고 방향 · 기울기
        const hx = p2[0] - p1[0], hz = p2[1] - p1[1], hl = Math.hypot(hx, hz);
        if (hl > 0.05) C.h += wrapA(Math.atan2(-hz, hx) - C.h) * Math.min(1, dt * 8);
        T.pitch += ((hl > 0.05 ? Math.atan2(p2[2] - p1[2], hl) : 0) - T.pitch) * Math.min(1, dt * 6);
        C.x = p[0]; C.z = p[1]; C.v = 0;
        DC.root.position.set(C.x, -DROP + p[2], C.z); DC.root.rotation.y = C.h; DC.root.rotation.z = T.pitch; g.x = C.x; g.z = C.z;
        if (sd >= T.len && !T.done) { T.done = true; later(() => { if (!g.toyPark) return; setFlash(true); later(() => setFlash(false), 300); g.inToy = true; setToyOpen(true); savePos(); }, 600); }
      }
      // 자동 운전 경로 띠: 차 앞부터 남은 경로만 (0.3초마다 다시 그림)
      if (g.mode === 'drive' && g.auto) {
        if (t > (g.routeT || 0) || g.routeI !== g.auto.i || g.routeA !== g.auto) {
          g.routeT = t + 0.3; g.routeI = g.auto.i; g.routeA = g.auto;
          const [fx, fz] = carW(2.8, 0); drawRoute([[fx, fz], ...g.auto.pts.slice(g.auto.i)]);
        }
        routeMesh.visible = true; routeTex.offset.x = -t * 1.2;
      } else routeMesh.visible = false;
      // 큰길 신호등 · 지나가는 차
      if (g.mode !== 'home' && g.mode !== 'ride') TR.update(dt, t, g.mode === 'drive' && !g.skipping ? { x: C.x, z: C.z, h: C.h, v: C.v } : carMode ? { x: C.x, z: C.z, h: C.h, v: 0 } : null, { x: g.x, z: g.z });
      // 남은 길 (⏩ 건너뛰기 버튼)
      if (g.auto && t > (g.remT || 0)) {
        g.remT = t + 0.5; const P = g.auto.pts; let r = Math.hypot(P[g.auto.i][0] - C.x, P[g.auto.i][1] - C.z);
        for (let k = g.auto.i; k + 1 < P.length; k++) r += Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]);
        g.remain = r;
      } else if (!g.auto) g.remain = 0;
      // 정문 차단기 (운전 중인 아빠 차가 맞는 차로로 다가가면 올라감)
      GT.update(dt, t, g.mode === 'drive' ? C : null);
      if (g.mode === 'drive') GT.arms.forEach(a => { if (a.target === 1 && !a.saidUp && t > a.holdUntil) { a.saidUp = true; audio.playFreq(988, 'square', 0.1, 0.12); if (t - (g.gateSaidT ?? -99) > 15) { g.gateSaidT = t; say(VOICE.advGateOpen()); } } if (a.target === 0) a.saidUp = false; });
      // 시동 소리 · 배기 연기
      if (g.engineOn && t > (g.engT || 0)) { g.engT = t + 0.3; audio.playFreq(44 + Math.abs(C.v) * 10, 'triangle', 0.34, 0.07); }
      if (g.engineOn && t > (g.puffT || 0)) {
        g.puffT = t + (Math.abs(C.v) > 0.5 ? 0.18 : 0.4);
        const pf = puffs[g.puffI = ((g.puffI || 0) + 1) % puffs.length], [px, pz] = carW(-2.75, g.puffI % 2 ? 0.7 : -0.7);
        pf.position.set(px, -DROP + 0.42, pz); pf.userData.t0 = t; pf.visible = true;
      }
      puffs.forEach(pf => { if (!pf.visible) return; const k = (t - pf.userData.t0) / 1.3; if (k > 1) { pf.visible = false; return; } pf.position.y += dt * 0.5; pf.scale.setScalar(0.1 + k * 0.28); pf.material.opacity = 0.38 * (1 - k); });
      // 처음 가 본 곳 안내
      // 현관 밖으로 나가면 자동으로 손잡기, 집 안으로 들어오면 놓기
      if (g.mode === 'home') {
        const outNow = inCorridor(g.x + 0.15, g.z);
        if (outNow && !g.holding) { g.holding = true; g.happyUntil = g.t + 1; say(VOICE.advHold(PN)); once('wait', () => { g.quietUntil = g.t + 9; later(() => { if (g.holding && g.mode === 'home') say(PK === 'dad' ? VOICE.advWaitMom() : VOICE.advWaitDad()); }, 2800); }); for (let i = 0; i < 3; i++) later(() => pop('💗', (g.x + P.x) / 2, 1.4, (g.z + P.z) / 2), i * 150); }   // 집을 나설 때 한 번: 다른 한 사람은 일하러 감
        else if (!outNow && g.holding && g.x > 0.15) { g.holding = false; P.x = PW.x; P.z = PW.z; }
        // 중문을 지나 현관에 들어서면 (신발이 없을 때) 신발 고르기 창. 닫으면 현관을 나갔다 다시 들어올 때 다시 뜬다
        const inEntr = g.x > 0.06 && g.x < 0.98 && g.z > 2.84 && g.z < 4.38;
        if (inEntr && !g.inEntr && !g.shoes && !g.picking) {
          const goal = g.path[g.path.length - 1]; g.afterShoes = goal && goal.x < 0.06 ? goal : null;   // 문 밖으로 가던 중이면 고른 뒤 계속 간다
          g.path = []; g.pending = null; g.picking = true; setShoePick(true); say(VOICE.advShoesNeed());
        }
        g.inEntr = inEntr;
      }
      if (g.mode === 'home' && inCorridor(g.x + 0.15, g.z) && g.holding && t > (g.quietUntil || 0)) {   // 손잡기 · 기다리기 안내가 끝난 뒤에
        once('corridor', () => say(VOICE.advCorridor())); if (g.z < HALL_Z - 0.2 && g.x > 0.1 && g.el.state === 'idle') once('hall', () => say(VOICE.advCallHint())); }

      // 유나 그림
      const happy = t < g.happyUntil, sw = g.moving ? Math.sin(g.phase) : 0;
      yuna.root.position.set(g.x, g.y + g.liftY + (g.moving ? Math.abs(Math.sin(g.phase)) * 0.03 : 0) + (happy && !carMode ? Math.abs(Math.sin(t * 7)) * 0.12 : 0), g.z);
      yuna.root.rotation.y = g.rot; yuna.root.scale.setScalar(g.yScale); yuna.root.visible = !g.yunaIn && g.mode !== 'drive';
      yuna.legs[0].p.rotation.x = sw * 0.7; yuna.legs[1].p.rotation.x = -sw * 0.7;
      const press = clamp(1 - Math.abs((t - g.pressT) - 0.25) / 0.25, 0, 1);
      yuna.arms[0].rotation.x = -sw * 0.6; yuna.arms[1].rotation.x = sw * 0.6 - press * 1.5;
      yuna.arms[0].rotation.z = -0.12 - (happy ? 2.4 + Math.sin(t * 12) * 0.3 : 0); yuna.arms[1].rotation.z = 0.12 + (happy ? 2.4 + Math.sin(t * 12 + 1) * 0.3 : 0);
      if (!carMode) {   // 아빠 차 탈 때는 stepActor 가 움직인다
        // 엄마·아빠: 손을 잡으면 유나 오른쪽(막히면 왼쪽, 둘 다 막히면 뒤)에서 같이 걷는다
        if (g.holding) {
          const nv = g.mode === 'lobby' || g.mode === 'exit' ? nav1 : nav14, fx = Math.sin(g.rot), fz = Math.cos(g.rot), D = 0.7;   // 어깨 사이가 벌어져야 엄마·아빠 팔이 유나 머리 옆이 아니라 옆으로 내민 유나 손에 닿는다
          const side = (k) => [g.x - fz * D * k, g.z + fx * D * k];
          let tx, tz; const r = side(g.pside), l = side(-g.pside);
          if (g.mode === 'ride' || nv.freeAt(r[0], r[1])) [tx, tz] = r; else if (nv.freeAt(l[0], l[1])) { g.pside = -g.pside; [tx, tz] = l; } else { tx = g.x - fz * 0.5 * g.pside - fx * 0.4; tz = g.z + fx * 0.5 * g.pside - fz * 0.4; }
          const k = Math.min(1, dt * 9); P.x += (tx - P.x) * k; P.z += (tz - P.z) * k;
          let da = g.rot - P.rot; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; P.rot += da * Math.min(1, dt * 8);
          const ps = g.moving ? Math.sin(g.phase * 0.75) : 0;
          par.legs[0].rotation.x = ps * 0.45; par.legs[1].rotation.x = -ps * 0.45;
          const near = g.pside > 0 ? 1 : 0;   // 엄마·아빠는 유나가 있는 쪽 팔을 내려 손을 잡는다
          par.arms[1 - near].rotation.set(-ps * 0.4, 0, (near ? -1 : 1) * 0.08);
        } else {
          const toY = Math.atan2(g.x - P.x, g.z - P.z), out = inCorridor(g.x + 0.15, g.z); P.rot += (toY - P.rot) * Math.min(1, dt * 4);
          par.arms[1].rotation.set(0, 0, out ? 2.6 + Math.sin(t * 8) * 0.35 : 0.08); par.arms[0].rotation.set(0, 0, -0.08);   // 유나가 나오면 손 흔들기
          par.legs.forEach(l => { l.rotation.x = 0; });
        }
        { const py = g.mode === 'lobby' && g.outside ? heightAt1(P.x, P.z) : g.y; P.yy = P.yy == null ? py : P.yy + (py - P.yy) * Math.min(1, dt * 14); if (Math.abs(P.yy - py) > 3) P.yy = py; }   // 엄마·아빠도 계단 높이를 따라감
        par.root.position.set(P.x, P.yy + (g.holding && g.moving ? Math.abs(Math.sin(g.phase * 0.75)) * 0.02 : 0), P.z); par.root.rotation.y = P.rot;
        par.root.visible = g.mode !== 'home' || g.holding || (W.doors.front.open > 0.2 && g.x < 1.3 && g.z > 2.84 && g.z < 4.38);   // 현관문이 열려야 나타남
        if (g.holding && !happy) {   // 맞잡은 손: 유나 어깨에서 엄마·아빠 쪽 옆으로 살짝 들어 올린 곳 (높이 0.8쯤이라 엄마·아빠 팔이 거의 곧게 내려와 닿음)
          yuna.root.updateMatrixWorld(true); par.root.updateMatrixWorld(true);
          const ya = yuna.arms[g.pside > 0 ? 0 : 1], pa = par.arms[g.pside > 0 ? 1 : 0];
          const ys = ya.getWorldPosition(hv[0]), dir = hv[1].subVectors(pa.getWorldPosition(hv[1]), ys); dir.y = 0;
          const hand = ys.addScaledVector(dir.normalize(), 0.17); hand.y += 0.19;
          aimArm(ya, hand); aimArm(pa, hand);
        }
      }
      // 산책 친구: 따라 걷기 · 킁킁 · 목줄
      if (pet) {
        const show = g.mode === 'lobby' || (g.mode === 'board' && !g.petIn);
        if (show && !pet.root.visible) placePet();
        pet.root.visible = show; leash.visible = show;
        if (show) {
          const fx = Math.sin(g.rot), fz = Math.cos(g.rot), k = g.pside;
          let tx, tz;
          if (g.moving) {   // 유나 앞쪽, 엄마·아빠 반대편
            tx = g.x + fx * 0.8 + fz * 0.5 * k; tz = g.z + fz * 0.8 - fx * 0.5 * k;
            if (!nav1.freeAt(tx, tz)) { tx = g.x + fx * 0.8; tz = g.z + fz * 0.8; if (!nav1.freeAt(tx, tz)) { tx = g.x - fx * 0.6; tz = g.z - fz * 0.6; } }
            PS.wT = t + 1.5;
          } else {          // 멈추면 둘레를 돌아다니며 킁킁
            if (t > PS.wT) {
              PS.wT = t + 2.5 + Math.random() * 3; const a = Math.random() * Math.PI * 2, r = 0.6 + Math.random() * 0.7;
              PS.wx = g.x + Math.cos(a) * r; PS.wz = g.z + Math.sin(a) * r;
              if (!nav1.freeAt(PS.wx, PS.wz) || Math.hypot(PS.wx - P.x, PS.wz - P.z) < 0.5) { PS.wx = PS.x; PS.wz = PS.z; }
            }
            tx = PS.wx; tz = PS.wz;
          }
          const dx = tx - PS.x, dz = tz - PS.z, d = Math.hypot(dx, dz);
          let spd = 0;
          if (d > 0.05) {
            const st = Math.min(d, Math.min(d * 4 + 0.6, g.running ? 7.2 : 3.8) * dt), nx = PS.x + dx / d * st, nz = PS.z + dz / d * st;
            if (nav1.freeAt(nx, nz) || !nav1.freeAt(PS.x, PS.z)) { PS.x = nx; PS.z = nz; spd = st / dt; }
            if (spd > 0.15) { let da = Math.atan2(dx, dz) - PS.rot; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; PS.rot += da * Math.min(1, dt * 10); }
          }
          const ly = Math.hypot(PS.x - g.x, PS.z - g.z);   // 목줄 길이만큼만 떨어진다
          if (ly > 4) placePet(); else if (ly > 1.7) { PS.x = g.x + (PS.x - g.x) / ly * 1.7; PS.z = g.z + (PS.z - g.z) / ly * 1.7; }
          PS.phase += dt * spd * 11;
          PS.hopV -= 9 * dt; PS.hop += PS.hopV * dt; if (PS.hop < 0) { PS.hop = 0; PS.hopV = 0; }
          PS.y += (heightAt1(PS.x, PS.z) - PS.y) * Math.min(1, dt * 14);
          const sw2 = spd > 0.15 ? Math.sin(PS.phase) * 0.65 : 0;
          pet.legs[0].rotation.x = pet.legs[3].rotation.x = sw2; pet.legs[1].rotation.x = pet.legs[2].rotation.x = -sw2;
          pet.body.position.y = spd > 0.15 ? Math.abs(Math.sin(PS.phase)) * 0.015 : 0;
          if (g.pet === 'dog') pet.tail.rotation.y = Math.sin(t * 15) * 0.55; else pet.tail.rotation.z = Math.sin(t * 2.2) * 0.3;
          const sniff = spd < 0.15 && Math.sin(t * 1.3 + 1) > 0.3 ? 0.45 : 0; PS.sniff += (sniff - PS.sniff) * Math.min(1, dt * 6); pet.head.rotation.x = PS.sniff;
          pet.root.position.set(PS.x, PS.y + PS.hop, PS.z); pet.root.rotation.y = PS.rot;
          // 목줄: 유나의 빈손(엄마·아빠를 잡지 않은 손) → 목걸이 고리
          const la = yuna.arms[g.pside > 0 ? 1 : 0];
          yuna.root.updateMatrixWorld(true); pet.root.updateMatrixWorld(true);
          const sh = la.getWorldPosition(hv[0]), cp = pet.collar.getWorldPosition(hv[1]);
          if (!happy) { const dir = hv[2].subVectors(cp, sh); dir.y = 0; const l2 = dir.length() || 1; aimArm(la, hv[2].copy(sh).addScaledVector(dir, 0.16 / l2).add(new THREE.Vector3(0, -0.2, 0))); la.updateMatrixWorld(true); }
          const A = la.localToWorld(hv[3].set(0, -0.27, 0)), B = cp;
          const ex = B.x - A.x, ez = B.z - A.z, el = Math.hypot(ex, ez) || 1, px = -ez / el * 0.022, pz = ex / el * 0.022;
          const sag = Math.max(0.03, (1.9 - A.distanceTo(B)) * 0.28);
          for (let i = 0; i < LN; i++) {
            const u = i / (LN - 1), x = A.x + ex * u, y = A.y + (B.y - A.y) * u - sag * 4 * u * (1 - u), z = A.z + ez * u;
            lpos.set([x + px, y, z + pz, x - px, y, z - pz], i * 6);
          }
          leashGeo.attributes.position.needsUpdate = true;
        }
      }
      // 아빠 차: 옆을 지나가면 '아빠 차다!' (차를 눌러서 가는 중이면 도착해서 한 번만)
      if (g.mode === 'lobby' && PARK.dadRect) {
        const r = PARK.dadRect, dd = Math.hypot(Math.max(r[0] - g.x, 0, g.x - r[2]), Math.max(r[1] - g.z, 0, g.z - r[3]));
        const goingCar = g.path.length && carStand && Math.hypot(g.path[g.path.length - 1].x - carStand.x, g.path[g.path.length - 1].z - carStand.z) < 0.6;
        if (dd < 1.6 && !g.carNear) { g.carNear = true; if (!goingCar && t - (g.carSaidT ?? -99) > 12) carGreet(false); }
        else if (dd > 4) g.carNear = false;
      }
      if (g.mode === 'lobby' || g.mode === 'drive') RAMPS.update(t, dt, g.x, g.z);
      { const on = (t < (g.carFlashUntil || 0) && Math.floor(t * 6) % 2 === 0) || (g.engineOn && t > (g.carFlashUntil || 0)); if (on !== g.carLit && DC) { g.carLit = on; DC.setLights(on); } }
      if (DC && DC.sign) DC.sign.visible = !carMode;
      // 줍기: 허리를 숙였다 편다
      { const pk = t < (g.pickUntil || 0) ? Math.sin((1 - (g.pickUntil - t) / 0.9) * Math.PI) : 0;
        yuna.body.rotation.x = pk * 0.6; if (pk > 0) { yuna.arms[0].rotation.set(-pk * 1.2, 0, -0.1); yuna.arms[1].rotation.set(-pk * 1.2, 0, 0.1); } }
      if (g.mode === 'lobby') nuts.forEach(n => { if (!n.taken) { const k = 1 + Math.sin(t * 3 + n.ph) * 0.18; n.ring.scale.set(k, 1, k); n.ring.material.opacity = 0.5 + Math.sin(t * 3 + n.ph) * 0.3; } });
      yuna.head.rotation.z = Math.sin(t * 1.5) * 0.03; yuna.body.scale.y = 1 + Math.sin(t * 2) * 0.008;
      // 🛴 킥보드 자세 (놀이 중이거나 건물 안으로 들어가면 내린다)
      if (g.scoot && g.mode === 'lobby' && !g.act && WALK && /^(rain|snow)$/.test(WALK.weather().kind)) { g.scoot = false; say(VOICE.advScootWet(WALK.weather().kind)); }   // 타는 중에 비 · 눈이 오기 시작하면 내린다
      if (g.scoot && (g.mode !== 'lobby' || g.y > -0.8 || g.act)) g.scoot = false;
      SC.root.visible = !!g.scoot; HELMET.visible = !!g.scoot;
      if (g.scoot) {
        const fx = Math.sin(g.rot), fz = Math.cos(g.rot), S = 1.15;
        SC.root.position.set(g.x, g.y, g.z); SC.root.rotation.y = g.rot;
        const sz = SC.seatZ * S;
        yuna.root.position.set(g.x + fx * sz, g.y + SC.seatY * S - 0.31 + (happy ? Math.abs(Math.sin(t * 7)) * 0.04 : 0), g.z + fz * sz);
        yuna.body.rotation.x = 0.08;
        yuna.legs[0].p.rotation.set(-0.45, 0, -0.28); yuna.legs[1].p.rotation.set(-0.45, 0, 0.28);   // 안장에 걸터앉아 두 발은 발판 양옆에
        if (!happy) { yuna.arms[0].rotation.set(-1.05, 0, -0.18); yuna.arms[1].rotation.set(-1.05, 0, 0.18); }   // 두 손으로 낮은 핸들
        const bz = (SC.barZ * S) - 0.36, ps = g.moving ? Math.sin(g.phase * 0.75) : 0;
        const dad = par, DS = P;   // 같이 걷던 사람이 민다 (엄마로 바뀌었으면 아래 momSwap 이 par2 에 그대로 옮김)
        DS.x = g.x + fx * bz; DS.z = g.z + fz * bz; DS.rot = g.rot;
        dad.root.position.set(DS.x, g.y + (g.moving ? Math.abs(ps) * 0.02 : 0), DS.z); dad.root.rotation.y = g.rot; dad.root.visible = true;
        dad.legs[0].rotation.x = ps * 0.45; dad.legs[1].rotation.x = -ps * 0.45;
        dad.arms[0].rotation.set(-0.55, 0, -0.14); dad.arms[1].rotation.set(-0.55, 0, 0.14);   // 두 손으로 뒤 밀대 손잡이
        if (par.sync && yuna.sync) {   // 새 모형: 팔을 손잡이 쪽으로 정확히
          SC.root.updateMatrixWorld(true); yuna.root.updateMatrixWorld(true); [par, par2].forEach(p => { p.root.position.copy(par.root.position); p.root.rotation.y = g.rot; p.root.updateMatrixWorld(true); });
          [-1, 1].forEach((k, i) => { [par, par2].forEach(p => aimArm(p.arms[i], SC.root.localToWorld(new THREE.Vector3(k * 0.14, SC.barY + 0.02, SC.barZ)))); if (!happy) aimArm(yuna.arms[i], SC.root.localToWorld(new THREE.Vector3(k * 0.13, 0.46, 0.13))); });
        }
      }
      // 🎒 어린이집: 가는 길 안내 · 선생님 걷기 · 인사 자세
      if (g.trip) {
        if (g.trip.stage === 'walk' && !g.trip.mid && g.path.length && pathLen(g.path, g.x, g.z) < g.trip.total * 0.55) { g.trip.mid = true; say(VOICE.advSchoolWay()); }
        YARD.setGate(g.trip.gateT == null ? 0 : clamp((t - g.trip.gateT) / 1.0, 0, 1)); YARD.setDoor(g.trip.doorT == null ? 0 : clamp((t - g.trip.doorT) / 0.8, 0, 1));
        if (TEACH.root.visible) {
          const dx = TS.tx - TS.x, dz = TS.tz - TS.z, d = Math.hypot(dx, dz), mv = d > 0.03;
          if (mv) { const st2 = Math.min(d, dt * 1.3); TS.x += dx / d * st2; TS.z += dz / d * st2; TS.rot = Math.atan2(dx, dz); TS.phase += dt * 8; }
          else TS.rot += wrapA(Math.atan2(g.x - TS.x, g.z - TS.z) - TS.rot) * Math.min(1, dt * 5);
          const sw2 = mv ? Math.sin(TS.phase) : 0;
          TEACH.root.position.set(TS.x, heightAt1(TS.x, TS.z), TS.z); TEACH.root.rotation.y = TS.rot;
          TEACH.legs[0].rotation.x = sw2 * 0.45; TEACH.legs[1].rotation.x = -sw2 * 0.45;
          TEACH.arms[1].rotation.set(0, 0, t < TS.wave ? 2.6 + Math.sin(t * 10) * 0.35 : 0.08); TEACH.arms[0].rotation.set(-sw2 * 0.3, 0, -0.08);
        }
        if (t < (g.trip.bowUntil || 0)) { const b = Math.sin((1 - (g.trip.bowUntil - t) / 1.4) * Math.PI); yuna.body.rotation.x = b * 0.55; }   // 꾸벅 인사
        if ((g.trip.stage === 'bye' || g.trip.stage === 'in') && t - (g.trip.byeT || 0) < 6) { par.arms[1].rotation.set(0, 0, 2.6 + Math.sin(t * 9) * 0.35); par.root.rotation.y = Math.atan2(g.x - P.x, g.z - P.z); }   // 엄마가 손 흔들기
        if (g.trip.stage === 'bye' && t - g.trip.byeT < 1.5) { yuna.arms[0].rotation.set(0, 0, -2.6 - Math.sin(t * 10) * 0.35); }   // 유나도 빠이빠이
      }
      WALK.pose(t, dt);   // 미끄럼틀 · 그네 · 꽃 냄새 맡기 등을 하는 중이면 자세를 덮어씀

      // 아빠 대신 엄마: par 의 자세를 par2(엄마)가 그대로 따라 한다
      if (g.momSwap) {
        if (g.mode === 'home' || g.mode === 'ride' || g.mode === 'exit') { g.momSwap = false; par2.root.visible = false; }
        else if (g.mode === 'lobby') {
          par2.root.position.copy(par.root.position); par2.root.rotation.copy(par.root.rotation); par2.root.visible = par.root.visible; par.root.visible = false;
          par.arms.forEach((a, i) => par2.arms[i].rotation.copy(a.rotation)); par.legs.forEach((l, i) => par2.legs[i].rotation.copy(l.rotation));
        } else g.momSwap = false;
      }
      slotToy.forEach(h => { if (h) h.update(t, t - h.tapT); });   // 빌린 장난감 움직임
      // 문
      Object.values(W.doors).forEach(d => {
        d.open += clamp(d.target - d.open, -dt / 0.55, dt / 0.55);
        if (d.slide) d.slide.position.z = 3.99 - d.open * 0.74; else d.pivot.rotation.y = d.base + d.swing * d.open;
      });
      stepElevator(dt);

      // 공
      { const b = g.ball, p = W.ball.position;
        if (g.mode === 'home' && Math.hypot(p.x - g.x, p.z - g.z) < 0.32 && g.moving) { const d = Math.hypot(p.x - g.x, p.z - g.z) || 1; b.vx = (p.x - g.x) / d * 2.6; b.vz = (p.z - g.z) / d * 2.6; b.hop = 1.5; audio.playFreq(180, 'sine', 0.1, 0.4); }
        if (Math.abs(b.vx) + Math.abs(b.vz) > 0.02 || p.y > 0.161) {
          p.x += b.vx * dt; p.z += b.vz * dt; b.vx *= 1 - dt * 1.3; b.vz *= 1 - dt * 1.3;
          if (p.x < 5.0) { p.x = 5.0; b.vx = Math.abs(b.vx); } if (p.x > 8.4) { p.x = 8.4; b.vx = -Math.abs(b.vx); }
          if (p.z < 4.15) { p.z = 4.15; b.vz = Math.abs(b.vz); } if (p.z > 5.75) { p.z = 5.75; b.vz = -Math.abs(b.vz); }
          b.hop -= 9 * dt; p.y += b.hop * dt; if (p.y < 0.16) { p.y = 0.16; b.hop = b.hop < -1.2 ? -b.hop * 0.5 : 0; }
          W.ball.rotation.z -= b.vx * dt / 0.16; W.ball.rotation.x += b.vz * dt / 0.16;
        } }
      if (g.tvOn) W.tvScreen.material.color.setHSL((t * 0.15) % 1, 0.6, 0.6);
      { const k = t - g.markerT; marker.material.opacity = k < 0.8 ? 0.8 * (1 - k / 0.8) : 0; marker.scale.setScalar(1 + k * 0.8); }

      // 차 안 시점: 운전 중에만. 겉모습(레이어 2) ↔ 실내(레이어 1)
      if (g.inCar && g.mode !== 'drive') g.inCar = false;
      if (CAB && CAB.root.visible !== !!g.inCar) { CAB.root.visible = !!g.inCar; if (g.inCar) { camera.layers.disable(2); camera.layers.enable(1); } else { camera.layers.enable(2); camera.layers.disable(1); } }
      if (g.inCar) { const d = destOf(); CAB.update(dt, t, { v: C.v, steer: C.steer, h: C.h, x: C.x, z: C.z, title: nowSongRef.current, route: g.auto ? (d === 'grand' ? '할머니 댁 가는 길' : d === 'home' ? '우리 집 가는 길' : d === 'toy' ? '장난감도서관 가는 길' : d === 'yongin' ? '용인 할아버지 댁 가는 길' : '가는 길 안내 중') : null }); }
      // 카메라 + 벽 흐리게
      const inside = g.mode === 'home' && !inCorridor(g.x, g.z);
      let fov = 42;
      const outMode = g.mode === 'lobby' || g.mode === 'exit' || carMode, wideNow = outMode && !carMode && (g.wide || t < g.tourUntil);
      if (outMode) {   // 1층 로비: 위에서 내려다본다 (화면 위 = 북쪽). 단지: 조금 더 높이서 비스듬히. 단지 전체: 하늘 높이
        const inLobby = g.x > F1X0 - ST - 1 && g.x < HB.x1 + 0.5 && g.z > LZ0 - 3 && g.z < F1Z1 + 1 && g.y > -0.85;
        if (g.mode === 'pickup') {   // 차 오른쪽(조수석 쪽)을 비스듬히 위에서: 할머니 · 할아버지가 타시는 쪽
          const [ax, az] = carW(-0.5, 8.5); tmp.set(ax, -DROP + 6.8, az); g.cam.lerp(tmp, 1 - Math.exp(-dt * 2.5)); const [bx, bz] = carW(-0.3, 0); tmp.set(bx, -DROP + 0.7, bz); g.look.lerp(tmp, 1 - Math.exp(-dt * 2.5)); fov = 50;
        } else if (g.mode === 'board') {   // 차 왼쪽(운전석 쪽)을 비스듬히 위에서: 오른쪽 문으로 타는 엄마도 지붕 너머로 보이게
          const [ax, az] = carW(-0.5, -8.5); tmp.set(ax, -DROP + 6.8, az); g.cam.lerp(tmp, 1 - Math.exp(-dt * 2.5)); const [bx, bz] = carW(-0.3, 0); tmp.set(bx, -DROP + 0.7, bz); g.look.lerp(tmp, 1 - Math.exp(-dt * 2.5)); fov = 50;
        } else if (g.mode === 'drive' && g.inCar) {   // 차 안: 유나 카시트에서 앞을 본다 (핸들을 꺾으면 그쪽으로 고개가 조금)
          const e = CAB.eye(g.grandIn ? 'tl' : 'rl'); DC.root.updateMatrixWorld(true);
          g.cam.set(...e.p).add(tmp.set(0, Math.sin(t * 17) * 0.004 * Math.min(1, Math.abs(C.v) / 8), 0)); DC.root.localToWorld(g.cam);
          g.look.set(e.look[0], e.look[1], e.look[2] - C.steer * 1.4); DC.root.localToWorld(g.look); fov = 74;
        } else if (g.mode === 'drive') {   // 차 뒤 위에서 따라감
          const fx = Math.cos(C.h), fz = -Math.sin(C.h);
          tmp.set(C.x - fx * 9.5, -DROP + 6.4, C.z - fz * 9.5); g.cam.lerp(tmp, 1 - Math.exp(-dt * 3)); tmp.set(C.x + fx * 4, -DROP + 0.6, C.z + fz * 4); g.look.lerp(tmp, 1 - Math.exp(-dt * 3.5)); fov = 55;
        } else if (t < (g.showUntil || 0) && g.showAt && !g.moving) {   // 유나 뒤에서 그곳을 바라봄
          const dx = g.x - g.showAt[0], dz = g.z - g.showAt[1], l = Math.hypot(dx, dz) || 1;
          tmp.set(g.x + dx / l * 6.5, g.y + 4.2, g.z + dz / l * 6.5); g.cam.lerp(tmp, 1 - Math.exp(-dt * 2.5)); tmp.set(g.showAt[0], g.y + 1.4, g.showAt[1]); g.look.lerp(tmp, 1 - Math.exp(-dt * 2.5)); fov = 50;
        } else if (wideNow) { const w2 = OUT.wide; tmp.set(w2.cx, w2.size * 1.15, w2.cz + w2.size * 0.35); g.cam.lerp(tmp, 1 - Math.exp(-dt * 1.5)); tmp.set(w2.cx, -DROP, w2.cz); g.look.lerp(tmp, 1 - Math.exp(-dt * 1.5)); fov = 45; }
        else if (inLobby) { tmp.set(g.x, g.y + 7.2, g.z + 2.6); g.cam.lerp(tmp, 1 - Math.exp(-dt * 3)); tmp.set(g.x, g.y, g.z - 0.3); g.look.lerp(tmp, 1 - Math.exp(-dt * 3)); fov = 50; }
        else if (t < (g.focusUntil || 0)) { tmp.set(g.x, g.y + 5.5, g.z + 4.2); g.cam.lerp(tmp, 1 - Math.exp(-dt * 3)); tmp.set(g.x, g.y + 0.4, g.z - 0.2); g.look.lerp(tmp, 1 - Math.exp(-dt * 3)); fov = 50; }   // 주울 때는 가까이
        else { tmp.set(g.x, g.y + 14, g.z + 9.5); g.cam.lerp(tmp, 1 - Math.exp(-dt * 3)); tmp.set(g.x, g.y + 0.3, g.z - 0.6); g.look.lerp(tmp, 1 - Math.exp(-dt * 3)); fov = 50; }
      }
      { const nr = wideNow ? 4 : g.inCar ? 0.03 : 0.1; if (camera.near !== nr) { camera.near = nr; camera.updateProjectionMatrix(); } }
      if (outMode) { /* 위에서 정함 */ }
      else if (g.mode === 'ride') { tmp.set(EX1 - 0.15, 1.75, LZ0 - 1.55); g.cam.lerp(tmp, 1 - Math.exp(-dt * 5)); tmp.set(EX1, 0.95, LZ0 + 0.4); g.look.lerp(tmp, 1 - Math.exp(-dt * 5)); fov = 70; }
      else if (inside && g.x > 8.7 && g.z > 4.6) { tmp.set(9.3, 4.6, 2.2); g.cam.lerp(tmp, 1 - Math.exp(-dt * 3)); tmp.set(9.4, 0.7, 6.3); g.look.lerp(tmp, 1 - Math.exp(-dt * 3)); fov = 50; }   // 베란다 남쪽 끝
      else if (inside && g.x < 1.3 && g.z > 2.84 && g.z < 4.38) { tmp.set(2.6, 6.3, 6.3); g.cam.lerp(tmp, 1 - Math.exp(-dt * 3)); tmp.set(0.5, 0.1, 3.65); g.look.lerp(tmp, 1 - Math.exp(-dt * 3)); fov = 46; }   // 현관
      else if (inside) { const fx = 5 + (g.x - 5) * 0.6, fz = 3.5 + (g.z - 3.5) * 0.6; tmp.set(fx, 8.6, fz + 6.6); g.cam.lerp(tmp, 1 - Math.exp(-dt * 3)); tmp.set(fx, 0.2, fz - 0.2); g.look.lerp(tmp, 1 - Math.exp(-dt * 3)); }
      else {   // 복도·대기 공간: 위에서 내려다본다 (화면 위 = 북쪽). 천장·위층은 숨김
        tmp.set(g.x, 7.2, g.z + 2.4); g.cam.lerp(tmp, 1 - Math.exp(-dt * 3)); tmp.set(g.x, 0, g.z - 0.3); g.look.lerp(tmp, 1 - Math.exp(-dt * 3)); fov = 50;
      }
      g.fov += (fov - g.fov) * (1 - Math.exp(-dt * 4));
      if (Math.abs(camera.fov - g.fov) > 0.01) { camera.fov = g.fov; camera.updateProjectionMatrix(); }
      camera.position.copy(g.cam); camera.lookAt(g.look);
      W.outerG.visible = false;   // 위층 바닥판·건물 벽: 집 안·복도 모두 위에서 보므로 숨김
      // 해: 단지에서는 유나를 따라다닌다 (그림자 범위가 유나 둘레)
      if (outMode !== g.sunOut) {
        g.sunOut = outMode; const sc = W.sun.shadow.camera;
        Object.assign(sc, outMode ? { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 240 } : { left: -14, right: 14, top: 15, bottom: -15, near: 1, far: 60 }); sc.updateProjectionMatrix();
        if (!outMode) { W.sun.position.set(-8, 18, 8); W.sun.target.position.set(4, 0, -1); }
      }
      if (outMode) {
        W.sun.position.set(g.x - 60, g.y + 90, g.z + 45); W.sun.target.position.set(g.x, g.y, g.z);
        OUT.fadeBuildings(g.x, g.z, g.cam.x, g.cam.z, wideNow || (t < (g.showUntil || 0) && g.mode === 'lobby'), dt);   // 가게를 바라볼 때는 흐리지 않음
        if (wideNow) OUT.showAllTrees(); else OUT.hideTreesNear(g.x, g.z, g.cam.x, g.cam.z);
      }
      WALK.update(dt, t, { outMode, wide: wideNow, outside: g.outside, camera });
      // 하늘에서 볼 때 유나 위에 분홍 핀
      { const cd = outMode ? camera.position.distanceTo(yuna.root.position) : 0, show = cd > 40; pin.visible = show;
        if (show) { const k = cd / 45; pin.scale.setScalar(k); pin.position.set(g.x, g.y + 1.6 + k * 0.4 + Math.abs(Math.sin(t * 4)) * k * 0.5, g.z); } }
      if (t - (g.saveT || 0) > 1.5) { g.saveT = t; savePos(); }
      { const near1 = g.x > F1X0 - ST - 1.2 && g.x < F1X1 + ST + 1.2 && g.z > LZ0 - 3.5 && g.z < F1Z1 + 1.5; W.upper1.forEach(m => { m.visible = !near1; }); }
      W.fades.forEach(f => {
        const want = inside && f.z > g.z + 0.05 ? 0.1 : 1;
        f.mats.forEach(m => { const o = m.opacity + (want - m.opacity) * Math.min(1, dt * 8), tr = o < 0.98; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = tr ? o : 1; m.depthWrite = !tr; });
      });
      // 1층 밖: 카메라와 유나 사이의 나무는 흐리게
      if (g.mode === 'lobby') W.trees1.forEach(tr => {
        const d = (tr.position.z - g.z) * Math.sign(g.cam.z - g.z), want = d > -0.4 && d < 5 && Math.abs(tr.position.x - g.x) < 1.6 ? 0.25 : 1;
        tr.material.opacity += (want - tr.material.opacity) * Math.min(1, dt * 8); tr.material.depthWrite = tr.material.opacity > 0.95;
      });
      { const hold = g.holding && !happy && !carMode && g.mode !== 'drive'; [[yuna, g.pside > 0 ? 0 : 1], [par, g.pside > 0 ? 1 : 0], [par2, g.pside > 0 ? 1 : 0]].forEach(([p, i]) => { if (p.straight) { p.straight[i] = hold || g.scoot ? 1 : 0; p.straight[1 - i] = g.scoot ? 1 : 0; } }); }
      [yuna, par, par2, TEACH].forEach(p => { if (p.sync && p.root.visible) p.sync({ happy: happy ? 1 : 0, floor: p === yuna && !g.scoot && !carMode ? (g.mode === 'lobby' && g.outside ? heightAt1(p.root.position.x, p.root.position.z) : g.y) : null }, t); });
      renderer.render(W.scene, camera);

      // 화면 글자
      const n = Math.round(g.el.floor), st = g.el.state;
      let hint = 'home', hintText = '';
      if (g.mode === 'lobby' || g.mode === 'exit') hint = g.outside ? null : 'lobby';   // 단지에 나오면 안내 문구 없음
      else if (g.mode === 'pickup') { hint = 'text'; hintText = g.grandIn ? '🎉 다 같이 탔어요!' : '👵👴 할아버지는 조수석, 할머니는 그 뒤에 타세요'; }
      else if (g.mode === 'drive' && g.toyPark) { hint = 'text'; hintText = '🅿️ 가족센터 지하주차장으로 내려가요'; }
      else if (g.mode === 'drive' && g.sigWait && g.sigWait.light !== 'green') { hint = 'text'; hintText = '🚦 빨간불이에요! 멈춰서 기다려요'; }
      else if (g.mode === 'drive' && !g.grandIn && nearGrand(30) && t > (g.blockUntil || 0)) { hint = 'text'; hintText = g.samSeen ? '👵👴 같이 가려면 할머니 할아버지를 콕!' : '👵 382동 앞에 세우면 304호로 가요'; }
      else if (g.mode === 'board') { hint = 'text'; hintText = g.yunaIn ? '🚗 아빠는 운전석, 엄마는 뒷자리에 타요' : '🚗 다 같이 아빠 차에 타요!'; }
      else if (g.mode === 'drive') { hint = 'text'; hintText = t < (g.blockUntil || 0) ? (g.blockWhy === 'barIn' ? '🚧 들어오는 길이에요! 나가는 길은 상가 쪽' : g.blockWhy === 'barOut' ? '🚧 나가는 길이에요! 들어오는 길은 반대쪽' : g.blockWhy === 'island' ? '🚧 가운데 섬이에요' : '🚧 차는 찻길로만 다녀요!') : (g.auto ? '🚗 콕 누른 곳으로 가요! 스틱을 밀면 직접 운전' : '🕹️ 스틱으로 운전하거나, 가고 싶은 곳을 콕!'); }
      else if (g.mode === 'ride') { if (st === 'open') hint = 'pick'; else { hint = 'text'; hintText = st === 'moving' ? `🛗 슝~ ${n}층` : '🛗 문이 움직여요'; } }
      else if (inCorridor(g.x, g.z)) { if (st === 'open') hint = 'enter'; else if (st !== 'idle') { hint = 'text'; hintText = `🛗 엘리베이터가 오고 있어요... ${n}층`; } else hint = g.z < HALL_Z - 0.1 && g.x > 0.1 ? 'call' : 'corridor'; }
      else if (g.x < 1.22 && g.z > 2.84 && g.z < 4.38) hint = g.shoes ? 'door' : 'shoes';
      const canSkip = g.mode === 'drive' && !!g.auto && !g.skipping && g.remain > 300;
      const key = `${hint}|${hintText}|${g.mode}|${n}|${st}|${g.el.target}|${g.outside}|${g.wide}|${g.pet}|${g.grandIn}|${!!g.samSeen}|${canSkip}|${!!g.inCar}|${!!g.scoot}|${g.trip ? g.trip.stage : ''}|${g.y < -0.8}|${g.outside && Math.hypot(g.x - HOME_FRONT.x, g.z - HOME_FRONT.z) > 6}`;
      if (key !== g.lastUi) { g.lastUi = key; setUi({ hint, hintText, mode: g.mode, grandIn: !!g.grandIn, samSeen: !!g.samSeen, inCar: !!g.inCar, canSkip, trip: g.trip ? g.trip.stage : null, scoot: !!g.scoot, canScoot: g.outside && g.y < -0.8, far: g.outside && Math.hypot(g.x - HOME_FRONT.x, g.z - HOME_FRONT.z) > 6, floor: n, busy: st !== 'open', done: g.outside, wide: g.wide, pet: g.pet || null, target: st === 'closing' || st === 'moving' ? g.el.target : null }); }
    };
    raf = requestAnimationFrame(loop);
    later(() => say(g.restored && g.mode === 'drive' ? VOICE.advDrive() : g.restored && g.mode === 'lobby' ? VOICE.advBack() : VOICE.advStart()), 600);
    if (g.restored && g.mode === 'lobby' && g.outside) sayWeather(g.pet ? 4500 : 9000);

    return () => {
      savePos(); alive = false; WALK.dispose(); cancelAnimationFrame(raf); timers.forEach(clearTimeout); cv.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey);
      W.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
      freeGL(renderer, cv);
      if (import.meta.env.DEV) delete window.__adv;
    };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // 🎵 차 안에서 노래: 유나 목소리 '아빠, 노래 들어 줘!' → 끝나면 아빠가 '무슨 노래 들을까?' + 노래 고르기 (동요 탭과 같은 MP3)
  const askSong = () => {
    if (nowSong) { setSongPick(v => !v); return; }   // 노래가 나오는 중이면 노래 목록만 (다른 노래로 바꾸거나 끄기)
    const old = kidVoiceRef.current; if (old) { old.onended = null; old.onerror = null; old.pause(); }
    setSongPick(false); if (stopSong) stopSong();
    try { audio.interruptVoice && audio.interruptVoice(); } catch { /* 무시 */ }
    let done = false, tm = null;
    const next = () => { if (done) return; done = true; clearTimeout(tm); if (kidVoiceRef.current !== a) return; apiRef.current.dadSongAsk?.(); setSongPick(true); };
    const a = audio.track(new Audio('/adventure/kid-song.mp3')); kidVoiceRef.current = a;
    a.onended = next; a.onerror = next; tm = setTimeout(next, 4500);
    if (audio.muted) next(); else a.play().catch(next);
  };
  useEffect(() => () => { const a = kidVoiceRef.current; if (a) { a.onended = null; a.onerror = null; a.pause(); } }, []);
  useEffect(() => { if (!ui.inCar) setSongPick(false); }, [ui.inCar]);
  const btn = (bg, color = '#ffffff') => ({ border: 'none', borderRadius: '24px', minHeight: '52px', padding: '0 20px', background: bg, color, fontFamily: JUA, fontSize: '1.15rem', cursor: 'pointer', touchAction: 'manipulation', whiteSpace: 'nowrap' });
  const hint = ui.hint === 'text' ? ui.hintText : HINTS[ui.hint];
  const floors = Array.from({ length: ADV_FLOORS }, (_, i) => ADV_FLOORS - i);
  return (
    <div ref={rootRef} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '0.6rem', ...(full ? { position: 'fixed', inset: 0, zIndex: 1000, background: '#ffffff', padding: '8px', boxSizing: 'border-box', height: '100dvh' } : {}) }}>
      <style>{'@keyframes advFound { 0% { transform: scale(0.3); opacity: 0; } 12% { transform: scale(1.08); opacity: 1; } 20% { transform: scale(1); } 78% { transform: scale(1) translate(0, 0); opacity: 1; } 100% { transform: scale(0.15) translate(-260%, 260%); opacity: 0; } }'}</style>
      <style>{'@keyframes advPop { 0% { transform: translateY(0) scale(0.4); opacity: 0; } 20% { transform: translateY(-14px) scale(1.2); opacity: 1; } 100% { transform: translateY(-70px) scale(1); opacity: 0; } }'}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        <button onClick={() => { apiRef.current.reset?.(); onRestart(); }} style={btn('#eff3f8', '#1e2b4a')}>🔄 처음부터</button>
        <div style={{ flex: 1, textAlign: 'center', fontFamily: JUA, fontSize: '1.4rem', color: '#2b6cb0' }}>🏡 유나의 모험 · {ui.mode === 'home' ? '우리 집' : ui.mode === 'ride' ? `엘리베이터 ${ui.floor}층` : ui.mode === 'board' || ui.mode === 'drive' || ui.mode === 'pickup' ? '아빠 차' : ui.done ? '우리 단지' : '1층'}</div>
        {ui.done && ui.mode === 'lobby'
          ? <button onClick={() => apiRef.current.toggleWide()} style={btn(ui.wide ? '#4dabf7' : '#e7f5ff', ui.wide ? '#ffffff' : '#1c7ed6')}>{ui.wide ? '🚶 유나 보기' : '🔭 단지 전체'}</button>
          : <div style={{ width: '120px' }} />}
        {ui.done && ui.mode === 'lobby' && ui.far && !ui.trip && <button onClick={() => apiRef.current.goHomeBld()} style={btn('#fff4e6', '#d9480f')}>🏠 420동 앞으로</button>}
        <button onClick={toggleFull} aria-label={full ? '작게 보기' : '전체화면'} style={btn('#e7f5ff', '#1c7ed6')}>{full ? '↙️ 작게' : '⛶ 전체화면'}</button>
      </div>
      <div ref={wrapRef} style={{ flex: 1, minHeight: 0, position: 'relative', borderRadius: '26px', overflow: 'hidden', boxShadow: '0 16px 30px -18px rgba(43,108,176,0.55)', background: '#cdeafd' }}>
        <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none', cursor: 'pointer' }} />
        {hint && <div style={{ position: 'absolute', left: 0, right: 0, top: '12px', textAlign: 'center', pointerEvents: 'none' }}>
          <span style={{ display: 'inline-block', background: 'rgba(255,255,255,0.9)', borderRadius: '18px', padding: '6px 16px', fontFamily: JUA, fontSize: '1.25rem', color: '#1e3a5f', boxShadow: '0 4px 12px -6px rgba(0,0,0,0.3)' }}>{hint}</span>
        </div>}
        {wx && ui.mode === 'lobby' && ui.done && (
          <div style={{ position: 'absolute', left: '12px', top: hint ? '56px' : '12px', background: 'rgba(255,255,255,0.88)', borderRadius: '16px', padding: '4px 12px', fontFamily: JUA, fontSize: '1.05rem', color: '#1e3a5f', pointerEvents: 'none', boxShadow: '0 4px 10px -6px rgba(0,0,0,0.3)' }}>
            {(WX_LABEL[wx.kind] || WX_LABEL.clear)[0]} {(WX_LABEL[wx.kind] || WX_LABEL.clear)[1]}{wx.snowy && wx.kind !== 'snow' ? ' · 눈 쌓임' : ''} · {wx.temp}°
          </div>
        )}
        {ui.mode === 'ride' && (
          <div style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', background: 'rgba(55,65,81,0.92)', borderRadius: '24px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center', boxShadow: '0 16px 30px -14px rgba(0,0,0,0.6)' }}>
            <div style={{ background: '#111827', color: '#ffb020', fontFamily: 'Arial, sans-serif', fontWeight: 800, fontSize: '2rem', borderRadius: '12px', padding: '4px 22px', minWidth: '70px', textAlign: 'center' }}>{ui.floor}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '7px' }}>
              {floors.map(n => {
                const lit = ui.target === n, here = ui.floor === n && !ui.busy;
                return <button key={n} disabled={ui.busy} onClick={() => apiRef.current.pressFloor(n)} style={{ width: '52px', height: '52px', borderRadius: '26px', border: n === 1 ? '3px solid #51cf66' : '3px solid #9ca3af', background: lit ? '#ffb020' : here ? '#dbeafe' : '#f9fafb', color: '#1f2937', fontFamily: JUA, fontSize: '1.25rem', cursor: ui.busy ? 'default' : 'pointer', touchAction: 'manipulation', opacity: ui.busy && !lit ? 0.6 : 1, padding: 0 }}>{n}</button>;
              })}
            </div>
          </div>
        )}
        {shoePick && ui.mode === 'home' && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(30,41,59,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
            <div style={{ position: 'relative', background: '#fffaf3', borderRadius: '28px', padding: '18px 18px 20px', boxShadow: '0 20px 40px -18px rgba(0,0,0,0.5)', maxWidth: '640px', width: '100%' }}>
              <button onClick={() => apiRef.current.closePick()} aria-label="닫기" style={{ position: 'absolute', right: '12px', top: '10px', width: '44px', height: '44px', borderRadius: '22px', border: 'none', background: '#eff3f8', color: '#1e2b4a', fontSize: '1.3rem', cursor: 'pointer', touchAction: 'manipulation' }}>✕</button>
              <div style={{ textAlign: 'center', fontFamily: JUA, fontSize: '1.5rem', color: '#2b6cb0', marginBottom: '14px' }}>👟 어떤 신발을 신을까요?</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                {SHOE_KINDS.map(sk => {
                  const img = shoeThumbs()[sk.id];
                  return (
                    <button key={sk.id} onClick={() => apiRef.current.pickShoe(sk.id)} style={{ border: `4px solid ${sk.color}`, borderRadius: '22px', background: '#ffffff', padding: '8px 6px 10px', cursor: 'pointer', touchAction: 'manipulation', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                      {img ? <img src={img} alt="" draggable={false} style={{ width: '100%', maxWidth: '170px', aspectRatio: '220 / 160', objectFit: 'contain', pointerEvents: 'none' }} />
                        : <div style={{ width: '80px', height: '80px', borderRadius: '40px', background: sk.color }} />}
                      <span style={{ fontFamily: JUA, fontSize: '1.1rem', color: '#374151' }}>{SHOE_NAMES[sk.kind]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        {celebrate && (
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: '18px', display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
            <div style={{ fontFamily: JUA, fontSize: '2rem', color: '#db2777', textShadow: '0 3px 0 #fff', background: 'rgba(255,255,255,0.85)', borderRadius: '22px', padding: '6px 22px' }}>🌳 우리 단지 탐험 시작!</div>
          </div>
        )}
        {ui.done && ui.mode === 'lobby' && !petPick && (
          <button onClick={() => apiRef.current.openPet()} style={{ ...btn('rgba(255,255,255,0.92)', '#1e3a5f'), position: 'absolute', left: '12px', bottom: '12px', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' }}>
            <img src={PET_PHOTOS[ui.pet === 'dog' || ui.pet === 'cat' ? ui.pet : 'dog']} alt="" style={{ width: '30px', height: '30px', borderRadius: '15px', objectFit: 'cover', verticalAlign: 'middle', marginRight: '6px' }} />산책 친구
          </button>
        )}
        {ui.done && ui.mode === 'lobby' && ui.canScoot && !petPick && !ui.trip && (
          <button onClick={() => apiRef.current.startSchool()} style={{ ...btn('rgba(255,255,255,0.92)', '#e8590c'), position: 'absolute', right: '12px', bottom: '12px', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' }}>🎒 어린이집 가기</button>
        )}
        {ui.done && ui.mode === 'lobby' && ui.canScoot && !petPick && !ui.trip && !shopOpen && (
          <button onClick={() => apiRef.current.startShop()} style={{ ...btn('rgba(255,255,255,0.92)', '#008061'), position: 'absolute', right: '12px', bottom: '74px', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' }}>🛒 슈퍼 가기</button>
        )}
        {ui.trip === 'walk' && (
          <button onClick={() => apiRef.current.skipSchool()} style={{ ...btn('rgba(255,243,191,0.97)', '#e8590c'), position: 'absolute', right: '12px', bottom: '12px', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' }}>⏩ 슝~ 어린이집으로</button>
        )}
        {ui.done && ui.mode === 'lobby' && ui.canScoot && !petPick && !ui.trip && (
          <button onClick={() => apiRef.current.toggleScoot()} style={{ ...btn(ui.scoot ? '#f783ac' : 'rgba(255,255,255,0.92)', ui.scoot ? '#ffffff' : '#c2255c'), opacity: !ui.scoot && wx && (wx.kind === 'rain' || wx.kind === 'snow') ? 0.5 : 1, position: 'absolute', left: '316px', bottom: '12px', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' }}>
            {ui.scoot ? '🚶 내리기' : <><ScooterIcon /> 킥보드 타기{wx && (wx.kind === 'rain' || wx.kind === 'snow') ? (wx.kind === 'rain' ? ' 🌧️' : ' ❄️') : ''}</>}
          </button>
        )}
        {ui.done && ui.mode === 'lobby' && !petPick && (
          <button onClick={() => setPocketOpen(true)} style={{ ...btn('rgba(255,255,255,0.92)', '#7c4a1e'), position: 'absolute', left: '172px', bottom: '12px', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' }}>
            👝 주머니{Object.values(pocket).reduce((a, b) => a + b, 0) ? ` ${Object.values(pocket).reduce((a, b) => a + b, 0)}` : ''}
          </button>
        )}
        {found && (
          <div key={found.key} style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
            <div style={{ background: 'rgba(255,250,240,0.95)', borderRadius: '32px', padding: '18px 34px 22px', textAlign: 'center', boxShadow: '0 20px 40px -16px rgba(0,0,0,0.5)', animation: 'advFound 2.6s ease-in-out forwards' }}>
              {findThumbs()[found.kind] ? <img src={findThumbs()[found.kind]} alt="" style={{ width: '180px', height: '180px', display: 'block', margin: '0 auto' }} /> : <div style={{ fontSize: '6rem' }}>🌰</div>}
              <div style={{ fontFamily: JUA, fontSize: '1.9rem', color: '#7c4a1e' }}>유나가 {FIND_INFO[found.kind].name}{FIND_INFO[found.kind].obj} 주웠어요!</div>
              <div style={{ fontFamily: JUA, fontSize: '1.2rem', color: '#a0785a', marginTop: '4px' }}>👝 주머니에 쏙!</div>
            </div>
          </div>
        )}
        {pocketOpen && (
          <div onClick={() => setPocketOpen(false)} style={{ position: 'absolute', inset: 0, background: 'rgba(30,41,59,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
            <div onClick={(e) => e.stopPropagation()} style={{ position: 'relative', background: '#f8ecd9', border: '6px solid #b07a45', borderRadius: '30px', padding: '18px 18px 22px', boxShadow: '0 20px 40px -18px rgba(0,0,0,0.5)', maxWidth: '560px', width: '100%' }}>
              <button onClick={() => setPocketOpen(false)} aria-label="닫기" style={{ position: 'absolute', right: '12px', top: '10px', width: '44px', height: '44px', borderRadius: '22px', border: 'none', background: '#ead6b8', color: '#5c4030', fontSize: '1.3rem', cursor: 'pointer', touchAction: 'manipulation' }}>✕</button>
              <div style={{ textAlign: 'center', fontFamily: JUA, fontSize: '1.6rem', color: '#7c4a1e', marginBottom: '14px' }}>👝 유나의 주머니</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                {(() => {
                  const have = Object.keys(FIND_INFO).filter(k => pocket[k] > 0), slots = [...have, ...Array(Math.max(0, 8 - have.length)).fill(null)];
                  return slots.map((k, i) => (
                    <div key={k || 'e' + i} style={{ position: 'relative', aspectRatio: '1', borderRadius: '18px', background: k ? '#fffaf2' : 'rgba(255,255,255,0.35)', border: k ? '3px solid #d9a066' : '3px dashed #d2b48c', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      {k && <>
                        {findThumbs()[k] ? <img src={findThumbs()[k]} alt="" style={{ width: '72%', pointerEvents: 'none' }} /> : <span style={{ fontSize: '2.4rem' }}>🌰</span>}
                        <span style={{ fontFamily: JUA, fontSize: '0.95rem', color: '#5c4030', textAlign: 'center', lineHeight: 1.1 }}>{FIND_INFO[k].name}</span>
                        <span style={{ position: 'absolute', right: '6px', top: '6px', minWidth: '30px', height: '30px', borderRadius: '15px', background: '#e8590c', color: '#fff', fontFamily: JUA, fontSize: '1.05rem', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 6px' }}>{pocket[k]}</span>
                      </>}
                    </div>
                  ));
                })()}
              </div>
              {!Object.values(pocket).some(v => v > 0) && <div style={{ textAlign: 'center', fontFamily: JUA, fontSize: '1.1rem', color: '#8a6a4a', marginTop: '12px' }}>나무 밑에서 반짝이는 것을 콕 눌러 주워 보세요!</div>}
              <div style={{ textAlign: 'center', fontFamily: JUA, fontSize: '0.95rem', color: '#8a6a4a', marginTop: '8px' }}>🐿️ 도토리·밤·솔방울은 다람쥐에게 줄 수 있어요 · 🧺 집 거실 바구니에도 모여요</div>
              <div style={{ fontFamily: JUA, fontSize: '1.25rem', color: '#7c4a1e', margin: '14px 0 8px' }}>🌷 유나가 만난 꽃</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {Object.keys(FLOWERS).filter(k => flowers[k] > 0).map(k => <span key={k} style={{ background: '#fffaf2', border: '3px solid #f3c4d6', borderRadius: '16px', padding: '4px 12px', fontFamily: JUA, fontSize: '1.05rem', color: '#5c4030' }}>{FLOWERS[k].emoji} {FLOWERS[k].name}</span>)}
                {!Object.keys(FLOWERS).some(k => flowers[k] > 0) && <span style={{ fontFamily: JUA, fontSize: '1rem', color: '#a08060' }}>꽃밭을 콕 눌러 꽃 냄새를 맡아 보세요!</span>}
              </div>
            </div>
          </div>
        )}
        {petPick && ui.mode === 'lobby' && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(30,41,59,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
            <div style={{ position: 'relative', background: '#fffaf3', borderRadius: '28px', padding: '18px 18px 20px', boxShadow: '0 20px 40px -18px rgba(0,0,0,0.5)', maxWidth: '560px', width: '100%' }}>
              <button onClick={() => apiRef.current.closePet()} aria-label="닫기" style={{ position: 'absolute', right: '12px', top: '10px', width: '44px', height: '44px', borderRadius: '22px', border: 'none', background: '#eff3f8', color: '#1e2b4a', fontSize: '1.3rem', cursor: 'pointer', touchAction: 'manipulation' }}>✕</button>
              <div style={{ textAlign: 'center', fontFamily: JUA, fontSize: '1.5rem', color: '#2b6cb0', marginBottom: '14px' }}>🐾 누구랑 같이 산책할까요?</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                {[['dog', '#f97316'], ['cat', '#ec4899'], ['none', '#94a3b8']].map(([k, c]) => (
                  <button key={k} onClick={() => apiRef.current.pickPet(k)} style={{ border: `4px solid ${c}`, borderRadius: '22px', background: ui.pet === k ? '#fff3bf' : '#ffffff', padding: '12px 6px', cursor: 'pointer', touchAction: 'manipulation', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                    <img src={PET_PHOTOS[k]} alt={k === 'none' ? '혼자 걷는 아이' : PET_NAMES[k]} draggable={false} style={{ width: '100%', maxWidth: '150px', aspectRatio: '1', objectFit: 'cover', borderRadius: '16px', display: 'block' }} />
                    <span style={{ fontFamily: JUA, fontSize: '1.15rem', color: '#374151' }}>{k === 'none' ? '혼자 걸을래요' : PET_NAMES[k]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        {ui.mode === 'drive' && (() => {
          return <>
            <DriveStick onMove={(x, y) => apiRef.current.stick?.(x, y)} />
            <button onClick={() => apiRef.current.honk()} aria-label="빵빵" style={{ position: 'absolute', right: '18px', bottom: '22px', width: '96px', height: '96px', borderRadius: '48px', border: '5px solid rgba(255,255,255,0.9)', background: 'rgba(232,89,12,0.9)', color: '#fff', fontSize: '2.4rem', cursor: 'pointer', touchAction: 'manipulation', boxShadow: '0 8px 16px -8px rgba(0,0,0,0.5)', padding: 0 }}>📯</button>
            {ui.inCar && <button onClick={askSong} aria-label="노래" style={{ position: 'absolute', right: '18px', bottom: '134px', width: '96px', height: '96px', borderRadius: '48px', border: '5px solid rgba(255,255,255,0.9)', background: nowSong ? 'rgba(132,94,247,0.95)' : 'rgba(240,101,149,0.95)', color: '#fff', fontSize: '2.4rem', cursor: 'pointer', touchAction: 'manipulation', boxShadow: '0 8px 16px -8px rgba(0,0,0,0.5)', padding: 0 }}>🎵</button>}
            <div style={{ position: 'absolute', right: '12px', top: '60px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button onClick={() => apiRef.current.toggleView?.()} style={{ ...btn(ui.inCar ? 'rgba(255,244,230,0.97)' : 'rgba(243,240,255,0.97)', ui.inCar ? '#d9480f' : '#6741d9'), boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' }}>{ui.inCar ? '🚙 밖에서 보기' : '👀 시점 바꾸기'}</button>
              <button onClick={() => apiRef.current.parkCar()} style={{ ...btn('rgba(255,255,255,0.92)', '#1c4f9c'), boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' }}>🅿️ 주차하고 내리기</button>
              {ui.canSkip && <button onClick={() => apiRef.current.startSkip?.()} style={{ ...btn('rgba(255,243,191,0.97)', '#e8590c'), boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' }}>⏩ 슝~ 건너뛰기</button>}
              {!ui.grandIn && <button onClick={() => apiRef.current.goYongin?.()} style={{ ...btn('rgba(235,251,238,0.95)', '#2b8a3e'), boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' }}>🏡 용인 할아버지 댁</button>}
              {!ui.grandIn && <button onClick={() => apiRef.current.goToy?.()} style={{ ...btn('rgba(231,245,255,0.95)', '#1c7ed6'), boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' }}>🧸 장난감도서관</button>}
              <button onClick={() => apiRef.current.goGrand?.()} style={{ ...btn(ui.grandIn || ui.samSeen ? 'rgba(231,245,255,0.95)' : 'rgba(255,240,246,0.95)', ui.grandIn || ui.samSeen ? '#1c7ed6' : '#d6336c'), boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' }}>{ui.grandIn || ui.samSeen ? '🏠 우리 집 가기' : '👵 할머니 댁 가기'}</button>
            </div>
          </>;
        })()}
        {ui.mode === 'drive' && ui.inCar && songPick && (
          <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 'min(92%, 520px)', maxHeight: '78%', overflowY: 'auto', background: 'rgba(255,255,255,0.97)', borderRadius: '28px', padding: '18px', boxShadow: '0 18px 40px -16px rgba(0,0,0,0.6)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ fontFamily: JUA, fontSize: '1.5rem', color: '#6741d9', textAlign: 'center' }}>{nowSong ? `🎶 지금: ${nowSong}` : '🎵 무슨 노래 들을까?'}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '10px' }}>
              {songs.map((sg, i) => (
                <button key={sg.id} onClick={() => { setSongPick(false); if (playSong) playSong(i); }} style={{ ...btn(nowSong === sg.title ? '#e5dbff' : '#f8f9fa', '#343a40'), minHeight: '60px', whiteSpace: 'normal', textAlign: 'left', border: '2px solid #e9ecef' }}>🎶 {sg.title}</button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {nowSong && <button onClick={() => { setSongPick(false); if (stopSong) stopSong(); }} style={btn('#fff0f6', '#c2255c')}>⏹ 노래 끄기</button>}
              <button onClick={() => setSongPick(false)} style={btn('#e7f5ff', '#1c7ed6')}>닫기</button>
            </div>
          </div>
        )}
        {classOpen && <React.Suspense fallback={<div style={{ position: 'absolute', inset: 0, zIndex: 6, background: '#fff4e6', borderRadius: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem' }}>🏫</div>}><DaycareRoom audio={audio} say={(x) => speak(x)} VOICE={VOICE} makeTeacher={makeDaycareTeacher} onLeave={() => apiRef.current.leaveSchool()} /></React.Suspense>}
        {toyOpen && <React.Suspense fallback={<div style={{ position: 'absolute', inset: 0, zIndex: 6, background: '#e7f5ff', borderRadius: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem' }}>🧸</div>}><ToyCenter audio={audio} say={(x) => speak(x)} VOICE={VOICE} rented={loadRented()} onRent={(ids) => apiRef.current.rentToys(ids)} onLeave={() => apiRef.current.leaveToy()} /></React.Suspense>}
        {ygOpen && <React.Suspense fallback={<div style={{ position: 'absolute', inset: 0, zIndex: 6, background: '#e9f5db', borderRadius: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem' }}>🏡</div>}><GrandpaHouse audio={audio} say={(x) => speak(x)} VOICE={VOICE} onLeave={() => apiRef.current.leaveYongin()} /></React.Suspense>}
        {smOpen && <React.Suspense fallback={<div style={{ position: 'absolute', inset: 0, zIndex: 6, background: '#fff0f6', borderRadius: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem' }}>👵</div>}><SamikHouse audio={audio} say={(x) => speak(x)} VOICE={VOICE} onLeave={() => apiRef.current.leaveSamik()} /></React.Suspense>}
        {shopOpen && <React.Suspense fallback={<div style={{ position: 'absolute', inset: 0, zIndex: 6, background: '#f1f3f5', borderRadius: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem' }}>🏪</div>}><ConvenienceStore audio={audio} say={(x) => speak(x)} VOICE={VOICE} onLeave={(b) => apiRef.current.leaveShop(b)} /></React.Suspense>}
        {chalk && <ChalkBoard ck={chalk} onClose={() => apiRef.current.closeChalk()} />}
        {skipMap && <SkipMap data={skipMap} onDone={() => (skipMap.trip ? apiRef.current.finishSchoolSkip?.() : skipMap.shop ? apiRef.current.finishShopJump?.() : skipMap.walk ? apiRef.current.finishHomeJump?.() : apiRef.current.finishSkip?.())} />}
        {flash && <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.85)', pointerEvents: 'none' }} />}
        {ui.done && <div style={{ position: 'absolute', right: '10px', bottom: '6px', fontSize: '0.7rem', color: 'rgba(30,41,59,0.6)', pointerEvents: 'none' }}>단지 배치 © OpenStreetMap</div>}
      </div>
    </div>
  );
}
