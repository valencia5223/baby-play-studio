// 🏠 유나의 방: 유나마트에서 번 돈으로 집을 사고(원룸 → 펜트하우스) 가구·소품을 사서 꾸민다
//  - 맨 위 메뉴 '유나의 방' 으로 들어온다. 목록·값·저장은 roomData.js, 3D 모형은 roomModels.js
//  - 조작: 가구를 끌면 옮기기, 콕 누르면 고르기(돌리기·넣어 두기) + 유나가 와서 쓴다, 빈 곳을 끌면 둘러보기, 두 손가락은 확대
//  - 아이패드 프로 1세대 기준 성능: 그림자는 가구가 바뀔 때만 한 번 계산(autoUpdate 끔), 바뀐 것이 없으면 다시 그리지 않고
//    유나만 움직일 땐 30프레임(한동안 안 만지면 15), 느리면 해상도를 한 단계씩 낮춤, 창을 열면 그리기를 멈춤
import { freeGL } from './glFree.js';
import { dropPics } from './dropPics.js';
import { freshImages, isBlack } from './glbImages.js';
import React, { Fragment, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { attachJosa, VOICE } from './voiceLines.js';
import { fmtWon, fmtBig } from './shopData.js';
import { makeYuna } from './AdventureGame.jsx';
import { dressYuna } from './peopleModel.js';
import { makeStill } from './stillLayer.js';
import { HOMES, HOME_BY_ID, ROOM_CATS, ROOM_ITEMS, ITEM_BY_ID, SKINS, SKIN_BY_ID, GIFT_ITEM, RESERVE, shopMoney, canPay, pay, refund, usedPrice, isDeposit, homeFee, homeBack, takeFood, loadRoom, saveRoom, freshLayout } from './roomData.js';
import { DAYCARE_FRIENDS, ANIMAL_FRIENDS, FRIEND_BY_ID, FREE_PETS, REPTILES, PET_BY_ID, HUNGRY_MS, DIRTY_MS, PET_GROW_HOURS, GROW_SAD, GROW_MIN, petStage } from './friendsData.js';
import { makeGuest, makeRoomPet } from './friendModels.js';
import { RENT, loadRent, letHome, endLet, applicants } from './rentData.js';
import { OUTFITS, HATS } from './closetData.js';
import { makeClothes } from './yunaClothes.js';
import { buildHome, spawnItem, makeBlob, skinPic, trimItems } from './roomModels.js';
import { herd } from './realPets.js';
import { qualityOf, keepQuality } from './quality.js';
import { quilt } from './realFurniture.js';
import openPage from './openPage.jsx';
import './room.css';

const Tank = openPage(() => import('./AquariumGame.jsx'), '어항을 들여다보는 중이에요');   // 어항을 누르면 '내 어항'(같은 물고기)이 열린다

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const skinCss = (k) => ({ backgroundImage: `url(${skinPic(k)})`, backgroundColor: k.color || '#fff', backgroundBlendMode: 'multiply', filter: `brightness(${k.bright || 1})` });   // 벽지·바닥 견본 (색 입힌 마루도)
const DPRS = [1.5, 1.25, 1];
import { autoOrder, autoSpot } from './autoPlace.js';
const CELL = 0.16, BODY = 0.15;   // 유나 길찾기 칸 · 몸 반지름
let visiting = [];   // 지금 놀러 와 있는 친구 id (다른 탭에 갔다 와도 그대로, 앱을 끄면 집에 간다)

// ── 바닥 자리 계산 (돌아간 네모끼리 겹치는지) ──
const axes = (b) => { const c = Math.cos(b.r || 0), s = Math.sin(b.r || 0); return [[c, -s], [s, c]]; };   // 가로축 · 앞뒤축 (x, z)
const reach = (b, ax) => { const [u, v] = axes(b); return b.hw * Math.abs(u[0] * ax[0] + u[1] * ax[1]) + b.hd * Math.abs(v[0] * ax[0] + v[1] * ax[1]); };
const overlap = (a, b, gap = -0.012) => [...axes(a), ...axes(b)].every(ax => Math.abs((a.x - b.x) * ax[0] + (a.z - b.z) * ax[1]) < reach(a, ax) + reach(b, ax) + gap);
const inside = (b, x, z, m = 0) => { const [u, v] = axes(b), dx = x - b.x, dz = z - b.z; return Math.abs(dx * u[0] + dz * u[1]) < b.hw - m && Math.abs(dx * v[0] + dz * v[1]) < b.hd - m; };

// 벽 네 면: 벽을 따라가는 축이 z 인지 · 벽 장식이 바라보는 방향
const alongZ = (side) => side === 'l' || side === 'r', FACE = { b: 0, l: Math.PI / 2, f: Math.PI, r: -Math.PI / 2 };

// 떠오르는 그림 (💤 🎵 💖)
const emoTex = new Map();
const emo = (ch) => {
  if (!emoTex.has(ch)) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = '46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 32, 36); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; emoTex.set(ch, t); }
  return emoTex.get(ch);
};
// 텔레비전에 나오는 그림
let tvTex = null;
const tvPicture = () => {
  if (tvTex) return tvTex;
  const c = document.createElement('canvas'); c.width = 384; c.height = 216; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 216); g.addColorStop(0, '#4aa3df'); g.addColorStop(0.7, '#bfe6f5'); x.fillStyle = g; x.fillRect(0, 0, 384, 216);
  x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(310, 52, 26, 0, TAU); x.fill();
  x.fillStyle = '#ffffff'; [[90, 50, 20], [114, 44, 26], [142, 52, 18]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); });
  x.fillStyle = '#6fb35a'; x.beginPath(); x.ellipse(110, 226, 210, 76, 0, 0, TAU); x.fill(); x.fillStyle = '#4f9a4a'; x.beginPath(); x.ellipse(320, 236, 180, 78, 0, 0, TAU); x.fill();
  x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(170, 146, 34, 25, 0, 0, TAU); x.fill(); x.beginPath(); x.arc(204, 126, 17, 0, TAU); x.fill(); [198, 210].forEach(a => { x.beginPath(); x.ellipse(a, 104, 5, 15, 0, 0, TAU); x.fill(); });
  x.fillStyle = '#333'; x.beginPath(); x.arc(209, 124, 2.6, 0, TAU); x.fill(); x.fillStyle = '#f59ab0'; x.beginPath(); x.arc(218, 130, 3, 0, TAU); x.fill();
  tvTex = new THREE.CanvasTexture(c); tvTex.colorSpace = THREE.SRGBColorSpace; return tvTex;
};
// 반짝반짝 작은 별 (피아노) · 카세트 춤곡 [음, 박]
const N = { c: 523.25, d: 587.33, e: 659.25, f: 698.46, g: 783.99, a: 880, b: 987.77, C: 1046.5 };
const STAR = 'c1 c1 g1 g1 a1 a1 g2 f1 f1 e1 e1 d1 d1 c2'.split(' '), DANCE = 'e1 g1 a1 g1 e1 g1 a2 c1 e1 g1 e1 d1 e1 c2 e1 g1 a1 C1 a1 g1 e2'.split(' ');

// 집 계약 도장: 1.4초 동안 꾹 누르고 있어야 산다 (스쳐서 비싼 집을 사지 않게)
// 두 집을 같은 거리에서 찍은 사진으로 나란히: 얼마나 넓어지는지 한눈에
// 집 사진: 가구를 놓은 모습(in_)
function HomePhoto({ h }) {
  return <div className="room-photo"><img src={`/room/thumb/in_${h.id}.jpg`} alt={`${h.name} 실내`} /></div>;
}
function SizeUp({ from, to, pic = 'size' }) {
  return <div className="room-move">{[from, to].map((h, i) => <Fragment key={h.id}>{i > 0 && <b>➜</b>}<figure><div className="room-photo"><img src={`/room/thumb/${pic}_${h.id}.jpg`} alt="" /><b className="room-tag">{h.name}</b></div><figcaption><em>{h.py}평</em></figcaption></figure></Fragment>)}</div>;
}
function StampButton({ onDone, onStart }) {
  const [on, setOn] = useState(false), T = useRef(0);
  const stop = () => { clearTimeout(T.current); setOn(false); };
  useEffect(() => () => clearTimeout(T.current), []);
  return <button className={`is-buy is-stamp${on ? ' is-on' : ''}`} onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 무시 */ } onStart(); setOn(true); clearTimeout(T.current); T.current = setTimeout(onDone, 1400); }}
    onPointerUp={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()} onClick={(e) => { if (e.detail === 0) onDone(); }}><i /><span>꾹 눌러 도장 찍기</span></button>;
}

export default function RoomGame({ audio, speak, onClose }) {
  const canvasRef = useRef(null), wrapRef = useRef(null), E = useRef(null), S = useRef(null);
  if (!S.current) S.current = loadRoom();
  const [ui, setUi] = useState(() => ({ money: shopMoney(), cur: S.current.cur, homes: S.current.homes.length, sel: null, night: false, busy: true, stash: S.current.stash.length }));
  const [panel, setPanel] = useState(S.current.cur ? null : 'estate');
  const [cat, setCat] = useState('bed');
  const [toast, setToast] = useState(null);
  const [want, setWant] = useState(null);   // 살까 말까 고르는 중 { kind: item|skin|home, it }
  const say = (t) => { try { speak(t); } catch { /* 무시 */ } };
  useEffect(() => { const on = () => setUi(u => ({ ...u, money: shopMoney() })); window.addEventListener('bps-shop', on); return () => window.removeEventListener('bps-shop', on); }, []);   // 마트가 뒤에서 버는 돈
  const [rent, setRent] = useState(loadRent);   // 세준 집들
  useEffect(() => { const on = (e) => { setRent(loadRent()); audio.playYum(); say(VOICE.roomRentPaid()); tell(`월세 ${fmtBig(e.detail.sum)}이 들어왔어요`); }; window.addEventListener('bps-rent', on); return () => window.removeEventListener('bps-rent', on); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const sync = (o = {}) => setUi(u => ({ ...u, money: shopMoney(), cur: S.current.cur, homes: S.current.homes.length, stash: S.current.stash.length, ...o }));
  const toastT = useRef(0);
  const tell = (text) => { clearTimeout(toastT.current); setToast(text); toastT.current = setTimeout(() => setToast(null), 3200); };
  useEffect(() => () => clearTimeout(toastT.current), []);
  const panelRef = useRef(panel); panelRef.current = panel;

  useEffect(() => {
    const cv = canvasRef.current, wrap = wrapRef.current;
    let alive = true, raf = 0; const timers = new Set();
    const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms); timers.add(id); return id; };

    dropPics();   // 요리 놀이 등이 쌓아 둔 그림을 비우고 시작
    // ── 렌더러 · 빛 ──
    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, stencil: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
    const scene = new THREE.Scene(), DAY = new THREE.Color('#dde7f0'), NIGHT = new THREE.Color('#2b3358'); scene.background = DAY.clone();
    const makeEnv = () => { const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(new RoomEnvironment(), 0.04); pm.dispose(); return rt; }; let envRT = makeEnv(); scene.environment = envRT.texture;
    // 아이패드에서 사육장을 다녀오면 사람·동물이 새까맣게 나오던 문제: 그래픽 상태를 처음부터 다시 맞추고 빛 정보와 몸 질감을 새로 올린다
    const heal = () => { renderer.resetState(); const o = envRT; envRT = makeEnv(); scene.environment = envRT.texture; o.dispose(); const seen = new Set(); everyone().forEach(A => A.w.traverse(q => [].concat(q.material || []).forEach(m => { if (seen.has(m)) return; seen.add(m); ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'].forEach(k => { const x = m[k]; if (x && x.image && !seen.has(x.source)) { seen.add(x.source); x.needsUpdate = true; } }); }))); if (g.H) still.reset(); reshadow(); };
    // 겉그림까지 원본에서 새로 풀어 입힌 뒤, 그래도 유나가 새까맣게 나오면 몇 번 더 되살린다 (glbImages.js)
    const revive = async (every, n = 0) => {
      if (g.terra) { g.terra.fresh(); return; } await freshImages([...everyone().map(A => A.w), ...(every ? [...g.items.map(P => P.grp), g.H && g.H.root] : [])]); if (!alive || g.terra || g.parked) return; heal();
      later(() => { if (g.terra || g.parked || !g.H || n > 3 || renderer.getContext().isContextLost() || ![Y, ...g.pets].some(A => A.w.visible && isBlack(renderer, scene, A.w))) return; console.warn('누군가 검게 그려져서 다시 되살려요', n); revive(true, n + 1); }, 500 + n * 900);
    };
    // 어항을 보는 동안은 방이 쓰던 큰 그림판(화면·저장해 둔 화면·그림자)을 비워 둔다
    const park = () => { if (g.parked || g.terra) return; g.parked = true; still.reset(); renderer.setPixelRatio(1); renderer.setSize(8, 8, false); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } };
    const unpark = () => { if (!g.parked) return; g.parked = false; resize(); reshadow(); revive(true); };
    const hemi = new THREE.HemisphereLight('#ffffff', '#d8c3a8', 0.9); scene.add(hemi);
    const sun = new THREE.DirectionalLight('#ffe9c8', 4.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3; scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight('#fff7ea', 1.15); fill.position.set(4, 5, 6); scene.add(fill);
    const lamps = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffc987', 0, 6.5, 1.7); l.visible = false; scene.add(l); return l; });
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

    const g = { home: null, H: null, items: [], sel: null, night: false, dirty: true, yaw: 40 * DEG, pitch: 42 * DEG, ox: 0, oz: 0, zoom: 1, dist: 10, px: 0, pz: 0, near: false, zz: 1, lastTouch: performance.now(), token: 0, fx: [], uid: 1, guests: [], pets: [], bye: [] };
    const crew = () => [Y, ...g.guests], everyone = () => [Y, ...g.guests, ...g.pets, ...g.bye];
    const touchScene = () => { g.dirty = true; };
    const reshadow = () => { renderer.shadowMap.needsUpdate = true; g.dirty = true; };

    // 고른 가구 둘레 표시
    const ring = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.roundRect(8, 8, 112, 112, 20); x.stroke(); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fill();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.renderOrder = 3; m.visible = false; scene.add(m); return m;
    })();

    // ── 유나 ──
    const Y = { w: new THREE.Group(), y: makeYuna(), x: 0, z: 0.6, rot: 0.6, mode: 'idle', path: [], phase: 0, next: 4, task: null, act: null, until: 0 };
    Y.w.add(Y.y.root); Y.y.root.rotation.order = 'YXZ'; Y.y.root.traverse(o => { o.castShadow = false; }); Y.blob = makeBlob(0.3, 0.26, 0.42); Y.w.visible = Y.blob.visible = false; scene.add(Y.w, Y.blob); dressYuna(Y.y).then(() => { if (!alive) return; Y.clothes = makeClothes(Y.y); return Y.clothes.set(S.current.closet.wear); }).then(() => { g.dirty = true; }).catch(() => {});
    const box = (P) => ({ x: P.x, z: P.z, hw: P.w / 2, hd: P.d / 2, r: P.r });
    const blockers = () => [...(g.H ? g.H.solids : []), ...g.items.filter(P => (P.it.kind === 'floor' && !(P.it.act === 'robot' && P.lit)) || (P.it.kind === 'top' && !P.on)).map(box)];
    let grid = null;   // 가구가 그대로면 빈칸 지도를 다시 쓴다
    const floorMap = () => {
      const h = g.home, bl = blockers(), key = h.id + bl.map(b => `${b.x.toFixed(2)},${b.z.toFixed(2)},${(b.r || 0).toFixed(2)}`).join();
      if (grid && grid.key === key) return grid;
      const nx = Math.floor(h.w / CELL), nz = Math.floor(h.d / CELL), free = new Uint8Array(nx * nz), cx = (i) => -h.w / 2 + (i + 0.5) * h.w / nx, cz = (j) => -h.d / 2 + (j + 0.5) * h.d / nz;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = cx(i), z = cz(j); free[j * nx + i] = Math.abs(x) < h.w / 2 - BODY && Math.abs(z) < h.d / 2 - BODY && !bl.some(b => inside(b, x, z, -BODY)) ? 1 : 0; }
      grid = { key, bl, nx, nz, free, cx, cz }; return grid;
    };
    const flood = (A = Y) => {   // A 자리에서 갈 수 있는 칸을 모두 찾는다
      const { bl, nx, nz, free, cx, cz } = floorMap();
      let s = -1, best = 1e9; for (let k = 0; k < free.length; k++) if (free[k]) { const q = Math.hypot(cx(k % nx) - A.x, cz(k / nx | 0) - A.z); if (q < best) { best = q; s = k; } }
      if (s < 0) return null;
      const prev = new Int32Array(free.length).fill(-2), q = [s]; prev[s] = -1;
      for (let a = 0; a < q.length; a++) { const k = q[a], i = k % nx, j = k / nx | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i + dx, v = j + dz; if (u < 0 || v < 0 || u >= nx || v >= nz) continue; const n = v * nx + u; if (!free[n] || prev[n] !== -2 || (dx && dz && (!free[j * nx + u] || !free[v * nx + i]))) continue; prev[n] = k; q.push(n); } }
      return { q, prev, pt: (k) => ({ x: cx(k % nx), z: cz(k / nx | 0) }), clear: (a, b) => { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 0.08); for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (bl.some(o => inside(o, x, z, -BODY * 0.95))) return false; } return true; } };
    };
    const walkTo = (tx, tz, then, A = Y) => {
      const f = flood(A); if (!f) return false;
      let k = f.q[0], best = 1e9; f.q.forEach(n => { const p = f.pt(n), q = Math.hypot(p.x - tx, p.z - tz); if (q < best) { best = q; k = n; } });
      const path = []; for (let n = k; n >= 0; n = f.prev[n]) path.unshift(f.pt(n));
      const out = []; let a = { x: A.x, z: A.z }, i = 0;
      while (i < path.length) { let j = path.length - 1; while (j > i && !f.clear(a, path[j])) j--; out.push(path[j]); a = path[j]; i = j + 1; }
      A.path = out; A.mode = 'walk'; A.then = then || null; return true;
    };
    const blanketOf = (A) => { const real = !!g.home.real; if (A.blanket && A.blanket.userData.real !== real) { A.w.remove(A.blanket); A.blanket = null; } if (!A.blanket) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 14, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: A.info ? A.info.top : '#f2c879', roughness: 0.95 })); if (real) { const q = quilt(); m.geometry.dispose(); m.geometry = q.geometry; m.material = q.material; } m.userData.real = real; m.scale.set(1.05, 0.72, 1.2); m.visible = false; A.w.add(m); A.blanket = m; } return A.blanket; };
    // 가구를 치우거나 옮기면 거기 앉아 있던 사람은 일어난다
    const clearOff = (P) => crew().forEach(A => { if (A.act === P || (A.act && kids(P).includes(A.act))) getUp(A); });
    const freeSpot = (A) => { const f = flood(A); if (!f) return; const p = f.pt(f.q[0]), h = g.home; if (blockers().some(b => inside(b, A.x, A.z, -BODY)) || Math.abs(A.x) > h.w / 2 - BODY || Math.abs(A.z) > h.d / 2 - BODY) { A.x = p.x; A.z = p.z; } };
    const getUp = (A = Y) => {   // 앉거나 누웠다가 내려온다
      if (A.mode !== 'act') return; const P = A.act; A.act = null; A.whee = false; if (P && P.it.rock) P.body.rotation.x = 0; A.mode = 'idle'; A.next = 3 + Math.random() * 3; if (A.blanket) A.blanket.visible = false; if (A === Y) stopTune();
      if (P) { A.x = P.x + Math.sin(P.r) * (P.d / 2 + 0.25); A.z = P.z + Math.cos(P.r) * (P.d / 2 + 0.25); A.rot = P.r; }
      freeSpot(A);
      if (P && P.fix) {   // 물 내리고 손 씻기
        audio.playNoise(1.3, 0.22, 700); floatAt(P, '💦'); const K = g.H.sink;
        walkTo(K.x + Math.sin(K.r) * 0.5, K.z + Math.cos(K.r) * 0.5, () => { A.rot = K.r + Math.PI; audio.playNoise(0.9, 0.12, 2200); [0, 350, 700].forEach(ms => later(() => float('🫧', 1, A), ms)); if (A === Y) say(VOICE.roomHands()); later(() => happy(1.6, A), 1200); }, A);
      }
      g.dirty = true;
    };
    const float = (ch, n = 1, A = Y) => { for (let i = 0; i < n; i++) later(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emo(ch), transparent: true, depthTest: false, toneMapped: false })); const p = A.w.position; s.position.set(p.x + (Math.random() - 0.5) * (A.pet ? 0.25 : 0.5), p.y + (A.pet ? 0.4 : 1.15), p.z); s.scale.setScalar(0.24); s.renderOrder = 9; s.userData.t = 0; scene.add(s); g.fx.push(s); }, i * 260); };
    const floatAt = (P, ch) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emo(ch), transparent: true, depthTest: false, toneMapped: false })), p = P.grp.position, f = P.it.kind === 'wall' ? 0.3 : 0; s.position.set(p.x + Math.sin(P.grp.rotation.y) * f + (Math.random() - 0.5) * 0.2, p.y + (P.it.kind === 'wall' ? -0.35 : P.h + 0.1), p.z + Math.cos(P.grp.rotation.y) * f); s.scale.setScalar(0.2); s.renderOrder = 9; s.userData.t = 0; scene.add(s); g.fx.push(s); };
    let tune = [];
    const stopTune = () => { tune.forEach(id => { clearTimeout(id); timers.delete(id); }); tune = []; };
    const play = (notes, beat) => { stopTune(); let t = 0; notes.forEach((n, i) => { tune.push(later(() => { audio.playXylophone(N[n[0]], 0.5); if (i % 3 === 0) float('🎵'); }, t)); t += beat * +n[1]; }); return t; };
    const happy = (sec = 2, A = Y) => { A.happy = sec; float('💖', 2, A); };

    // 가구를 콕: 켜고 끄는 것은 바로, 앉고 눕는 것은 유나가 걸어가서
    const PEEK = ['aquarium', 'terrarium'];
    const useItem = (P) => {
      if (PEEK.includes(P.id)) { peek(P); return; }   // 짧게 누르면 바로 들여다보고, 꾹 누르면 옵션(옮기기·보관함)이 뜬다(onDown)
      const a = P.it.act; if (!a || !Y.w.visible) return;
      if (a === 'lamp') { P.lit = !P.lit; audio.playFreq(P.lit ? 880 : 520, 'triangle', 0.08, 0.3); applyLight(); store(); return; }
      if (a === 'tv') { P.lit = !P.lit; showTv(P); audio.playFreq(P.lit ? 760 : 420, 'sine', 0.1, 0.3); store(); if (P.lit) happy(); return; }
      if (a === 'power' || a === 'robot') { P.lit = !P.lit; P.emoT = 0.2; audio.playFreq(P.lit ? 784 : 440, 'sine', 0.1, 0.3); if (P.lit) later(() => audio.playFreq(1046, 'sine', 0.12, 0.3), 110); if (a === 'robot') { select(null); if (!P.lit) reshadow(); } applyLight(); store(); return; }
      if (a === 'wash') { if (P.run > 0) return; P.run = 6; P.emoT = 0; audio.playBubblePop && audio.playBubblePop(); return; }
      if (a === 'micro') { if (P.run > 0) return; P.run = 3; P.lit = true; applyLight(); audio.playFreq(1200, 'square', 0.06, 0.12); later(() => [0, 260, 520].forEach(ms => later(() => audio.playXylophone(1568, 0.5), ms)), 3000); }
      if (a === 'bell') { [0, 260, 520].forEach(ms => later(() => audio.playXylophone(1318, 0.5), ms)); happy(); return; }
      if (a === 'duck') { audio.playFreq(980, 'square', 0.07, 0.16); later(() => audio.playFreq(760, 'square', 0.1, 0.16), 90); happy(); return; }
      crew().forEach(A => { if (A !== Y && A.act === P) getUp(A); });   // 유나가 쓰겠다고 하면 친구가 비켜 준다
      goUse(P, Y); together(P); g.dirty = true;
    };
    const lift = () => { const a = camera.aspect; camera.setViewOffset(a, 1, 0, 0.19, a, 1); };   // 아래쪽 칸에 가리지 않게 화면을 위로 민다
    // 옷장 앞에서 옷 갈아입기: 화면이 유나 가까이로 가고, 아래쪽에 옷 고르는 칸이 열린다
    const openCloset = (P) => { if (g.closet) return; Y.rush = false; g.closet = { near: g.near, pitch: g.pitch, yaw: g.yaw }; g.near = true; g.pitch = 20 * DEG; g.yaw = P.r + 0.4; Y.rot = g.yaw; Y.next = 1e9; lift(); g.dirty = true; clo.current(); };
    // 어항·파충류 사육장 들여다보기: 화면이 어항으로 다가간 뒤 어항 속이 열린다. 닫으면 보던 자리로 돌아온다
    const peek = (P) => {
      if (g.peek) return; select(null); g.peek = { near: g.near, ox: g.ox, oz: g.oz, zoom: g.zoom, pitch: g.pitch, yaw: g.yaw };
      g.near = false; g.ox = P.x; g.oz = P.z; g.zoom = Math.min(g.zoom, 4.2 / g.dist); g.pitch = 32 * DEG; g.yaw = P.r + 0.35; g.dirty = true; if (audio.playBubblePop) audio.playBubblePop();
      later(() => { if (!g.peek || panelRef.current) { unpeek(); return; } if (P.id === 'aquarium') { tankRef.current(); later(() => { if (panelRef.current === 'tank') park(); }, 700); } else { terraRef.current(); openTerra(); } }, 950);
    };
    const openTerra = async () => {
      const k = g.terraKey = {}; try {
        const { makeTerra, TERRA_SOUND, reptileSound } = await import('./terraView.js'); if (!alive || g.terraKey !== k) return; audio.startAmbience(...TERRA_SOUND(g.night)); const T = await makeTerra({ renderer, makeEnv, audio, emo, night: g.night, ids: REPTILES.filter(p => rec(p.id)).map(p => p.id) });
        if (!alive || g.terraKey !== k) { T.dispose(); return; } T.resize(wrap.clientWidth, wrap.clientHeight); g.terra = T; T.sound = (id) => reptileSound(audio, id); still.reset(); setUi(u => ({ ...u, terra: true }));
      } catch (e) { console.warn('사육장을 못 열었어요', e); if (alive && g.terraKey === k) { audio.stopAmbience(); tell('사육장을 열지 못했어요. 인터넷 연결을 확인해 주세요'); terraRef.fail(); } }
    };
    const closeTerra = () => { g.terraKey = null; audio.stopAmbience(); if (g.terra) { g.terra.dispose(); g.terra = null; (g.newPets || []).forEach(id => petIn(id, true)); g.newPets = null; revive(true); /* 사육장에서 산 친구는 나올 때 방에 들인다 (한꺼번에 두 벌을 만들면 아이패드 그래픽 메모리가 모자람) */ } setUi(u => ({ ...u, terra: false })); };
    const terraCare = (what, id) => {   // 사육장 안에서 돌보기 (밥 · 물 · 쓰다듬기)
      const T = g.terra, r = rec(id); if (!T || !r) return false; const done = (k, list) => { list.forEach(q => { rec(q)[k] = Date.now(); }); saveRoom(S.current); setUi(u => ({ ...u, tick: (u.tick || 0) + 1 })); };
      if (what === 'feed') { if (!T.feed(id, () => { done('fed', [id]); audio.playYum(); })) return false; say(VOICE.roomPetFeed()); return true; }
      if (what === 'mist') { const all = REPTILES.filter(p => rec(p.id)).map(p => p.id); if (!T.mist(() => { done('bath', all); [784, 988, 1174].forEach((q, i) => later(() => audio.playXylophone(q, 0.5), i * 120)); say(VOICE.roomPetClean()); })) return false; say(VOICE.roomPetMist()); [0, 1050, 2100].forEach(ms => later(() => audio.playClip('/room/sound/mist.mp3', 0.45), ms)); return true; }
      if (!T.pat(id)) return false; T.sound(id); say(VOICE.roomPetPat()); return true;
    };
    const unpeek = () => { const c = g.peek; if (!c) return; g.peek = null; Object.assign(g, c); g.dirty = true; };
    const closeCloset = () => { const c = g.closet; if (!c) return; g.closet = null; g.near = c.near; g.pitch = c.pitch; g.yaw = c.yaw; Y.next = 3; camera.clearViewOffset(); g.dirty = true; };
    const goUse = (P, A) => {
      const a = P.it.act, me = A === Y; if (A.mode === 'act') getUp(A); A.goal = P;
      const local = (x, z) => ({ x: P.x + Math.cos(P.r) * x + Math.sin(P.r) * z, z: P.z - Math.sin(P.r) * x + Math.cos(P.r) * z });
      const T = P.on ? g.items.find(o => o.uid === P.on) || P : P, f = a === 'slide' ? local(0, -P.d / 2 - 0.25) : P.on ? { x: P.x + Math.sin(T.r) * (T.d / 2 + 0.28), z: P.z + Math.cos(T.r) * (T.d / 2 + 0.28) } : local(0, P.d / 2 + 0.28);
      walkTo(f.x, f.z, () => {
        A.goal = null; if (!P.fix && !g.items.includes(P)) return;
        if (crew().some(o => o !== A && o.act === P)) { happy(1.6, A); return; }   // 누가 먼저 쓰고 있으면 옆에서 구경
        if (a === 'dress') { if (me) openCloset(P); return; }
        if (a === 'happy') { A.rot = Math.atan2(P.x - A.x, P.z - A.z); happy(2.4, A); if (me) say(VOICE.roomNice()); return; }
        if (a === 'fridge') { A.rot = Math.atan2(P.x - A.x, P.z - A.z); P.openT = 2.6; if (me) audio.playPopSound(); later(() => { if (me) audio.playYum(); A.happy = 1.6; float(['🍓', '🥛', '🍰', '🍎'][Math.random() * 4 | 0], 2, A); }, 900); return; }
        if (a === 'cook') { A.rot = Math.atan2(P.x - A.x, P.z - A.z); [0, 400, 800].forEach(ms => later(() => { if (me) audio.playFreq(500 + ms * 0.3, 'triangle', 0.08, 0.25); floatAt(P, '🍳'); }, ms)); later(() => { if (me) audio.playYum(); happy(1.8, A); serve(A); }, 1500); return; }
        if (a === 'doll') { A.rot = Math.atan2(P.x - A.x, P.z - A.z); [0, 650, 1300].forEach((ms, i) => later(() => { floatAt(P, i === 2 ? '💖' : '🍼'); if (me && i < 2) audio.playFreq(880 + i * 120, 'sine', 0.08, 0.2); }, ms)); happy(2.4, A); if (me) say(VOICE.roomDoll()); return; }   // 인형 맘마 먹이기
        if (a === 'cage') {   // 사육장 들여다보기
          A.rot = Math.atan2(P.x - A.x, P.z - A.z); happy(1.8, A); const B = g.pets.find(q => cageOf(q) === P);
          if (B && !B.inDen && !(B.nap > 0)) { B.happy = 1.8; float('💖', 1, B); if (me) { petSound(B); say(VOICE.roomCageLook(B.pet)); } } else if (me) say(B ? VOICE.roomCageSleep() : VOICE.roomCageEmpty()); return;
        }
        if (a === 'micro') { A.rot = Math.atan2(P.x - A.x, P.z - A.z); later(() => { audio.playYum(); happy(1.8); }, Math.max(0, P.run || 0) * 1000 + 500); return; }
        if (a === 'slide') { A.mode = 'act'; A.act = P; A.kind = a; A.until = 99; A.st = 0; A.fx0 = A.x; A.fz0 = A.z; A.rot = P.r; return; }
        if (a === 'yum') { A.rot = Math.atan2(P.x - A.x, P.z - A.z); happy(2, A); if (me) audio.playYum(); return; }
        if (a === 'music') { A.rot = Math.atan2(P.x - A.x, P.z - A.z) + Math.PI; A.dance = play(DANCE, 230) / 1000; return; }
        A.mode = 'act'; A.act = P; A.kind = a; A.until = 9;
        if (a === 'wc') { const p = local(0, 0.08); A.x = p.x; A.z = p.z; A.h = 0.4; A.rot = P.r; A.kind = 'sit'; A.until = 5; if (me) say(VOICE.roomPotty()); [900, 1900].forEach(ms => later(() => { if (A.act === P) float('💧', 1, A); }, ms)); }
        if (a === 'sit') { const p = local(0, P.it.seat[1]); A.x = p.x; A.z = p.z; A.h = P.it.seat[0]; A.rot = P.r; if (me) say(VOICE.roomSit()); }
        if (a === 'piano') { const p = local(0, P.d / 2 - 0.15); A.x = p.x; A.z = p.z; A.h = 0.35; A.rot = P.r + Math.PI; A.until = play(STAR, 380) / 1000 + 0.6; }
        if (a === 'sleep') { const p = local(0, -P.d / 2 + 1.24); A.x = p.x; A.z = p.z; A.h = P.it.surf; A.rot = P.r; blanketOf(A).visible = true; if (me) say(VOICE.roomSleep()); }
      }, A);
    };

    // 요리를 다 하면 친구에게 (친구가 만들면 유나에게) 가져다준다
    const DISH = ['🍳', '🍝', '🧁', '🍙', '🥞', '🍲', '🍕'];
    const serve = (A) => {
      const pool = A === Y ? g.guests.filter(B => B.mode !== 'act' && !(B.dance > 0)) : Y.mode !== 'act' && Y.w.visible && !g.closet && !(Y.dance > 0) && Math.random() < 0.6 ? [Y] : [];
      if (!pool.length) return; const d = (B) => Math.hypot(B.x - A.x, B.z - A.z), B = pool.reduce((a, b) => (d(b) < d(a) ? b : a)), dish = DISH[Math.random() * DISH.length | 0];
      B.path = []; B.then = null; B.goal = null; B.mode = 'idle'; B.next = 9;   // 받는 쪽은 기다린다
      later(() => { float(dish, 1, A); const [x, z] = near(A, B, 0.45); walkTo(x, z, () => { faceTo(A, B); faceTo(B, A); float(dish, 2, B); audio.playYum(); happy(2, B); A.happy = 1.4; say(A === Y ? VOICE.roomServe() : VOICE.roomServed()); B.next = 2.5; }, A); }, 500);
    };
    // 유나가 놀기 시작하면 친구 한 명이 같이 한다: 미끄럼틀은 뒤에서 줄 서서 차례로, 인형은 옆에서 같이
    const together = (P) => {
      const a = P.it.act; if (!['slide', 'doll'].includes(a) || P.queue) return;
      const free = g.guests.filter(B => B.mode === 'idle' && !B.goal && !(B.dance > 0)); if (!free.length || Math.random() < 0.25) return;
      const d = (B) => Math.hypot(B.x - P.x, B.z - P.z), B = free.reduce((x, y) => (d(y) < d(x) ? y : x)); B.next = 15;
      later(() => say(VOICE.roomTogether()), 1200);
      if (a === 'slide') { P.queue = B; const q = { x: P.x - Math.sin(P.r) * (P.d / 2 + 0.55), z: P.z - Math.cos(P.r) * (P.d / 2 + 0.55) }, [x, z] = near(B, q, 0.25); walkTo(x, z, () => { faceTo(B, P); B.happy = 1.2; }, B); later(() => { if (P.queue === B && Y.act !== P && Y.goal !== P) { P.queue = null; B.next = 1; } }, 15000); }
      else { const [x, z] = near(B, P, Math.max(P.w, P.d) / 2 + 0.38); walkTo(x, z, () => { B.rot = Math.atan2(P.x - B.x, P.z - B.z); later(() => { floatAt(P, '🍼'); happy(2, B); }, 700); B.next = 4; }, B); }
    };
    // 새 물건을 놓으면 친구들이 달려와서 "이거 뭐야?" 하고 구경한다 (반려동물도 킁킁)
    const wow = (P) => {
      if (!g.items.includes(P)) return;
      const fans = g.guests.filter(A => !(A.mode === 'act' && A.kind === 'sleep')).slice(0, 4), pets = g.pets.filter(A => !A.pet.cage && !A.busy && !(A.nap > 0) && !(g.ball && g.ball.A === A));
      if (!fans.length && !pets.length) return;
      const wall = P.it.kind === 'wall', ry = P.grp.rotation.y, spot = wall ? { x: P.grp.position.x + Math.sin(ry) * 0.75, z: P.grp.position.z + Math.cos(ry) * 0.75 } : { x: P.x, z: P.z }, r = wall ? 0.35 : Math.max(P.w, P.d) / 2 + 0.38, toy = P.it.cat === 'toy';
      fans.forEach((A, i) => later(() => {
        if (!g.guests.includes(A) || !g.items.includes(P)) return; if (A.mode === 'act') getUp(A); A.goal = P; A.rush = true; float('❗', 1, A);
        const [x, z] = near(A, spot, r); walkTo(x, z, () => {
          A.goal = null; A.rush = false; A.rot = Math.atan2((wall ? P.grp.position.x : P.x) - A.x, (wall ? P.grp.position.z : P.z) - A.z); float('❓', 1, A); if (i === 0) say(VOICE.roomWhat()); A.next = 9;
          later(() => { if (!g.guests.includes(A)) return; float('✨', 1, A); happy(2, A); if (i === 0) say(toy ? VOICE.roomWowToy() : VOICE.roomNice()); A.next = 2 + i;
            if (i === 0 && !wall && PLAY.includes(P.it.act) && !crew().some(o => o !== A && (o.act === P || o.goal === P))) later(() => { if (g.guests.includes(A) && A.mode === 'idle' && g.items.includes(P)) goUse(P, A); }, 1500); }, 1600);
        }, A);
      }, i * 350));
      pets.forEach((A, i) => later(() => { if (!g.pets.includes(A) || A.busy) return; stay(A); A.next = 7; A.run = true; const [x, z] = near(A, spot, r * 0.85); walkTo(x, z, () => { A.run = false; A.rot = Math.atan2(spot.x - A.x, spot.z - A.z); float('❓', 1, A); petSound(A); A.next = 3; }, A); }, 600 + i * 300));
    };

    // ── 놀러 온 친구 · 반려동물 ──
    const LANE = { gecko: [0.02, 0.085, 1.3], skink: [0.2, -0.03, -1.2], turtle: [0.26, 0.09, -1], chameleon: [-0.17, -0.06, 0], agama: [0.12, 0.03, 1.2], flygecko: [-0.1, 0.02, -1.3], pinkgecko: [-0.04, 0.045, 1.5], painted: [-0.22, 0.07, 1.2], corn: [0.08, -0.03, 1.4], ballpy: [0.16, 0.06, -1.4] };   // 사육장 안에서 처음 서는 자리 [x, z, 방향]
    const actor = (rig, o) => { const A = { w: new THREE.Group(), y: rig, x: 0, z: 0, rot: 0, mode: 'idle', path: [], phase: Math.random() * 6, next: 2, act: null, until: 0, ...o }; A.w.add(rig.root); rig.root.rotation.order = 'YXZ'; A.blob = makeBlob(o.pet ? PET_BLOB[o.pet.id] : 0.3, o.pet ? PET_BLOB[o.pet.id] * 1.2 : 0.26, 0.42); scene.add(A.w, A.blob); return A; };
    const PET_BLOB = { dog: 0.16, cat: 0.14, rabbit: 0.11, hamster: 0.075, chick: 0.07, gecko: 0.08, skink: 0.07, chameleon: 0.08, turtle: 0.08, agama: 0.07, flygecko: 0.06, pinkgecko: 0.06, painted: 0.06, corn: 0.05, ballpy: 0.05, hedgehog: 0.08 };
    // 사육장 안: 동물이 서는 바닥 높이 y, 돌아다니는 칸(가운데 cx·cz, 반쪽 너비 hw·hd), 쳇바퀴·숨는 집 자리 (가구 안쪽 좌표, 앞이 +z)
    const CAGE = { terrarium: { y: 0.524, cx: 0, cz: -0.012, hw: 0.19, hd: 0.065 }, hedgeHouse: { y: 0.1, cx: 0.02, cz: 0.07, hw: 0.14, hd: 0.12, wheel: [0.26, -0.12], den: [-0.21, 0.0] } };
    // 같은 사육장이 여럿이면 들어온 차례대로 하나씩. 없으면 null (숨어 있다)
    const cageOf = (A) => { const id = A.pet.cage; if (!id) return null; if (id === 'terrarium') return g.items.find(P => P.id === id) || null; return g.items.filter(P => P.id === id)[g.pets.filter(q => q.pet.cage === id).indexOf(A)] || null; };
    const gone = (A) => { scene.remove(A.w, A.blob); A.blob.geometry.dispose(); A.w.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); };
    const atDoor = (A) => { const h = g.home; A.x = -h.w / 2 + 0.25; A.z = clamp(h.door[1], -h.d / 2 + 0.3, h.d / 2 - 0.3); A.rot = Math.PI / 2; };
    const faceTo = (A, B) => { A.rot = Math.atan2(B.x - A.x, B.z - A.z); };
    const near = (A, B, r = 0.6) => { const a = Math.random() * TAU, h = g.home; return [clamp(B.x + Math.sin(a) * r, -h.w / 2 + 0.2, h.w / 2 - 0.2), clamp(B.z + Math.cos(a) * r, -h.d / 2 + 0.2, h.d / 2 - 0.2)]; };
    const guestIn = (id, i = 0, quiet = false) => {
      const f = FRIEND_BY_ID[id], tok = g.token; if (!f) return;
      const come = () => {
        if (tok !== g.token || !g.home || !visiting.includes(id) || g.guests.some(A => A.info.id === id)) return;
        const A = actor(makeGuest(f), { info: f }); A.y.ready.then(() => { g.dirty = true; }); g.guests.push(A); atDoor(A);
        if (quiet) { A.x = (Math.random() - 0.5) * g.home.w * 0.6; A.z = g.home.d * 0.2; freeSpot(A); A.next = 1 + Math.random() * 3; return; }
        [1046, 784].forEach((q, k) => later(() => audio.playXylophone(q, 0.5), k * 260)); later(() => say(VOICE.roomGuest(f)), 500); g.dirty = true;
        const [x, z] = near(A, Y, 0.7); walkTo(x, z, () => { faceTo(A, Y); if (Y.mode === 'idle') { faceTo(Y, A); Y.happy = 1.4; } happy(1.8, A); A.next = 1.5 + Math.random() * 2; }, A);
      };
      if (quiet) come(); else later(come, i * 2800 + 300);
    };
    const guestOut = (id) => {
      visiting = visiting.filter(x => x !== id); const A = g.guests.find(q => q.info.id === id); if (!A) return;
      if (A.mode === 'act') getUp(A); g.guests = g.guests.filter(q => q !== A); g.bye.push(A); A.goal = null; const h = g.home;
      A.happy = 0; walkTo(-h.w / 2 + 0.25, h.door[1], () => { gone(A); g.bye = g.bye.filter(q => q !== A); g.dirty = true; }, A);
    };
    const PLAY = ['sit', 'sleep', 'slide', 'happy', 'yum', 'cook', 'fridge', 'doll', 'cage'];
    const guestNext = (A) => {   // 다음에 무엇을 하고 놀까
      A.next = 3 + Math.random() * 4; const q = Math.random(), used = (P) => crew().some(o => o.act === P || o.goal === P), h = g.home;
      const c = g.items.filter(P => PLAY.includes(P.it.act) && P.it.kind !== 'wall' && P !== A.last && P !== g.mv && !used(P) && (P.it.act !== 'sleep' || g.night || Math.random() < 0.35));
      if (c.length && q < 0.68) { const P = c[Math.random() * c.length | 0]; A.last = P; goUse(P, A); }
      else if (q < 0.85 && Y.mode !== 'walk') { const pl = g.pets.filter(p => !p.pet.cage), B = Math.random() < 0.6 ? Y : pl[Math.random() * pl.length | 0] || Y, [x, z] = near(A, B); walkTo(x, z, () => { faceTo(A, B); happy(1.8, A); if (B.pet) { B.happy = 1.8; float('💖', 1, B); } }, A); }
      else walkTo((Math.random() - 0.5) * h.w * 0.85, (Math.random() - 0.3) * h.d * 0.7, null, A);
    };
    const rec = (id) => S.current.pets.find(p => p.id === id);
    const hungry = (A) => Date.now() - rec(A.pet.id).fed > HUNGRY_MS, dirty = (A) => Date.now() - rec(A.pet.id).bath > DIRTY_MS;
    const petIn = (id, fresh) => { const A = actor(makeRoomPet(id), { pet: PET_BY_ID[id] }); A.full = A.y.root.scale.x; growTo(A); g.pets.push(A); if (A.y.ready) A.y.ready.then(() => { if (alive && g.lostAt && Date.now() - g.lostAt < 20000) revive(true); }); if (A.pet.cage) { const Z = CAGE[A.pet.cage]; A.lx = Z.cx; A.lz = Z.cz; A.lr = Math.random() * TAU; const ln = LANE[id]; if (ln) { A.lx = ln[0]; A.lz = ln[1]; A.lr = ln[2]; } A.next = 1.5; A.w.visible = false; if (fresh) later(() => { happy(2.4, A); petSound(A); }, 500); return A; } if (fresh) { atDoor(A); const [x, z] = near(A, Y, 0.5); walkTo(x, z, () => { faceTo(A, Y); happy(2.4, A); }, A); } else { A.x = (Math.random() - 0.5) * g.home.w * 0.5; A.z = g.home.d * 0.22; freeSpot(A); } return A; };
    const petSound = (A) => { const id = A.pet.id; if (A.pet.snd) audio.playItemSound({ id: A.pet.snd }); else if (id === 'hedgehog') [0, 170].forEach(ms => later(() => audio.playNoise(0.1, 0.1, 2400), ms)); else if (A.pet.cage) [0, 160].forEach((ms, i) => later(() => audio.playFreq(620 - i * 90, 'sine', 0.09, 0.16), ms)); else [0, 130, 260].forEach((ms, i) => later(() => audio.playFreq(id === 'chick' ? 2300 + (i % 2) * 400 : 1500 + i * 180, 'sine', 0.07, 0.22), ms)); };
    const petNext = (A) => {
      A.next = 3 + Math.random() * 4; A.sit = false; const q = Math.random(), h = g.home, far = Math.hypot(A.x - Y.x, A.z - Y.z);
      if ((g.night && q < 0.6) || q < 0.08) { A.nap = 9 + Math.random() * 8; return; }
      if (q < 0.55 && far > 0.9) { const [x, z] = near(A, Y, 0.5); walkTo(x, z, () => { faceTo(A, Y); A.sit = true; }, A); }
      else if (q < 0.72) A.sit = true; else walkTo((Math.random() - 0.5) * h.w * 0.85, (Math.random() - 0.3) * h.d * 0.7, null, A);
    };
    // 사육장 안에서는 가구 안쪽 좌표(lx·lz, 바라보는 쪽 lr)로 곧장 걷는다 (길찾기 없음)
    const stepCage = (A, dt) => {
      const T = A.tgt, dx = T.x - A.lx, dz = T.z - A.lz, L = Math.hypot(dx, dz); let q = Math.atan2(dx, dz) - A.lr; q = Math.atan2(Math.sin(q), Math.cos(q)); if (L > 0.004) A.lr += q * Math.min(1, dt * 4);
      const st = A.pet.pace * dt * (Math.abs(q) > 1.2 ? 0.25 : 1); if (L <= st) { A.lx = T.x; A.lz = T.z; A.tgt = null; if (T.then) T.then(); } else { A.lx += dx / L * st; A.lz += dz / L * st; }
    };
    const cageNext = (A, Z) => {
      if (A.y.perch) { A.next = 9; return; }   // 카멜레온은 가지에 앉아 있다
      if (LANE[A.pet.id]) { A.next = 3 + Math.random() * 5; A.tgt = { x: Z.cx + (Math.random() * 2 - 1) * Z.hw + 0.05, z: LANE[A.pet.id][1] + (Math.random() - 0.5) * 0.03 }; return; }
      A.next = (A.pet.id === 'turtle' ? 4 : 2) + Math.random() * 4; A.sit = false; const q = Math.random(), sleepy = A.pet.night ? !g.night && q < 0.3 : g.night && q < 0.6;
      if (sleepy || q < 0.06) { const nap = () => { A.nap = 10 + Math.random() * 10; if (Z.den) A.inDen = true; }; if (Z.den) A.tgt = { x: Z.den[0], z: Z.den[1], then: nap }; else nap(); return; }   // 고슴도치는 이글루에 들어가서 잔다
      if (Z.wheel && q < 0.34) { A.tgt = { x: Z.wheel[0], z: Z.wheel[1], then: () => { A.lr = Math.PI / 2; A.wheel = 4 + Math.random() * 4; } }; return; }   // 쳇바퀴 달리기
      if (q < 0.8) A.tgt = { x: Z.cx + (Math.random() * 2 - 1) * Z.hw, z: Z.cz + (Math.random() * 2 - 1) * Z.hd };
    };
    // 자라기: 방을 켜 둔 동안 아주 천천히 (밥 먹고 깨끗하면 더 빨리). 반쯤 · 다 컸을 때 알려 준다
    const growTo = (A) => { const r = rec(A.pet.id), k = GROW_MIN + (1 - GROW_MIN) * (r ? r.grow : 1); A.y.root.scale.setScalar(A.full * k); A.blob.scale.setScalar(k); };
    const grow = (A, dt) => {
      const r = rec(A.pet.id); if (!r || r.grow >= 1) return; const was = r.grow;
      r.grow = Math.min(1, r.grow + dt * (hungry(A) || dirty(A) ? GROW_SAD : 1) / (PET_GROW_HOURS * 3600)); growTo(A);
      A.gs = (A.gs || 0) + dt; if (A.gs > 15) { A.gs = 0; saveRoom(S.current); if (g.who === A) pickWho(A); }
      if ((was < 0.5 && r.grow >= 0.5) || r.grow >= 1) { saveRoom(S.current); float('✨', 3, A); happy(2.4, A); petSound(A); say(r.grow >= 1 ? VOICE.roomPetAdult(A.pet) : VOICE.roomPetGrow(A.pet)); if (g.who === A) pickWho(A); }
    };
    const petPose = (A, dt, t) => {
      grow(A, dt);
      const y = A.y, L = y.legs, two = L.length === 2, sc = y.root.scale.y, C = A.pet.cage ? cageOf(A) : null, Z = C && CAGE[C.id]; let h = 0, low = 0, tilt = 0, nod = Math.sin(t * 2 + A.phase) * 0.04, trot = 0;
      if (A.pet.cage) { A.w.visible = !!C && !A.inDen; A.blob.visible = false; if (!C) return; }
      if (A.happy > 0) A.happy -= dt;
      if (C ? A.tgt : A.mode === 'walk') { trot = 1; if (C) stepCage(A, dt); else if (stepPath(A, dt, A.run ? 1.9 : 0.8)) A.nap = 0; }
      else if (A.wheel > 0) { A.wheel -= dt; trot = 1.3; C.wheel = 0.35; if (A.wheel <= 0) A.tgt = { x: Z.cx + 0.06, z: Z.cz }; }
      else if (A.hold > 0) { A.hold -= dt; if (A.eat) nod = 0.45 + Math.sin(t * 13) * 0.16; else { A.rot += Math.sin(t * 15) * dt * 1.4; h = Math.abs(Math.sin(t * 9)) * 0.015; } if (A.hold <= 0) { const f = A.done; A.done = null; A.eat = false; if (f) f(); } }
      else if (A.nap > 0) { A.nap -= dt; low = 1; nod = 0.12; A.z3 = (A.z3 || 0) - dt; if (A.z3 <= 0) { A.z3 = 2.2; float('💤', 1, A); } if (A.nap <= 0) A.inDen = false; }
      else { if (A.happy > 0) h = Math.abs(Math.sin(t * 9)) * (y.flat ? 0.012 : 0.07); else { if (A.sit && !two && !y.flat) tilt = -0.55; A.next -= dt; if (A.next <= 0 && !g.ball) { if (C) cageNext(A, Z); else petNext(A); } } }
      if (g.who === A && !C && A.mode !== 'walk' && !A.busy && !(A.nap > 0) && !g.ball) { const q = Math.atan2(Math.sin(g.yaw + 0.45 - A.rot), Math.cos(g.yaw + 0.45 - A.rot)); A.rot += q * Math.min(1, dt * 3); A.next = Math.max(A.next, 1.5); }   // 골라 두면 이쪽을 보고 얌전히 있는다
      if (y.tick) y.tick(dt, trot ? 1 : 0, { nap: A.nap > 0 });
      A.phase += dt * (C ? (A.wheel > 0 ? 22 : 4 + A.pet.pace * 40) : A.run ? 18 : 11); const s = Math.sin(A.phase) * 0.6 * Math.min(1, trot);
      const ez = Math.min(1, dt * 7); y.tl = (y.tl || 0) + (tilt - (y.tl || 0)) * ez; y.lo = (y.lo || 0) + (low - (y.lo || 0)) * ez; tilt = y.tl;
      if (!y.pose) L.forEach((p, i) => { p.rotation.x = two ? (i ? -s : s) * 1.2 : (i === 0 || i === 3 ? s : -s) - y.tl - (i > 1 ? y.tl * -2.4 : 0) - y.lo * 1.35; });
      const [fy, fz] = y.front; y.body.rotation.x = y.tl; y.body.position.y = fy - fy * Math.cos(y.tl) + fz * Math.sin(y.tl) - y.lie * y.lo; y.body.position.z = 0.6 * (fz * (1 - Math.cos(y.tl)) - fy * Math.sin(y.tl));   // 앞발은 바닥에 둔 채 엉덩이만 내려앉는다
      if (y.pose) y.pose(t, dt, { phase: A.phase, trot, run: A.run, happy: A.happy > 0, tl: y.tl, lo: y.lo, nod }); else { y.head.rotation.set(nod - tilt, 0, Math.sin(t * 1.3 + A.phase * 0.05) * 0.08); y.tail.rotation.y = Math.sin(t * (y.flat ? 2.2 : A.happy > 0 || A.run ? 18 : 6)) * (y.wag != null ? y.wag : 0.5); }
      if (trot) h = Math.abs(Math.sin(A.phase)) * (A.pet.id === 'rabbit' ? 0.05 : y.flat ? 0.002 : two ? 0.016 : 0.008) * sc;
      if (C) { const cs = Math.cos(C.r), sn = Math.sin(C.r); A.x = C.x + cs * A.lx + sn * A.lz; A.z = C.z - sn * A.lx + cs * A.lz; A.rot = C.r + A.lr; A.w.position.set(A.x, C.grp.position.y + Z.y + h, A.z); }
      else A.w.position.set(A.x, h, A.z);
      A.w.rotation.y = A.rot; A.blob.position.set(A.x, 0.006, A.z);
      if ((C ? !A.tgt && !(A.wheel > 0) && !A.inDen : A.mode !== 'walk') && !(A.hold > 0) && !(A.nap > 0)) { A.ask = (A.ask == null ? 2 : A.ask) - dt; if (A.ask <= 0) { A.ask = 4.5; if (hungry(A)) float(A.pet.icon, 1, A); else if (dirty(A)) float('🫧', 1, A); } }
    };
    // 한 걸음 (경로를 따라). 다 왔으면 false
    const stepPath = (A, dt, sp) => {
      const p = A.path[0]; if (!p) { A.mode = 'idle'; A.run = false; const f = A.then; A.then = null; if (f) f(); return false; }
      const dx = p.x - A.x, dz = p.z - A.z, L = Math.hypot(dx, dz), st = sp * dt; if (L <= st) { A.x = p.x; A.z = p.z; A.path.shift(); } else { A.x += dx / L * st; A.z += dz / L * st; let q = Math.atan2(dx, dz) - A.rot; q = Math.atan2(Math.sin(q), Math.cos(q)); A.rot += q * Math.min(1, dt * 9); } return true;
    };
    const toy = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 14), new THREE.MeshStandardMaterial({ color: '#ff6b5e', roughness: 0.5 })); toy.visible = false; scene.add(toy);
    const bowl = new THREE.Group(); { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.055, 24), new THREE.MeshStandardMaterial({ color: '#74b2e8', roughness: 0.4 })), k = new THREE.Mesh(new THREE.SphereGeometry(0.08, 18, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b9773f', roughness: 0.9 })); m.position.y = 0.028; k.position.y = 0.05; k.scale.y = 0.45; bowl.add(m, k); bowl.userData.food = k; bowl.visible = false; scene.add(bowl); }
    const stay = (A) => { A.nap = 0; A.sit = false; A.path = []; A.then = null; A.mode = 'idle'; A.next = 60; A.run = false; A.tgt = null; A.wheel = 0; A.inDen = false; };
    const petCare = (A, what) => {   // 유나가 다가가서 돌봐 준다
      if (A.busy || g.ball || !g.pets.includes(A)) return; const C = A.pet.cage ? cageOf(A) : null; if (A.pet.cage && !C) return;
      if (Y.mode === 'act') getUp(); stay(A); A.busy = true; const free = () => { A.busy = false; A.next = 2; bowl.visible = false; bowl.scale.setScalar(1); };
      const cx = Math.cos(g.yaw), cz = -Math.sin(g.yaw), k = (Y.x - A.x) * cx + (Y.z - A.z) * cz > 0 ? 0.6 : -0.6, x = C ? C.x + Math.sin(C.r) * (C.d / 2 + 0.3) : A.x + cx * k, z = C ? C.z + Math.cos(C.r) * (C.d / 2 + 0.3) : A.z + cz * k;   // 화면에서 옆에 서야 동물이 안 가려진다 (사육장은 앞에 선다)
      if (!walkTo(x, z, () => {
        if (!g.pets.includes(A)) return; faceTo(Y, A);
        if (what === 'pat') {   // 사육장 동물: 앞으로 나오면 살살 쓰다듬기
          const Z = CAGE[C.id]; say(VOICE.roomPetPat()); A.tgt = { x: clamp(A.lx, Z.cx - Z.hw, Z.cx + Z.hw), z: Z.cz + Z.hd, then: () => { A.lr = 0; } };
          later(() => { if (!g.pets.includes(A)) return; A.tgt = null; A.lr = 0; Y.throwT = 0; happy(2.4, A); petSound(A); Y.happy = 1.6; free(); }, 2200); return;
        }
        if (what === 'feed') {
          if (C) { const Z = CAGE[C.id], lz = Math.min(A.lz + 0.11, Z.cz + Z.hd + 0.04), cs = Math.cos(C.r), sn = Math.sin(C.r); A.lr = 0; bowl.scale.setScalar(0.55); bowl.position.set(C.x + cs * A.lx + sn * lz, C.grp.position.y + Z.y, C.z - sn * A.lx + cs * lz); }
          else { A.rot = g.yaw + (Y.x > A.x ? 0.5 : -0.5); bowl.position.set(A.x + Math.sin(A.rot) * 0.3, 0, A.z + Math.cos(A.rot) * 0.3); } bowl.visible = true; bowl.userData.food.scale.y = 0.45; A.eat = true; A.hold = 3; say(VOICE.roomPetFeed()); [400, 1100, 1800, 2500].forEach((ms, i) => later(() => { audio.playFreq(420 + (i % 2) * 90, 'triangle', 0.06, 0.2); bowl.userData.food.scale.y = 0.45 - i * 0.12; }, ms));
          A.done = () => { rec(A.pet.id).fed = Date.now(); saveRoom(S.current); petSound(A); happy(2, A); Y.happy = 1.4; free(); };
        } else {
          const mist = A.pet.cage === 'terrarium'; A.hold = 3.6; say(mist ? VOICE.roomPetMist() : VOICE.roomPetWash()); for (let i = 0; i < 12; i++) later(() => { float(mist ? '💧' : '🫧', 1, A); if (i % 2) { if (mist) audio.playNoise(0.18, 0.08, 3200); else audio.playBubble(); } }, i * 260);
          A.done = () => { rec(A.pet.id).bath = Date.now(); saveRoom(S.current); [784, 988, 1174].forEach((q, i) => later(() => audio.playXylophone(q, 0.5), i * 120)); float('✨', 3, A); say(VOICE.roomPetClean()); happy(2, A); Y.happy = 1.4; free(); };
        }
      })) free();
    };
    const petBall = (A) => {   // 공을 던지면 물어 온다
      if (A.busy || g.ball || !g.pets.includes(A)) return; if (Y.mode === 'act') getUp(); Y.path = []; Y.then = null; Y.mode = 'idle'; Y.next = 14; stay(A);
      const f = flood(); if (!f) return; const c = f.q.map(f.pt).filter(p => { const q = Math.hypot(p.x - Y.x, p.z - Y.z); return q > 0.9 && q < 3; }), to = c[Math.random() * c.length | 0] || f.pt(f.q[f.q.length - 1]);
      faceTo(Y, to); Y.throwT = 0.5; say(VOICE.roomPetBall()); audio.playFreq(600, 'sine', 0.2, 0.25); toy.visible = true; g.ball = { A, from: { x: Y.x, z: Y.z }, to, t: 0, got: false };
      later(() => { if (!g.ball || g.ball.A !== A) return; A.run = true; walkTo(to.x, to.z, () => { if (!g.ball) return; g.ball.got = true; audio.playPopSound(); A.run = true; const [x, z] = near(A, Y, 0.4); walkTo(x, z, () => { faceTo(A, Y); g.ball = null; toy.visible = false; petSound(A); happy(2.2, A); happy(1.6); A.next = 3; Y.next = 4; }, A); }, A); }, 350);
    };
    const moveBall = (dt) => {
      const b = g.ball; if (!b) return; b.t += dt; if (b.t > 25) { g.ball = null; toy.visible = false; b.A.next = 2; return; }
      if (b.got) { const A = b.A, r = 0.27; toy.position.set(A.x + Math.sin(A.rot) * r, 0.27, A.z + Math.cos(A.rot) * r); }
      else { const k = Math.min(1, b.t / 0.8), q = Math.max(0, b.t - 0.8), hop = q < 0.8 ? Math.abs(Math.sin(q * 7.8)) * 0.16 * (1 - q / 0.8) : 0; toy.position.set(b.from.x + (b.to.x - b.from.x) * k, 0.075 + (1 - k) * 0.55 + Math.sin(k * Math.PI) * 0.45 + hop, b.from.z + (b.to.z - b.from.z) * k); }
    };
    const pickWho = (A) => { g.who = A; setUi(u => ({ ...u, who: A ? { id: (A.info || A.pet).id, name: (A.info || A.pet).name, pet: !!A.pet, grow: A.pet && rec(A.pet.id) ? rec(A.pet.id).grow : null } : null })); };
    const whoAt = () => {   // 손가락 끝에 있는 친구·동물 (가구보다 먼저)
      let best = null, bd = 1e9; [...g.guests, ...g.pets].filter(A => A.w.visible).forEach(A => { const c = tmp.set(A.x, A.w.position.y + (A.pet ? (A.pet.cage ? 0.07 : 0.2) : A.kind === 'sleep' && A.mode === 'act' ? 0.1 : 0.62), A.z), d = Math.sqrt(ray.ray.distanceSqToPoint(c)), far = c.distanceTo(camera.position), r = Math.max(A.pet ? (A.pet.cage ? 0.13 : 0.24) : 0.34, far * (A.pet && A.pet.cage ? 0.012 : 0.022)); if (d < r && far < bd) { bd = far; best = A; } }); return best;
    };
    const tapWho = (A) => {
      pickWho(A); audio.playPopSound(); g.dirty = true;
      if (A.pet) { if (!A.busy && !(g.ball && g.ball.A === A)) { A.nap = 0; petSound(A); happy(1.8, A); if (hungry(A)) later(() => say(VOICE.roomPetHungry(A.pet)), 900); } return; }
      say(A.info.animal ? VOICE.roomGuestHi() : VOICE.dcFriendHi(A.info.name)); happy(1.8, A); if (A.mode === 'idle') faceTo(A, Y);
    };
    const party = () => { crew().forEach(A => { if (A.mode === 'act') getUp(A); A.path = []; A.then = null; A.goal = null; A.mode = 'idle'; }); const sec = play([...DANCE, ...DANCE], 230) / 1000; crew().forEach(A => { A.dance = sec; A.next = sec + 2; }); g.pets.forEach(A => { if (!A.busy && !g.ball) { stay(A); A.happy = sec; A.next = sec + 1; } }); say(VOICE.roomParty()); };
    const snack = (A) => { audio.playYum(); say(VOICE.roomSnack()); float(['🍓', '🍪', '🍰', '🍎', '🧁'][Math.random() * 5 | 0], 3, A); A.happy = 2; };

    // ── 가구 자리 ──
    const surfOf = (P) => (P.it.surf === true ? P.h : P.it.surf || 0);
    const kids = (P) => g.items.filter(c => c.on === P.uid);
    const place = (P) => {
      const h = g.home;
      if (P.it.kind === 'wall') { const k = P.side === 'f' || P.side === 'r' ? 1 : -1; if (alongZ(P.side)) P.grp.position.set(k * (h.w / 2 - 0.002), P.y, P.z); else P.grp.position.set(P.x, P.y, k * (h.d / 2 - 0.002)); P.grp.rotation.y = FACE[P.side] || 0; if (g.H) P.grp.visible = g.H.sides[P.side || 'b'].see; }
      else { P.grp.position.set(P.x, P.y + (P.drop || 0), P.z); P.grp.rotation.y = P.r; }
      g.dirty = true;
    };
    const limit = (P, x, z) => { const h = g.home, b = { ...box(P), x, z }, ex = reach(b, [1, 0]), ez = reach(b, [0, 1]); return [ex * 2 > h.w ? 0 : clamp(x, -h.w / 2 + ex + 0.01, h.w / 2 - ex), ez * 2 > h.d ? 0 : clamp(z, -h.d / 2 + ez + 0.01, h.d / 2 - ez)]; };
    const fits = (P, x = P.x, z = P.z) => {
      const b = { ...box(P), x, z }, h = g.home;
      if (P.it.kind === 'wall') {
        const c = alongZ(P.side) ? z : x, r = [c - P.w / 2, c + P.w / 2, P.y - P.h / 2, P.y + P.h / 2], len = alongZ(P.side) ? h.d : h.w;
        if (r[0] < -len / 2 || r[1] > len / 2 || r[3] > h.h || r[2] < 0.1) return false;
        if (g.H.blocks[P.side].some(q => r[0] < q[1] && r[1] > q[0] && r[2] < q[3] && r[3] > q[2])) return false;
        return !g.items.some(o => { if (o === P || o.it.kind !== 'wall' || o.side !== P.side) return false; const k = alongZ(P.side) ? o.z : o.x; return Math.abs(k - c) < (o.w + P.w) / 2 && Math.abs(o.y - P.y) < (o.h + P.h) / 2; });
      }
      if (reach(b, [1, 0]) * 2 > h.w || Math.abs(x) + reach(b, [1, 0]) > h.w / 2 + 0.02 || Math.abs(z) + reach(b, [0, 1]) > h.d / 2 + 0.02) return false;
      if (P.on) return !g.items.some(o => o !== P && o.on === P.on && overlap(b, box(o)));
      if (g.H.solids.some(s => overlap(b, s))) return false;
      if (P.it.kind === 'rug') return true; if (g.H.keeps.some(s => overlap(b, s))) return false;   // 문 앞은 비워 둔다
      return !g.items.some(o => o !== P && o.on !== P.uid && !o.on && !(o.it.act === 'robot' && o.lit) && (o.it.kind === 'floor' || o.it.kind === 'top') && overlap(b, box(o)));
    };
    // 겹치면 가장 가까운 빈자리로 (없으면 false)
    const settle = (P) => {
      if (fits(P)) return true;
      if (P.it.kind === 'wall') {
        const h = g.home, L = (s) => (alongZ(s) ? h.d : h.w), at = alongZ(P.side) ? P.z : P.x, y0 = P.y, s0 = P.side; let best = null;
        ['b', 'l', 'f', 'r'].forEach(s => { P.side = s; for (let c = -L(s) / 2; c <= L(s) / 2; c += 0.1) for (let y = 0.9; y < h.h; y += 0.1) { P.x = P.z = c; P.y = y; if (fits(P)) { const q = (s === s0 ? Math.abs(c - at) : g.H.sides[s].see ? 4 : 9) + Math.abs(y - y0); if (!best || q < best.q) best = { q, s, c, y }; } } });
        if (!best) { P.side = s0; P.y = y0; return false; } P.side = best.s; P.y = best.y; P.x = P.z = best.c; return true;
      }
      const x0 = P.x, z0 = P.z;
      if (P.on) { const T = g.items.find(o => o.uid === P.on); for (let r = 0.05; r < 1.2; r += 0.06) for (let a = 0; a < 16; a++) { const x = x0 + Math.cos(a / 16 * TAU) * r, z = z0 + Math.sin(a / 16 * TAU) * r; if (T && inside(box(T), x, z, 0.05) && fits(P, x, z)) { P.x = x; P.z = z; return true; } } P.on = null; P.y = 0; }
      for (let r = 0; r < 18; r += 0.12) for (let a = 0; a < 20; a++) { const [x, z] = limit(P, x0 + Math.cos(a / 20 * TAU) * r, z0 + Math.sin(a / 20 * TAU) * r); if (fits(P, x, z)) { P.x = x; P.z = z; return true; } }
      return false;
    };
    const holdKids = (P) => { P.rel = kids(P).map(c => { const dx = c.x - P.x, dz = c.z - P.z, cs = Math.cos(P.r), s = Math.sin(P.r); return { c, x: dx * cs - dz * s, z: dx * s + dz * cs, r: c.r - P.r }; }); };
    const moveKids = (P) => (P.rel || []).forEach(({ c, x, z, r }) => { const cs = Math.cos(P.r), s = Math.sin(P.r); c.x = P.x + x * cs + z * s; c.z = P.z - x * s + z * cs; c.r = P.r + r; place(c); });

    // ── 저장 · 빛 ──
    const store = () => {
      const s = S.current; if (!g.home) return;
      s.layouts[g.home.id].items = g.items.map(P => ({ uid: P.uid, id: P.id, x: +P.x.toFixed(3), z: +P.z.toFixed(3), y: +P.y.toFixed(3), r: +P.r.toFixed(3), on: P.on || null, side: P.side || null, lit: P.lit ? 1 : 0 })); saveRoom(s);
    };
    const applyLight = () => {
      const n = g.night;
      scene.background.copy(n ? NIGHT : DAY); scene.environmentIntensity = n ? 0.26 : 0.55; hemi.intensity = n ? 0.62 : 0.9; hemi.color.set(n ? '#8fa3d8' : '#ffffff'); sun.color.set(n ? '#8ea6e6' : '#ffe9c8'); sun.intensity = n ? 0.8 : 4.2; fill.intensity = n ? 0.25 : 1.15;
      if (g.H) g.H.setNight(n);
      if (g.home && g.home.real) { scene.environmentIntensity = n ? 0.3 : 0.62; hemi.intensity = n ? 0.5 : 0.62; fill.intensity = n ? 0.2 : 0.8; if (!n) { sun.color.set('#ffedd2'); sun.intensity = 4.6; } }   // 실사 집: 밝고 어두운 차이를 더 뚜렷하게
      const src = []; if (g.H && g.H.firePos) src.push({ p: g.H.firePos, i: n ? 3.4 : 1.2, c: '#ff9a4a' });
      g.items.forEach(P => { if (P.glow) { P.glow.emissiveIntensity = P.lit ? (P.it.act !== 'lamp' ? 1.6 : n ? 1.1 : 0.7) : 0; if (P.lit && P.it.act === 'lamp') src.push({ p: P.grp.position.clone().add(new THREE.Vector3(0, P.lightY, 0)), i: (n ? 4.2 : 1.1) * (P.it.kind === 'floor' ? 1.3 : 0.8), c: '#ffc987' }); } });
      const on = src.length > 0; lamps.forEach((l, i) => { l.visible = on; const q = src[i]; l.intensity = q ? q.i : 0; if (q) { l.position.copy(q.p); l.color.set(q.c); } }); g.dirty = true;
    };
    const showTv = (P) => { const m = P.screen.material; m.emissiveMap = tvPicture(); m.emissiveIntensity = P.lit ? 0.95 : 0; m.needsUpdate = true; g.dirty = true; };

    // ── 가구 넣기 ──
    const addItem = async (id, rec) => {
      const tok = g.token, m = await spawnItem(id, !!(g.home && g.home.real)); if (!alive || tok !== g.token) return null;
      const it = ITEM_BY_ID[id], P = { uid: rec ? rec.uid : `i${Date.now().toString(36)}${g.uid++}`, id, it, w: m.w, h: m.h, d: m.d, glow: m.glow, screen: m.screen, door: m.door, spin: m.spin, body: m.obj, lightY: m.lightY, x: 0, z: 0, y: 0, r: 0, on: null, side: null, ...(rec ? { x: rec.x, z: rec.z, y: rec.y || 0, r: rec.r || 0, on: rec.on, side: rec.side, lit: !!rec.lit } : {}) };
      P.grp = new THREE.Group(); P.grp.add(m.obj); if (it.kind === 'floor' || it.kind === 'top') { P.blob = makeBlob(m.w, m.d, it.kind === 'top' ? 0.35 : 0.5); P.blob.visible = !P.on; P.grp.add(P.blob); }
      if (it.act === 'robot') m.obj.traverse(o => { o.castShadow = false; });   // 돌아다녀서 그림자는 바닥 그늘만
      if (['wash', 'micro'].includes(it.act)) P.lit = false; P.grp.userData.P = P; g.items.push(P); scene.add(P.grp); if (P.screen) showTv(P); place(P); return P;
    };
    const findSpot = (P) => {   // 새로 산 가구의 첫 자리: 소품은 탁자 위, 큰 가구는 뒤쪽 벽, 나머지는 가운데
      const h = g.home, k = P.it.kind;
      if (k === 'wall') { P.side = ['b', 'l', 'f', 'r'].find(s => g.H.sides[s].see) || 'b'; P.x = P.z = 0; P.y = 1.55; const ok = settle(P); if (ok && !g.H.sides[P.side].see) { g.yaw += Math.PI; g.dirty = true; } return ok; }   // 보이는 벽에 자리가 없으면 집을 돌려서 보여 준다
      if (k === 'top') {
        const wide = P.w > 0.7;
        for (const T of g.items.filter(o => o.it.surf && o.it.cat !== 'bed' && surfOf(o) < 1.1 && o.w > P.w * (wide ? 0.85 : 1.1))) for (const u of [0, -0.3, 0.3, -0.6, 0.6]) { P.on = T.uid; P.r = T.r; P.y = surfOf(T); P.x = T.x + Math.cos(T.r) * u * T.w / 2; P.z = T.z - Math.sin(T.r) * u * T.w / 2; if (fits(P)) return true; }
        P.on = null; P.y = 0; P.r = 0; P.x = 0; P.z = 0.3; return settle(P);
      }
      if (k === 'rug') { P.x = 0; P.z = 0.2; return settle(P); }
      if (!P.it.mid) for (const tall of P.h > 0.95 ? [1, 0] : [0]) {   // 키 큰 가구는 먼저 창을 가리지 않는 자리로
        const clear = (s, c) => !tall || !g.H.blocks[s].some(q => c - P.w / 2 < q[1] && c + P.w / 2 > q[0] && q[3] > 1.3);
        P.r = 0; for (let x = -h.w / 2 + P.w / 2 + 0.05; x < h.w / 2 - P.w / 2; x += 0.1) { P.x = x; P.z = -h.d / 2 + P.d / 2 + 0.03; if (clear('b', x) && fits(P)) return true; }
        P.r = Math.PI / 2; for (let z = -h.d / 2 + P.w / 2 + 0.05; z < h.d / 2 - P.w / 2; z += 0.1) { P.z = z; P.x = -h.w / 2 + P.d / 2 + 0.03; if (clear('l', z) && fits(P)) return true; }
        P.r = 0;
      }
      P.x = 0; P.z = 0.2; return settle(P);
    };
    const select = (P, mv = false) => { g.sel = P; g.mv = mv && P ? P : null; if (P) g.who = null; setUi(u => ({ ...u, ...(P ? { who: null } : {}), sel: P ? { mv, fresh: P.fresh || 0, uid: P.uid, id: P.id, name: P.it.name, turn: P.it.kind !== 'wall' && P.id !== 'rugRound', peek: PEEK.includes(P.id) } : null })); g.dirty = true; };
    const removeItem = (P) => {
      clearOff(P);
      kids(P).forEach(c => { c.on = null; c.y = 0; if (c.blob) c.blob.visible = true; });
      scene.remove(P.grp); if (P.glow) P.glow.dispose(); if (P.screen) P.screen.material.dispose(); if (P.blob) P.blob.geometry.dispose();
      const left = g.items.filter(c => c !== P); const fell = g.items.filter(c => c !== P && !c.on && c.it.kind === 'top'); g.items = left; fell.forEach(c => { settle(c); place(c); });
    };
    const popIn = (P) => { P.dropV = 0; P.drop = 0.5; };

    // ── 집 불러오기 ──
    const openHome = async (id) => {
      const tok = ++g.token; if (Y.mode === 'act') { Y.act = null; Y.mode = 'idle'; if (Y.blanket) Y.blanket.visible = false; } stopTune();
      [...g.guests, ...g.bye, ...g.pets].forEach(gone); g.guests = []; g.bye = []; g.pets = []; g.ball = null; toy.visible = bowl.visible = false; Y.happy = Y.dance = 0; Y.path = []; pickWho(null);
      select(null); setUi(u => ({ ...u, busy: true }));
      g.items.forEach(P => { scene.remove(P.grp); if (P.blob) P.blob.geometry.dispose(); }); g.items = [];
      const moved = !!g.H; if (g.H) { scene.remove(g.H.root); g.H.dispose(); g.H = null; }
      const home = HOME_BY_ID[id], lay = S.current.layouts[id]; g.home = home;
      if (moved) { trimItems(lay.items.map(r => r.id), !!home.real); still.reset(); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } renderer.renderLists.dispose(); await new Promise(r => setTimeout(r, 80)); if (!alive || tok !== g.token) return; }   // 예전 집을 다 비운 뒤에 새 집을 올린다 (두 집이 겹치면 아이패드 메모리가 넘친다)
      const H = await buildHome(home); if (!alive || tok !== g.token) { H.dispose(); return; }
      g.H = H; scene.add(H.root);
      await Promise.all([H.setSkin('wall', lay.wall), H.setSkin('floor', lay.floor), ...lay.items.map(r => addItem(r.id, r).catch(() => null))]);
      if (!alive || tok !== g.token) return;
      g.items.forEach(P => { if (P.on && !g.items.some(o => o.uid === P.on)) { P.on = null; P.y = 0; if (P.blob) P.blob.visible = true; settle(P); place(P); } });
      // 나중에 생긴 붙박이(변기)와 겹친 가구는 옆으로, 자리가 없으면 보관함으로
      const bump = g.items.filter(P => !P.on && (P.it.kind === 'floor' || P.it.kind === 'top') && [...H.solids, ...H.keeps].some(q => overlap(box(P), q)));
      bump.forEach(P => { holdKids(P); if (settle(P)) { place(P); moveKids(P); } else { removeItem(P); S.current.stash.push(P.id); } }); 
      const off = g.items.filter(P => P.it.kind === 'wall' && !fits(P)); off.forEach(P => { if (settle(P)) place(P); else { removeItem(P); S.current.stash.push(P.id); } }); if (bump.length || off.length) store();   // 창·문 자리와 겹친 벽 장식도
      const R = Math.max(home.w, home.d); const far = Math.max(1, R / 12); sun.position.set(-7.2 * far, 7.4 * far, -5.6 * far); sun.target.position.set(0, 0, 0); Object.assign(sun.shadow.camera, { left: -R * 0.85, right: R * 0.85, top: R * 0.8, bottom: -R * 0.8, near: 1, far: 26 * far }); sun.shadow.camera.updateProjectionMatrix();
      [Y.x, Y.z] = [[0.3, home.d * 0.28], [0, 0.4], [-1.5, 0], [0, -home.d * 0.2]].find(([x, z]) => !home.rooms.some(({ r: [a, b, c, e] }) => x > a - 0.4 && x < c + 0.4 && z > b - 0.4 && z < e + 0.4)) || [0, 0]; Y.mode = 'idle'; const f = flood(); if (f) { const p = f.pt(f.q[0]); Y.x = p.x; Y.z = p.z; } visiting = visiting.slice(0, home.guests); visiting.forEach(v => guestIn(v, 0, true)); { const ps = S.current.pets, rep = (p) => !!PET_BY_ID[p.id].cage; [...ps.filter(p => !rep(p)).slice(0, home.pets), ...ps.filter(rep)].forEach(p => petIn(p.id)); } Y.w.visible = Y.blob.visible = true;
      g.zoom = 1.15; g.near = true; g.ox = g.oz = 0; g.px = Y.x; g.pz = Y.z; g.yaw = 40 * DEG; g.pitch = 42 * DEG; H.setView(g.yaw); fitCam(); applyLight(); reshadow(); setUi(u => ({ ...u, busy: false, near: true }));   // 처음에는 유나 가까이에서 시작한다 (집 전체는 버튼으로)
    };

    // ── 카메라 ──
    const look = new THREE.Vector3(), tmp = new THREE.Vector3();
    // 반려동물을 고르면 그 아이 가까이 다가가 얼굴이 보이게 낮은 눈높이로 본다 (g.pl: 다가간 정도 0~1). 공놀이할 때는 물러난다
    const petEye = () => { const A = g.who; return A && A.pet && !A.pet.cage && !g.ball && !g.sel && !g.closet && !g.peek && g.pets.includes(A) ? A : null; };
    // 벽·가구에 안 가리는 쪽에서 본다: 지금 방향부터 조금씩 돌려 보며 동물 앞이 트인 곳을 찾는다
    const clearYaw = (A) => { const o = new THREE.Vector3(A.x, 0.28, A.z), d = new THREE.Vector3(), r = new THREE.Raycaster(); r.layers.enableAll(); r.camera = camera; r.far = 1.15; const list = [g.H.root, ...g.items.map(q => q.grp)]; let best = g.yaw, far = -1; for (const a of [0, 30, -30, 60, -60, 90, -90, 125, -125, 160]) { const w = g.yaw + a * DEG; let m = 9; for (const e of [-0.16, 0.16]) { d.set(Math.sin(w + e), 0.12, Math.cos(w + e)).normalize(); r.set(o, d); const q = r.intersectObjects(list, true)[0]; m = Math.min(m, q ? q.distance : 9); } if (m > far + 0.05) { far = m; best = w; } if (m === 9) break; } return best; };
    const aim = (dist) => { const h = g.home, k = g.pl || 0, pt = g.pitch + (Math.min(g.pitch, 27 * DEG) - g.pitch) * k, y0 = (h ? h.h * 0.2 : 1) * (g.near ? 0.7 : 1); look.set(g.px, y0 + (0.1 - y0) * k, g.pz); camera.position.set(look.x + Math.sin(g.yaw) * Math.cos(pt) * dist, look.y + Math.sin(pt) * dist, look.z + Math.cos(g.yaw) * Math.cos(pt) * dist); const nr = 0.1 + (dist * 0.66 - 0.1) * Math.min(1, k / 0.55) ** 2; if (Math.abs(camera.near - nr) > 1e-4) { camera.near = nr; camera.updateProjectionMatrix(); } camera.lookAt(look); camera.updateMatrixWorld(); };
    const fitCam = () => {   // 방 전체가 딱 들어오는 거리
      if (!g.home) return; const cl = !!g.closet; if (cl) camera.clearViewOffset(); const { w, d, h } = g.home, pts = [[-1, -1, 0], [1, -1, 0], [-1, 1, 0], [1, 1, 0], [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1]].map(([x, z, y]) => new THREE.Vector3(x * w / 2, y * h, z * d / 2));
      const { yaw, pitch, px, pz } = g; g.px = g.pz = 0; g.pl = 0; g.yaw = 40 * DEG; g.pitch = 42 * DEG; let lo = 3, hi = 60;
      for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; aim(m); const ok = pts.every(p => { tmp.copy(p).project(camera); return Math.abs(tmp.x) < 0.95 && Math.abs(tmp.y) < 0.9; }); if (ok) hi = m; else lo = m; }
      g.yaw = yaw; g.pitch = pitch; g.dist = hi * (g.home.see || 1); g.px = px; g.pz = pz; if (cl) lift(); g.dirty = true;
    };
    const nearZoom = () => clamp((g.closet ? 4.3 : 7.4) / g.dist * g.zoom, 0.1, 1);   // 유나 둘레 3m 쯤이 보이는 거리
    let dprI = qualityOf('room', DPRS.length - 1);
    const resize = () => { if (g.parked) return; const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPRS[dprI])); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fitCam(); if (g.terra) g.terra.resize(w, h); };
    const ro = new ResizeObserver(resize); ro.observe(wrap); resize();

    // ── 터치 ──
    const ray = new THREE.Raycaster(); ray.layers.enableAll(); const ptrs = new Map(), plane = new THREE.Plane(), hit = new THREE.Vector3(); let act = null;
    const aimRay = (e) => { const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); };
    const floorAt = (y = 0) => { plane.setComponents(0, 1, 0, -y); return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null; };
    const wallAt = (P) => {
      const h = g.home, c = [];
      Object.entries(g.H.sides).forEach(([side, q]) => { if (!q.see) return; const Z = alongZ(side); plane.setComponents(-q.out[0], 0, -q.out[1], Z ? h.w / 2 : h.d / 2); if (ray.ray.intersectPlane(plane, hit)) c.push({ side, c: Z ? hit.z : hit.x, y: hit.y, t: hit.distanceTo(camera.position) }); });
      if (!c.length) return null; const q = c.sort((a, b) => a.t - b.t)[0], L = alongZ(q.side) ? h.d : h.w; q.c = clamp(q.c, -L / 2 + P.w / 2 + 0.03, L / 2 - P.w / 2 - 0.03); q.y = clamp(q.y, P.h / 2 + 0.2, h.h - P.h / 2 - 0.05); return q;
    };
    const itemAt = () => { const hs = ray.intersectObjects(g.items.filter(P => P.grp.visible).map(P => P.grp), true); for (const q of hs) { let o = q.object; if (g.items.some(P => P.blob === o)) continue; while (o && !o.userData.P) o = o.parent; if (o) return { P: o.userData.P, y: q.point.y }; } return null; };
    const onDown = (e) => {
      if (g.terra) { e.preventDefault(); const r = cv.getBoundingClientRect(), id = g.terra.tap((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); if (id) { setTsel(id); terraCare('pat', id); } return; }
      if (panelRef.current === 'terra') return;
      if (!g.H) return; e.preventDefault(); g.lastTouch = performance.now(); try { cv.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) { if (act && act.moved && act.P) drop(act.P); const [a, b] = [...ptrs.values()]; act = { pinch: Math.hypot(a.x - b.x, a.y - b.y), zoom: g.zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, ox: g.ox, oz: g.oz }; return; }
      if (ptrs.size > 2) return;
      // 그냥 만지면 고르기만 하고, '옮기기'를 누른 가구만 끌린다 (손이 스쳐서 가구가 밀리지 않게)
      aimRay(e); let h = itemAt(); const tapP = h ? h.P : null, who = g.mv ? null : whoAt(); if (h && h.P !== g.mv) h = null; act = { tapP, who, x: e.clientX, y: e.clientY, P: h ? h.P : null, moved: false, yaw: g.yaw, pitch: g.pitch };
      { const C = who ? who.pet && who.pet.cage === 'terrarium' && cageOf(who) : tapP && PEEK.includes(tapP.id) && tapP !== g.mv ? tapP : null, a = act; if (C) a.hold = later(() => { if (act !== a || a.moved) return; a.held = true; pickWho(null); select(C); audio.playPopSound(); }, 420); }   // 꾹 누르기
      if (h && h.P.it.kind !== 'wall') { act.gy = h.P.it.kind === 'top' && h.P.on ? h.P.y : Math.min(h.y, 0.9); const p = floorAt(act.gy); if (p) { act.ox = h.P.x - p.x; act.oz = h.P.z - p.z; } }
    };
    const onMove = (e) => {
      if (!ptrs.has(e.pointerId) || !act) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); g.lastTouch = performance.now();
      if (act.pinch) { if (ptrs.size < 2) return; const [a, b] = [...ptrs.values()]; g.zoom = clamp(act.zoom * act.pinch / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), 0.14, 1.15);
        if (!g.near) {   // 두 손가락으로 끌면 화면이 옆으로 움직인다
          const k = g.dist * g.zz * 2 * Math.tan(camera.fov * DEG / 2) / wrap.clientHeight, mx = ((a.x + b.x) / 2 - act.mx) * k, my = ((a.y + b.y) / 2 - act.my) * k / Math.max(0.35, Math.sin(g.pitch)), cs = Math.cos(g.yaw), sn = Math.sin(g.yaw);
          g.ox = clamp(act.ox - mx * cs - my * sn, -g.home.w / 2, g.home.w / 2); g.oz = clamp(act.oz + mx * sn - my * cs, -g.home.d / 2, g.home.d / 2);
        }
        g.dirty = true; return; }
      const dx = e.clientX - act.x, dy = e.clientY - act.y; if (!act.moved && Math.hypot(dx, dy) < 9) return;
      const P = act.P;
      if (!P) { act.moved = true; g.yaw = act.yaw - dx * 0.0055; g.pitch = clamp(act.pitch + dy * 0.0035, 16 * DEG, 80 * DEG); g.dirty = true; return; }
      if (!act.moved) { act.moved = true; act.from = { x: P.x, z: P.z, y: P.y, on: P.on, side: P.side, r: P.r }; clearOff(P); holdKids(P); P.grp.traverse(o => { if (o.isMesh && o.castShadow) { o.userData.cs = true; o.castShadow = false; } }); reshadow(); audio.playPopSound(); }
      aimRay(e);
      if (P.it.kind === 'wall') { const q = wallAt(P); if (q) { P.side = q.side; P.y = q.y; P.x = P.z = q.c; place(P); } }
      else {
        let done = false;
        if (P.it.kind === 'top') {   // 탁자·침대 위에 올리기
          const c = g.items.filter(T => T !== P && T.it.surf && T.it.kind === 'floor' && T.on !== P.uid).map(T => ({ T, y: surfOf(T) })).sort((a, b) => b.y - a.y);
          for (const { T, y } of c) { const p = floorAt(y); if (p && inside(box(T), p.x, p.z, 0.02) && T.w > P.w * 0.75) { const m = Math.min(0.06, T.d / 4), ax = axes(T), ex = p.x - T.x, ez = p.z - T.z, u = clamp(ex * ax[0][0] + ez * ax[0][1], -Math.max(0, T.w / 2 - P.w / 2 - 0.01), Math.max(0, T.w / 2 - P.w / 2 - 0.01)), v = clamp(ex * ax[1][0] + ez * ax[1][1], -Math.max(0, T.d / 2 - m), Math.max(0, T.d / 2 - m)); P.on = T.uid; P.y = y; P.x = T.x + ax[0][0] * u + ax[1][0] * v; P.z = T.z + ax[0][1] * u + ax[1][1] * v; done = true; break; } }
          if (!done) { P.on = null; P.y = 0; const p = floorAt(0); if (p) [P.x, P.z] = limit(P, p.x, p.z); done = true; }
          P.blob.visible = !P.on;
        }
        if (!done) { const p = floorAt(act.gy); if (p) [P.x, P.z] = limit(P, p.x + act.ox, p.z + act.oz); }
        place(P); moveKids(P);
      }
      g.bad = !fits(P);
    };
    const drop = (P) => {
      P.grp.traverse(o => { if (o.userData.cs) { o.castShadow = true; o.userData.cs = false; } });
      if (!settle(P)) { Object.assign(P, act.from); audio.playFreq(220, 'triangle', 0.15, 0.3); } else audio.playSnap();
      if (P.blob) P.blob.visible = !P.on; place(P); moveKids(P); g.bad = false; if (P.glow || kids(P).some(c => c.glow)) applyLight(); reshadow(); store();
      [...crew(), ...g.pets].forEach(A => { if (A.mode === 'act' || A.busy || g.ball) return; if (blockers().some(b => inside(b, A.x, A.z, -0.02))) freeSpot(A); A.mode = 'idle'; A.path = []; A.then = null; A.goal = null; A.next = 1.5; });
    };
    const onUp = (e) => {
      if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); if (!act) return;
      if (act.pinch) { if (!ptrs.size) act = null; return; }
      const a = act; if (a.P && a.moved) drop(a.P); act = null; if (a.held || a.moved || g.closet || e.type === 'pointercancel') return;
      if (a.P) return;   // 옮기는 중인 가구를 콕 누른 것
      if (a.who) { select(null); const C = a.who.pet && a.who.pet.cage === 'terrarium' && cageOf(a.who); if (C) { audio.playFreq(660, 'sine', 0.07, 0.25); peek(C); } else tapWho(a.who); return; } pickWho(null);
      if (a.tapP) { audio.playFreq(660, 'sine', 0.07, 0.25); if (!PEEK.includes(a.tapP.id)) select(a.tapP); useItem(a.tapP); }
      else if (g.H && g.H.toilet && (aimRay(e), ray.intersectObject(g.H.toilet.g, true).length)) { select(null); audio.playFreq(660, 'sine', 0.07, 0.25); if (!(Y.act && Y.act.fix)) { const T = g.H.toilet; goUse({ ...T, fix: true, uid: 'wc', y: 0, on: null, grp: T.g, h: 0.75, body: T.g, it: { act: 'wc', kind: 'floor' } }, Y); } }
      else { select(null); aimRay(e); const p = floorAt(0), h = g.home; if (p && Math.abs(p.x) < h.w / 2 && Math.abs(p.z) < h.d / 2) { if (Y.mode === 'act') getUp(); walkTo(p.x, p.z); } }
    };
    const onWheel = (e) => { e.preventDefault(); g.zoom = clamp(g.zoom * (1 + e.deltaY * 0.0009), 0.14, 1.15); g.dirty = true; g.lastTouch = performance.now(); };
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp); cv.addEventListener('wheel', onWheel, { passive: false });

    // ── 매 프레임 ──
    const pose = (A, dt, t) => {
      const y = A.y, set = (l0, l1, a0, a1, z0 = -0.12, z1 = 0.12) => { y.legs[0].p.rotation.x = l0; y.legs[1].p.rotation.x = l1; y.arms[0].rotation.set(a0, 0, z0); y.arms[1].rotation.set(a1, 0, z1); };
      let h = 0; y.root.rotation.x = 0; y.root.position.set(0, 0, 0); y.head.rotation.set(0, 0, Math.sin(t * 1.5) * 0.03);
      if (A.happy > 0) A.happy -= dt; if (A.dance > 0) { A.dance -= dt; if (A.dance <= 0) happy(1.5, A); }
      if (A.mode === 'walk') {
        if (!stepPath(A, dt, A.rush && A.goal ? 2.4 : 0.95) && A.mode === 'idle') A.next = Math.max(A.next, 1.2 + Math.random() * 2.5);
        A.phase += dt * 9; const s = Math.sin(A.phase); set(s * 0.65, -s * 0.65, -s * 0.55, s * 0.55); h = Math.abs(s) * 0.025;
      } else if (A.mode === 'act') {
        A.until -= dt;
        if (A.kind === 'sleep') { y.root.rotation.x = -Math.PI / 2; h = A.h + 0.17; set(0, 0, 0, 0); y.body.scale.y = 1; A.blanket.position.set(0, -0.12, -0.28); A.blanket.scale.y = 0.72 + Math.sin(t * 1.6) * 0.03; A.z3 = (A.z3 || 0) - dt; if (A.z3 <= 0) { A.z3 = 1.7; float('💤', 1, A); } }
        else if (A.kind === 'slide') {
          A.st += dt; const P = A.act, q = A.st, D = P.d / 2, top = 0.74, mix = (a, b, k) => a + (b - a) * clamp(k, 0, 1); let z;
          if (q < 1.6) { z = mix(-D - 0.1, -D + 0.42, q / 1.6); h = mix(0, top, q / 1.6); const s = Math.sin(q * 11); set(-0.6 - s * 0.5, -0.6 + s * 0.5, -1.4 + s * 0.4, -1.4 - s * 0.4); }
          else if (q < 2.1) { z = -D + 0.5; h = top - 0.22; set(-1.4, -1.4, -0.4, -0.4); if (!A.whee) { A.whee = true; if (A === Y) audio.playFreq(700, 'sine', 0.5, 0.2); } }
          else { const k = clamp((q - 2.1) / 0.75, 0, 1), u = k * k; z = mix(-D + 0.55, D - 0.1, u); h = (top - 0.12) * (1 - Math.pow(u, 0.8)) - 0.12; set(-1.5, -1.5, 0, 0, -2.5, 2.5); if (k >= 1) { A.whee = false; getUp(A); happy(1.4, A); if (A === Y) { audio.playPopSound(); const B = P.queue; P.queue = null; if (B && g.guests.includes(B)) later(() => goUse(P, B), 300); } else if (Y.mode === 'idle' && Math.hypot(Y.x - A.x, Y.z - A.z) < 2.5) { faceTo(Y, A); happy(1.4, Y); } } }
          if (A.mode === 'act') { A.x = P.x + Math.sin(P.r) * z; A.z = P.z + Math.cos(P.r) * z; }
        }
        else if (A.act.it.rock) { const P = A.act, a = Math.sin(t * 3.4) * 0.16; P.body.rotation.x = a; y.root.rotation.x = a; const o = Math.sin(a) * A.h, z = P.it.seat[1] + o; A.x = P.x + Math.sin(P.r) * z; A.z = P.z + Math.cos(P.r) * z; h = A.h - 0.3; set(-0.9, -0.9, -1.2, -1.2, 0.1, -0.1); if (Math.random() < dt * 0.6) float('🎵', 1, A); }
        else { h = A.h - 0.3; const k = A.kind === 'piano' ? Math.sin(t * 9) * 0.12 : 0, sw = A.kind === 'piano' ? 0 : Math.sin(t * 2.6) * 0.14; set(-1.4 + sw, -1.4 - sw, A.kind === 'piano' ? -1.15 + k : -0.35, A.kind === 'piano' ? -1.15 - k : -0.35); }
        if (A.until <= 0) getUp(A);
      } else {
        if (A.throwT > 0) { A.throwT -= dt; set(0, 0, 0, -2.6 + (0.5 - A.throwT) * 4); }
        else if (A.dance > 0) { const s = Math.sin(t * 8); set(s * 0.3, -s * 0.3, 0, 0, -1.6 - s * 0.7, 1.6 - s * 0.7); h = Math.abs(s) * 0.06; A.rot += Math.sin(t * 4) * dt * 1.6; }
        else if (A.twirl > 0) { A.twirl -= dt; A.rot = A.rot0 + TAU * (1 - Math.max(0, A.twirl) / 1.3); set(0.12, -0.12, 0, 0, -1.0, 1.0); h = 0.012; if (A.twirl <= 0) { A.rot = A.rot0; happy(1.5, A); } }   // 새 옷 입고 한 바퀴
        else if (A.happy > 0) { set(0, 0, 0, 0, -2.5 - Math.sin(t * 12) * 0.25, 2.5 + Math.sin(t * 12) * 0.25); h = Math.abs(Math.sin(t * 7)) * 0.1; }
        else { set(0, 0, 0, 0); y.body.scale.y = 1 + Math.sin(t * 2) * 0.008; A.next -= dt; if (A.next <= 0 && !(act && act.moved)) { if (A !== Y) { guestNext(A); } else { A.next = 6; const q = g.home; walkTo((Math.random() - 0.5) * q.w * 0.85, (Math.random() - 0.3) * q.d * 0.7); } } }
      }
      A.w.position.set(A.x, h, A.z); A.w.rotation.y = A.rot; A.blob.position.set(A.x, 0.006, A.z); A.blob.visible = A.mode !== 'act'; if (y.sync) y.sync(A, t);
    };
    // 돌아가는 가전: 선풍기 날개 · 세탁기 · 냉장고 문 · 로봇 청소기
    const live = (P, dt) => {
      if (P.run > 0) { P.run -= dt; if (P.run <= 0) { if (P.it.act === 'micro') { P.lit = false; applyLight(); } else { [0, 200, 400].forEach((ms, i) => later(() => audio.playXylophone([784, 988, 1174][i], 0.5), ms)); floatAt(P, '✨'); } } }
      if (P.spin && (P.lit || P.run > 0)) P.spin.rotation.z -= dt * (P.it.act === 'wash' ? 7 : 11);
      if (P.spin && P.wheel > 0) { P.wheel -= dt; P.spin.rotation.z += dt * 8; }   // 고슴도치 쳇바퀴
      if (P.door) { P.openT = Math.max(0, (P.openT || 0) - dt); const a = P.openT > 0.4 ? -1.75 : 0; P.door.rotation.y += (a - P.door.rotation.y) * Math.min(1, dt * 7); }
      if ((P.lit && P.it.emo) || (P.run > 0 && P.it.act === 'wash')) { P.emoT = (P.emoT || 0) - dt; if (P.emoT <= 0) { P.emoT = P.it.act === 'wash' ? 0.8 : 3.2; floatAt(P, P.it.emo || '🫧'); } }
      if (P.it.act === 'robot' && P.lit && !(act && act.P === P)) {
        if (P.turnTo != null) { const q = P.turnTo - P.r, m = dt * 2.6; P.r += Math.abs(q) < m ? q : Math.sign(q) * m; if (Math.abs(q) < m) P.turnTo = null; }
        else { const x = P.x + Math.sin(P.r) * dt * 0.42, z = P.z + Math.cos(P.r) * dt * 0.42, near = everyone().some(A => Math.hypot(A.x - x, A.z - z) < 0.36 && A.mode !== 'act'); if (!near && fits(P, x, z)) { P.x = x; P.z = z; } else P.turnTo = P.r + (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 1.5); }
        place(P);
      }
    };
    let last = performance.now(), acc = 0, slow = 0, t = 0, step = 15, late = 0, follow = false, kept = false, moving = '';
    const still = makeStill(renderer, scene);
    // 움직이는 물건: 도는 선풍기·세탁기 · 여닫는 문 · 로봇 청소기 · 흔들리는 목마 · 떨어지는 새 가구
    const lively = (P) => (P.spin && (P.lit || P.run > 0 || P.wheel > 0)) || (P.door && (P.openT > 0 || Math.abs(P.door.rotation.y) > 0.004)) || (P.it.act === 'robot' && P.lit) || (P.it.rock && crew().some(A => A.act === P));
    const waterMesh = () => { const H = g.H; if (H.water && !H.waterMesh) H.root.traverse(o => { if (o.isMesh && o.material.map === H.water) H.waterMesh = o; }); return H.waterMesh; };
    const loop = (now) => {
      raf = requestAnimationFrame(loop); const gap = now - last;
      if (g.terra && gap >= 15) { last = now; const dt = Math.min(0.07, gap / 1000); g.pets.forEach(A => { if (A.pet.cage === 'terrarium') grow(A, dt); }); g.terra.draw(dt); late = gap > 40 ? late + dt : Math.max(0, late - dt); if (late > 1.5 && dprI < DPRS.length - 1) { late = 0; dprI++; keepQuality('room', dprI); resize(); } return; }
      if ((panelRef.current && panelRef.current !== 'closet') || !g.H || !g.home) { last = now; return; }   // 창이 열려 있으면 쉰다
      const dirty = g.dirty || !!act || g.items.some(P => P.drop), hot = dirty || g.fx.length > 0;
      if (!hot && gap < (kept ? step : 30)) return;
      last = now; const dt = Math.min(0.07, gap / 1000); t += dt; acc += dt;
      [...crew(), ...g.bye].forEach(A => pose(A, dt, t)); g.pets.forEach(A => petPose(A, dt, t)); moveBall(dt);
      g.items.forEach(P => { if (!P.drop) return; P.dropV += dt * 6; P.drop = Math.max(0, P.drop - P.dropV * dt); place(P); if (!P.drop) { audio.playSnap(); reshadow(); } });
      g.fx = g.fx.filter(s => { s.userData.t += dt; const q = s.userData.t / 1.5; s.position.y += dt * 0.35; s.material.opacity = q < 0.7 ? 1 : Math.max(0, (1 - q) / 0.3); if (q < 1) return true; scene.remove(s); s.material.dispose(); return false; });
      if (g.H.fire) { const k = 1 + Math.sin(t * 13) * 0.05 + Math.sin(t * 7.3) * 0.05; g.H.fire.scale.set(1 / k, k, 1); g.H.fire.position.y = 0.21 + 0.21 * k; }
      g.items.forEach(P => live(P, dt)); if (g.H.water) g.H.water.offset.set(Math.sin(t * 0.5) * 0.05, t * 0.02 % 1);
      const P = g.sel; ring.visible = !!P;
      if (P) {
        ring.material.color.set(g.bad ? '#ff5a4a' : '#ffc53d');
        if (P.it.kind === 'wall') { ring.scale.set(P.w + 0.14, P.h + 0.14, 1); ring.position.copy(P.grp.position); ring.rotation.set(0, P.grp.rotation.y, 0); }
        else { ring.scale.set(P.w + 0.16, P.d + 0.16, 1); ring.position.set(P.x, P.y + 0.012, P.z); ring.rotation.set(-Math.PI / 2, 0, P.r); }
      }
      {   // 가까이 보기: 유나가 화면 가운데에서 꽤 벗어났을 때만 따라간다 (카메라가 멈춰 있어야 저장한 화면을 쓴다)
        const pe = petEye(); herd.n = g.pets.length; herd.pick = pe ? pe.pet.id : null;
        const f = pe || (g.near ? Y : { x: g.ox, z: g.oz }), k = act && act.pinch ? 1 : 1 - Math.exp(-dt * 3.5), z = pe ? clamp((pe.busy ? 3.6 : pe.pet.id === 'hamster' || pe.pet.id === 'chick' ? 1.7 : 2.5) / g.dist * (g.near ? g.zoom : 1), 0.05, 1) : g.near ? nearZoom() : g.zoom, far = Math.hypot(f.x - g.px, f.z - g.pz);
        if (!g.near || pe || far > 0.8) follow = true; if (pe !== g.peWas) { g.peWas = pe; g.yawTo = pe ? clearYaw(pe) : null; } if (g.yawTo != null) { if (act || Math.abs(g.yawTo - g.yaw) < 0.004) g.yawTo = null; else g.yaw += (g.yawTo - g.yaw) * (1 - Math.exp(-dt * 3)); }
        { const q = pe ? (pe.busy ? 0.55 : 1) : 0, l = g.pl || 0; g.pl = Math.abs(q - l) < 0.003 ? q : l + (q - l) * (1 - Math.exp(-dt * 3.5)); } if (follow) { if (far < 0.02) { follow = false; if (!g.near) { g.px = f.x; g.pz = f.z; } } else { g.px += (f.x - g.px) * k; g.pz += (f.z - g.pz) * k; } }
        g.zz = Math.abs(z - g.zz) < 0.002 ? z : g.zz + (z - g.zz) * (act ? 1 : k * 1.6);
      }
      if (g.H.setView(g.yaw)) { g.dirty = true; g.items.forEach(P => { if (P.it.kind === 'wall') P.grp.visible = g.H.sides[P.side || 'b'].see; }); }
      g.H.doors.forEach(D => { const near = everyone().some(A => A.w.visible && Math.abs(A.x - D.x) < (D.v ? 0.7 : 0.55) && Math.abs(A.z - D.z) < (D.v ? 0.55 : 0.7)); D.a += ((near ? 1.75 : 0) - D.a) * Math.min(1, dt * 6); if (near && !D.on) audio.playFreq(300, 'triangle', 0.08, 0.1); D.on = near; if (D.slide) D.leaf.position.x = D.slide * 0.72 * D.a / 1.75; else D.leaf.rotation.y = D.a; });   // 방문: 가까이 가면 안쪽으로 열린다
      aim(g.dist * g.zz);
      const lv = g.items.filter(lively), sig = lv.map(P => P.uid).join(), swap = sig !== moving; moving = sig;
      kept = still.draw(camera, [...everyone().flatMap(A => [A.w, A.blob]), ...g.fx, toy, bowl, ring, g.H.fire, waterMesh(), ...lv.map(P => P.grp)], dirty || g.dirty || swap || renderer.shadowMap.needsUpdate); g.dirty = false;
      // 끌거나 돌려 보는 중에 계속 느리면 해상도를 한 단계 낮춘다
      if (!kept) { slow = gap > (hot ? 34 : 44) ? slow + dt : Math.max(0, slow - dt * 0.5); if (slow > 1 && dprI < DPRS.length - 1) { dprI++; slow = 0; keepQuality('room', dprI); resize(); } }
      else if (step < 30) { late = gap > 24 ? late + dt : Math.max(0, late - dt); if (late > 1.5) step = 30; }   // 60장이 벅차면 고르게 30장으로
    };
    raf = requestAnimationFrame(loop);

    E.current = {
      g, Y, renderer, scene, camera,
      openHome, party, visiting: () => visiting,
      // 고른 친구만 남긴다 (새로 고른 친구는 차례로 들어오고, 뺀 친구는 집에 간다)
      invite: (ids) => { const out = visiting.filter(v => !ids.includes(v)), add = ids.filter(v => !visiting.includes(v)); out.forEach(guestOut); visiting = [...ids]; add.forEach((v, i) => guestIn(v, i)); g.dirty = true; g.lastTouch = performance.now(); },
      who: (what) => { const A = g.who; if (!A) return; if (what === 'bye') { pickWho(null); say(VOICE.roomGuestBye()); float('👋', 2, A); guestOut(A.info.id); } else if (what === 'snack') snack(A); else if (what === 'party') party(); else if (what === 'ball') petBall(A); else petCare(A, what); },
      closet: () => { const P = g.items.find(q => q.it.act === 'dress'); if (P) { Y.rush = true; goUse(P, Y); } }, closeCloset, unpeek: () => { unpeek(); unpark(); }, closeTerra, terraCare, terraAdd: (id) => g.terra && g.terra.add(id),
      dress: () => { if (!Y.clothes) return; Y.clothes.set(S.current.closet.wear).then(() => { if (!alive) return; float('✨', 3); Y.happy = 0; Y.rot0 = g.yaw; Y.twirl = 1.3; g.dirty = true; g.lastTouch = performance.now(); }).catch(() => tell('옷을 가져오지 못했어요. 인터넷 연결을 확인해 주세요')); },
      noWho: () => pickWho(null), petIn: (id) => { if (!g.home) return; if (g.terra) g.newPets = [...(g.newPets || []), id]; else petIn(id, true); }, petBusy: () => !!(g.who && (g.who.busy || g.ball)),
      night: () => { g.night = !g.night; applyLight(); reshadow(); audio.playFreq(g.night ? 392 : 660, 'sine', 0.18, 0.3); if (g.night && !g.items.some(P => P.lit && P.glow)) say(VOICE.roomNight()); setUi(u => ({ ...u, night: g.night })); },
      add: async (id) => { const P = await addItem(id); if (!P) return false; if (!findSpot(P)) { removeItem(P); return false; } if (P.blob) P.blob.visible = !P.on; if (g.near) { g.near = false; g.zoom = 1 / g.home.see; setUi(u => ({ ...u, near: false })); } popIn(P); place(P); P.isNew = true; select(P, true); reshadow(); store(); happy(1.6); return true; },
      // 보관함 가구를 어울리는 자리에 차례로 놓는다. 놓은 것은 바로 보관함에서 뺀다. 돌려주는 값 { put, left, bad }
      auto: async () => {
        const tok = g.token, ids = autoOrder(S.current.stash, ITEM_BY_ID); let put = 0, bad = 0; const no = new Set();
        if (g.sel) E.current.done(); g.near = false; g.zoom = 1 / g.home.see; g.ox = g.oz = 0; g.dirty = true; setUi(u => ({ ...u, near: false }));
        for (const id of ids) {
          if (g.items.length >= g.home.max) break; if (no.has(id)) continue;   // 같은 가구가 못 들어갔으면 또 해 보지 않는다
          let P = null; try { P = await addItem(id); } catch { bad += 1; no.add(id); continue; }
          if (!alive || tok !== g.token) return null; if (!P) continue;
          if (!autoSpot(P, { g, fits, flood, floorMap, box, inside, overlap, surfOf, busy: () => everyone().filter(A => A.mode !== 'act') })) { removeItem(P); no.add(id); continue; }
          if (P.blob) P.blob.visible = !P.on; popIn(P); place(P); if (P.glow) applyLight(); reshadow(); store(); const st = S.current.stash; st.splice(st.indexOf(id), 1); saveRoom(S.current); put += 1; g.lastTouch = performance.now();
          audio.playXylophone(523.25 * 2 ** ([0, 2, 4, 7, 9][put % 5] / 12), 0.35); sync(); await new Promise(r => later(r, 170)); if (!alive || tok !== g.token) return null;
        }
        applyLight(); reshadow(); if (put) happy(1.8); return { put, left: S.current.stash.length, bad, full: g.items.length >= g.home.max };
      },
      turn: () => { const P = g.sel; if (!P) return; clearOff(P); holdKids(P); const from = { x: P.x, z: P.z, r: P.r, on: P.on, y: P.y }; P.r = (P.r + Math.PI / 4) % TAU; const [x, z] = limit(P, P.x, P.z); if (!P.on) { P.x = x; P.z = z; } if (!settle(P)) Object.assign(P, from); if (P.blob) P.blob.visible = !P.on; place(P); moveKids(P); audio.playFreq(740, 'triangle', 0.08, 0.3); if (P.glow) applyLight(); reshadow(); store(); },
      stash: () => { const P = g.sel; if (!P) return; if (P.it.act === 'cage' && g.pets.some(A => cageOf(A) === P)) later(() => tell('사육장을 다시 놓으면 반려동물이 돌아와요'), 3400); removeItem(P); S.current.stash.push(P.id); select(null); applyLight(); reshadow(); store(); saveRoom(S.current); audio.playPopSound(); say(VOICE.roomStash()); sync(); },
      near: () => { g.near = !g.near; g.zoom = 1; g.ox = g.oz = 0; g.dirty = true; g.lastTouch = performance.now(); audio.playPopSound(); setUi(u => ({ ...u, near: g.near })); },
      look: () => { const P = g.sel; if (P) peek(P); },
      move: () => { const P = g.sel; if (!P) return; select(P, true); audio.playPopSound(); say(VOICE.roomMoveMode()); },
      done: () => { const P = g.sel; if (P) { P.fresh = 0; if (P.isNew) { P.isNew = false; later(() => wow(P), 300); } } select(null); },   // 다 놓으면 친구들이 구경하러 온다
      // 방금 산 가구: '다 됐어요'를 누르기 전까지는 취소하면 산 값을 그대로 돌려준다
      bought: (price) => { const P = g.sel; if (P) { g.items.forEach(o => { o.fresh = 0; }); P.fresh = price; select(P, true); } },
      cancel: () => { const P = g.sel; if (!P || !P.fresh) return; const won = P.fresh; removeItem(P); select(null); applyLight(); reshadow(); store(); refund(won); audio.playPopSound(); say(VOICE.roomRefund()); tell(`${fmtWon(won)}을 돌려받았어요`); sync(); },
      skin: async (part, id) => { S.current.layouts[g.home.id][part] = id; saveRoom(S.current); if (g.H) await g.H.setSkin(part, id); g.dirty = true; happy(1.6); },
      wake: () => { g.dirty = true; g.lastTouch = performance.now(); }
    };
    if (import.meta.env.DEV) window.__room = Object.assign(E.current, { isBlack: () => [isBlack(renderer, scene, Y.w), ...isBlack.last], flood, blockers, inside, floorMap, makeGuest, makeRoomPet, FRIEND_BY_ID, goUse, getUp, still, stat: () => ({ kept, step, dprI }) });
    if (S.current.cur) openHome(S.current.cur); else { setUi(u => ({ ...u, busy: false })); say(VOICE.roomHello()); }
    const hidden = () => { g.dirty = true; last = performance.now(); }; document.addEventListener('visibilitychange', hidden);
    const again = () => later(() => { g.lostAt = Date.now(); revive(true); }, 60); cv.addEventListener('webglcontextrestored', again);   // 메모리가 모자라 그래픽이 꺼졌다 돌아왔을 때
    return () => {
      alive = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout); ro.disconnect(); document.removeEventListener('visibilitychange', hidden); cv.removeEventListener('webglcontextrestored', again);
      cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onUp); cv.removeEventListener('wheel', onWheel);
      closeTerra(); if (g.H) g.H.dispose(); still.dispose(); envRT.dispose(); freeGL(renderer, cv); E.current = null;
    };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── 사고팔기 ──
  const poor = (price) => { audio.playFreq(220, 'triangle', 0.18, 0.35); say(VOICE.roomNeedMoney()); tell(`${fmtBig(Math.ceil((price + RESERVE - shopMoney()) / 1e4) * 1e4)} 더 모으면 살 수 있어요 (시장 볼 돈 ${fmtWon(RESERVE)}은 남겨 둬요)`); };
  const moveIn = (id) => { if (loadRent().lets[id]) setRent(endLet(id)); S.current.cur = id; saveRoom(S.current); setPanel(null); sync(); E.current.openHome(id); };
  // 콕 누르면 바로 사지 않고 큰 그림과 '사기' 버튼을 보여 준다
  const ask = (kind, it) => { audio.playPopSound(); say(kind === 'home' ? VOICE.roomHomeThink() : VOICE.roomAsk()); setWant({ kind, it }); };
  const noBuy = () => { audio.playFreq(440, 'sine', 0.08, 0.25); setWant(null); };
  const doBuy = () => { const { kind, it } = want; setWant(null); if (kind === 'sell') { doSell(it); return; } if (kind === 'outfit' || kind === 'hat') wearIt(kind, it); else if (kind === 'pet') adopt(it); else if (kind === 'home') buyHome(it); else if (kind === 'skin') useSkin(it); else putItem(it.id, 'buy'); };
  const buyHome = (h) => {
    if (!canPay(h.price)) { poor(h.price); return; } if (!pay(h.price)) return;
    const first = !S.current.homes.length; S.current.homes.push(h.id); if (!S.current.had.includes(h.id)) S.current.had.push(h.id); S.current.layouts[h.id] = freshLayout(h.id);
    if (first) S.current.stash.push(GIFT_ITEM);
    audio.playFanfare(); say(VOICE.roomBuyHome(h)); const from = HOME_BY_ID[S.current.cur]; moveIn(h.id); if (from) setWant({ kind: 'moved', it: from, to: h });
    if (first) tell('이사 선물로 구름 침대를 보관함에 넣어 뒀어요');
  };
  // 집은 한 번 더: 남는 돈을 보여 주고 → 계약서에 도장을 꾹
  const toContract = () => { const h = want.it; if (!canPay(h.price)) { setWant(null); poor(h.price); return; } audio.playPopSound(); say(VOICE.roomStamp()); setWant({ kind: 'contract', it: h }); };
  const signHome = () => { const h = want && want.it; if (!h) return; setWant(null); audio.playFreq(180, 'triangle', 0.2, 0.5); buyHome(h); };
  // 집 팔기: 살 때처럼 한 번 더 묻고 → 매매 계약서에 도장을 꾹. 가구는 보관함으로, 세입자는 이사, 지금 사는 집이면 다른 집으로 옮긴다
  const nextHome = (h) => { const a = HOMES.filter(x => x.id !== h.id && S.current.homes.includes(x.id)); return a.filter(x => !rent.lets[x.id]).pop() || a.pop() || null; };
  const askSellHome = (h) => {
    if (!nextHome(h)) { audio.playPopSound(); say(VOICE.roomSwapAsk()); setWant({ kind: 'swap', it: h }); return; }   // 한 채뿐이면 갈아타기: 판 돈으로 이사 갈 집을 산다
    audio.playPopSound(); say(isDeposit(h) ? VOICE.roomLeaveAsk() : VOICE.roomHomeSellAsk()); setWant({ kind: 'sellhome', it: h });
  };
  const toSellContract = () => { audio.playPopSound(); say(VOICE.roomSellStamp()); setWant({ kind: 'sellpaper', it: want.it }); };
  const giveUp = (h) => {   // 판 집 정리: 세입자는 나가고 가구는 보관함으로 (가구 수를 돌려준다)
    const st = S.current, things = st.cur === h.id ? E.current.g.items.map(P => P.id) : st.layouts[h.id].items.map(i => i.id);
    if (loadRent().lets[h.id]) setRent(endLet(h.id));
    st.stash.push(...things); st.homes = st.homes.filter(id => id !== h.id); st.layouts[h.id] = freshLayout(h.id); return things.length;
  };
  const signSell = () => {
    const h = want && want.it, st = S.current; if (!h || !st.homes.includes(h.id)) return; const go = nextHome(h); setWant(null); if (!go) return;
    const here = st.cur === h.id, won = homeBack(h), n = giveUp(h);
    if (here) st.cur = go.id; saveRoom(st); refund(won);
    audio.playFreq(180, 'triangle', 0.2, 0.5); audio.playFanfare(); say(isDeposit(h) ? VOICE.roomLeft() : VOICE.roomHomeSold());
    tell(`${h.name}${isDeposit(h) ? ' 보증금' : ' 값으로'} ${fmtBig(won)}을 받았어요${n ? `. 가구 ${n}개는 보관함에 있어요` : ''}`);
    if (here) moveIn(go.id); else sync();
  };
  // 갈아타기: 지금 집을 판 돈(잔금)에 가진 돈을 보태 새 집을 사고 한 번에 이사 간다. 한 채뿐일 때와, 새 집을 살 돈이 모자랄 때
  const unlocked = (h) => !S.current.homes.includes(h.id);   // 돈만 되면 어떤 집이든 (순서 없음)
  const canSwap = (from, to) => !!from && from.id !== to.id && canPay(to.price, shopMoney() + homeBack(from));
  const lookHome = (from, to) => { audio.playPopSound(); setWant({ kind: 'look', it: from, to }); };   // 계약 전에 어떤 집인지 먼저 구경한다
  const toSwapPaper = (from, to) => { if (!canSwap(from, to)) { poor(to.price - homeBack(from)); return; } audio.playPopSound(); say(VOICE.roomSwapStamp()); setWant({ kind: 'swappaper', it: from, to }); };
  const signSwap = () => {
    const { it: h, to } = want || {}, st = S.current; if (!to || !st.homes.includes(h.id) || !unlocked(to) || !canSwap(h, to)) return; setWant(null);
    const n = giveUp(h); refund(homeBack(h)); pay(to.price);
    st.homes.push(to.id); if (!st.had.includes(to.id)) st.had.push(to.id); st.layouts[to.id] = freshLayout(to.id); st.cur = to.id; saveRoom(st);
    audio.playFreq(180, 'triangle', 0.2, 0.5); audio.playFanfare(); say(VOICE.roomBuyHome(to)); moveIn(to.id); setWant({ kind: 'moved', it: h, to });
    tell(`${h.name}에서 ${to.name}, 이사 끝!${n ? ` 가구 ${n}개는 보관함에 있어요` : ''}`);
  };
  // 안 사는 집 세주기: 세입자 고르기 → 다달이 월세
  const askLet = (h) => { audio.playPopSound(); say(VOICE.roomRentAsk()); setWant({ kind: 'let', it: h, who: applicants(rent) }); };
  const doLet = (f) => { const h = want.it; setWant(null); setRent(letHome(h.id, f.id)); audio.playFanfare(); say(VOICE.roomRentIn(f)); tell(`${h.name}에 ${f.name}가족이 이사 왔어요. 월세 ${fmtBig(RENT[h.id])}`); };
  const askOut = (h, go) => { audio.playPopSound(); setWant({ kind: 'out', it: h, go }); };
  const doOut = () => { const { it: h, go } = want, f = FRIEND_BY_ID[rent.lets[h.id].who]; setWant(null); setRent(endLet(h.id)); audio.playPopSound(); if (go) { say(VOICE.roomMove()); moveIn(h.id); } else say(VOICE.roomRentOut(f)); };
  // 친구 초대: 그림을 눌러 고르고 '문 열기'
  const [picks, setPicks] = useState([]);
  const openInvite = () => { open('invite'); say(VOICE.roomInvite()); setPicks(E.current.visiting()); };
  const pick = (id) => { const h = HOME_BY_ID[S.current.cur]; if (picks.includes(id)) { audio.playFreq(440, 'sine', 0.08, 0.25); setPicks(picks.filter(x => x !== id)); return; } if (picks.length >= h.guests) { audio.playFreq(220, 'triangle', 0.18, 0.35); say(VOICE.roomGuestFull()); tell(`이 집에는 친구가 ${h.guests}명까지 올 수 있어요`); return; } audio.playPopSound(); setPicks([...picks, id]); };
  const doInvite = () => { audio.playPopSound(); setPanel(null); E.current.wake(); E.current.invite(picks); };
  const adopt = (p) => {
    const h = HOME_BY_ID[S.current.cur]; if (petFull(p, h)) { say(VOICE.roomPetFull()); return; }
    if (!canPay(p.price)) { poor(p.price); return; } if (!pay(p.price)) return;
    S.current.pets.push({ id: p.id, fed: Date.now(), bath: Date.now(), grow: 0 }); saveRoom(S.current); audio.playFanfare(); say(VOICE.roomPetNew(p)); E.current.petIn(p.id); if (panel === 'terra') { setTsel(p.id); E.current.terraAdd(p.id); } else setPanel(null); E.current.wake(); sync();
  };
  // 사육장에 사는 동물: 지금 집에 빈 사육장이 있어야 데려온다
  const freePets = () => S.current.pets.filter(q => !PET_BY_ID[q.id].cage).length, petFull = (p, h) => !p.cage && freePets() >= h.pets;   // 사육장·고슴도치 집에 사는 친구는 마릿수에 안 센다
  const cageFree = (id) => !!S.current.cur && (id === 'terrarium' ? S.current.layouts[S.current.cur].items.some(i => i.id === id) : S.current.layouts[S.current.cur].items.filter(i => i.id === id).length > S.current.pets.filter(q => PET_BY_ID[q.id].cage === id).length);
  const askPet = (p) => {
    const h = HOME_BY_ID[S.current.cur]; if (petFull(p, h)) { audio.playFreq(220, 'triangle', 0.18, 0.35); say(VOICE.roomPetFull()); tell(`이 집에는 반려동물이 ${h.pets}마리까지 살 수 있어요`); return; }
    if (p.cage && !cageFree(p.cage)) {
      const c = ITEM_BY_ID[p.cage]; audio.playFreq(330, 'triangle', 0.12, 0.3); say(VOICE.roomNeedCage(c));
      if (S.current.stash.includes(c.id)) { tell(`보관함에 있는 ${c.name}을 방에 먼저 놓아 주세요`); setPanel('stash'); setSell(false); } else setWant({ kind: 'item', it: c, why: p });
      return;
    }
    ask('pet', p);
  };
  // 보관함 물건을 당근에 팔기: 산 값의 절반
  const [sell, setSell] = useState(false);
  const askSell = (id) => { audio.playPopSound(); say(VOICE.roomSellAsk()); setWant({ kind: 'sell', it: ITEM_BY_ID[id] }); };
  const doSell = (it) => {
    const st = S.current.stash, i = st.indexOf(it.id); if (i < 0) return; st.splice(i, 1); const won = usedPrice(it); refund(won); saveRoom(S.current);
    [1046, 1318, 1568].forEach((q, k) => setTimeout(() => audio.playXylophone(q, 0.5), k * 120)); say(VOICE.roomSold()); tell(`당근 거래 완료! ${fmtWon(won)}을 받았어요`); if (!st.length) setSell(false); sync();
  };
  const [tsel, setTsel] = useState(null);   // 사육장 안에서 고른 파충류
  const terraDo = (what) => {
    if (what === 'feed') { const p = PET_BY_ID[tsel], g = E.current.g.terra; if (!g || g.pets.some(A => A.id === tsel && A.busy)) return; const from = takeFood(p.food); if (!from) { audio.playFreq(220, 'triangle', 0.18, 0.35); say(VOICE.roomNeedMoney()); return; } sync(); }
    E.current.terraCare(what, tsel);
  };
  const care = (what) => {
    if (E.current.petBusy()) return;
    if (what === 'feed') { const p = PET_BY_ID[ui.who.id], from = takeFood(p.food); if (!from) { audio.playFreq(220, 'triangle', 0.18, 0.35); say(VOICE.roomNeedMoney()); return; } tell(from === 'shelf' ? '유나마트에서 밥을 하나 가져왔어요' : '밥이 다 떨어져서 새로 사 왔어요'); }
    audio.playPopSound(); E.current.who(what);
  };
  const full = () => E.current.g.items.length >= HOME_BY_ID[S.current.cur].max && (tell('방이 꽉 찼어요. 안 쓰는 가구를 보관함에 넣어 주세요'), true);
  const busyRef = useRef(false), [auto, setAuto] = useState(false);   // auto = 보관함 가구를 차례로 놓는 중
  const putItem = async (id, from) => {   // from: 'buy' | 'stash'
    // 집을 여는 중에는 놓을 수 없다
    if (busyRef.current || ui.busy) { tell('잠깐만요, 아직 준비하고 있어요'); return; }
    if (full()) return;
    const it = ITEM_BY_ID[id];
    if (from === 'buy' && !canPay(it.price)) { poor(it.price); return; }
    busyRef.current = true; setPanel(null);
    let ok = false; try { ok = await E.current.add(id); } catch { ok = null; }
    busyRef.current = false; if (!E.current) return;
    if (!ok) { tell(ok === null ? '가구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요' : '놓을 자리가 없어요. 다른 가구를 먼저 치워 주세요'); return; }
    if (from === 'buy') { if (pay(it.price)) E.current.bought(it.price); audio.playYum(); say(VOICE.roomBuy(it)); if (it.act === 'cage') setTimeout(() => tell('다 놓고 나서 누르면 친구를 데려올 수 있어요'), 3400); }
    else { const s = S.current.stash; s.splice(s.indexOf(id), 1); saveRoom(S.current); }
    sync();
  };
  const autoPut = async () => {
    if (busyRef.current || ui.busy) { tell('잠깐만요, 아직 준비하고 있어요'); return; } if (full()) return;
    busyRef.current = true; setAuto(true); setPanel(null); audio.playPopSound();
    let r = null; try { r = await E.current.auto(); } catch (err) { console.error(err); } busyRef.current = false; if (!E.current) return; setAuto(false); sync(); if (!r) return;
    if (!r.put) { tell(r.bad ? '가구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요' : '놓을 자리가 없어요. 다른 가구를 먼저 치워 주세요'); return; }
    audio.playFanfare(); say(r.left ? VOICE.roomAutoSome() : VOICE.roomAuto()); tell(r.left ? `${r.put}개를 놓았어요. ${r.left}개는 ${r.full ? '방이 꽉 차서' : r.bad ? '아직' : '자리가 없어서'} 보관함에 있어요` : `${r.put}개를 모두 놓았어요`);
  };
  // 옷장: 산 옷은 누르면 바로 입고, 안 산 옷은 사기 창을 먼저 보여 준다. kind = outfit(옷) | hat(머리 장식)
  const wearIt = (kind, it) => {
    const c = S.current.closet, part = kind === 'hat' ? 'hat' : 'body'; if (c.wear[part] === it.id) return;
    if (it.price && !c.own.includes(it.id)) { if (!canPay(it.price)) { poor(it.price); return; } if (!pay(it.price)) return; c.own.push(it.id); audio.playYum(); } else audio.playPopSound();
    c.wear[part] = it.id; saveRoom(S.current); say(VOICE.roomWear()); E.current.dress(); sync();
  };
  const useSkin = (s) => {
    const own = S.current.skins.includes(s.id) || HOME_BY_ID[S.current.cur][s.part] === s.id;
    if (!own) { if (!canPay(s.price)) { poor(s.price); return; } pay(s.price); S.current.skins.push(s.id); saveRoom(S.current); }
    setPanel(null); audio.playYum(); say(VOICE.roomSkin()); E.current.skin(s.part, s.id); sync();
  };
  const open = (p) => { audio.playPopSound(); if (p === 'estate') say(VOICE.roomHello()); setWant(null); setSell(false); setPanel(p); if (E.current) { E.current.done(); E.current.noWho(); } };
  const close = () => { audio.playFreq(440, 'sine', 0.08, 0.25); setPanel(null); if (E.current) E.current.wake(); };

  const tankRef = useRef(null); tankRef.current = () => open('tank');
  const terraRef = useRef(null); terraRef.current = () => { const ids = S.current.pets.map(p => p.id).filter(id => REPTILES.some(p => p.id === id)); setTsel(ids[0] || null); open('terra'); if (!ids.length) say(VOICE.roomCageEmpty()); }; terraRef.fail = () => setPanel(null);
  useEffect(() => { if (panel === 'tank' || panel === 'terra') return () => { audio.interruptVoice(); if (E.current) { E.current.closeTerra(); E.current.unpeek(); } }; }, [panel]);   // eslint-disable-line react-hooks/exhaustive-deps
  const clo = useRef(null); clo.current = () => { open('closet'); say(VOICE.roomCloset()); };
  useEffect(() => { if (panel !== 'closet' && E.current) E.current.closeCloset(); }, [panel]);

  const s = S.current, home = ui.cur ? HOME_BY_ID[ui.cur] : null, lay = ui.cur ? s.layouts[ui.cur] : null;
  const count = (id) => s.stash.filter(x => x === id).length;
  return (
    <div className="room">
      <div className="room-bar">
        <button className="room-btn" onClick={onClose}><img src="/icons/shop.png" alt="" />유나마트</button>
        <h2 className="room-title">{home ? home.name : '유나의 방'}</h2>
        {home && <>
          <button className="room-btn" onClick={() => E.current && E.current.night()}><img src={ui.night ? '/icons/shadow.png' : '/icons/story.png'} alt="" />{ui.night ? '낮으로' : '밤으로'}</button>
          <button className="room-btn is-pal" onClick={openInvite}><img src="/room/thumb/f_sarang.jpg" alt="" />친구 초대</button>
          <button className="room-btn is-pal" onClick={() => { open('pets'); say(VOICE.roomPets()); }}><img src="/room/thumb/p_dog.jpg" alt="" />반려동물</button>
          {lay.items.some(i => ITEM_BY_ID[i.id].act === 'dress') && <button className="room-btn is-pal" onClick={() => { if (panel === 'closet') return; close(); E.current.done(); E.current.closet(); }}><img src="/room/thumb/o_princess.jpg" alt="" />옷장</button>}
          <button className="room-btn" onClick={() => open('stash')}><img src="/room/thumb/ui_box.png" alt="" />보관함{ui.stash ? ` ${ui.stash}` : ''}</button>
          <button className="room-btn is-main" onClick={() => open('store')}><img src="/room/thumb/ui_chair.png" alt="" />가구점</button>
        </>}
        <button className="room-btn" onClick={() => open('estate')}><img src="/icons/adventure.png" alt="" />부동산</button>
        <div className="room-money"><img src="/room/thumb/ui_money.png" alt="가진 돈" />{fmtBig(ui.money)}</div>
      </div>

      <div className="room-view" ref={wrapRef}>
        <canvas ref={canvasRef} />
        {auto && <div className="room-autoing"><span>✨ 가구를 예쁘게 놓고 있어요</span></div>}
        {ui.busy && home && <div className="room-load">집에 불을 켜는 중이에요</div>}
        {home && !panel && !ui.busy && <button className="room-near" onClick={() => E.current.near()}>{ui.near ? '집 전체 보기' : '유나 가까이 보기'}</button>}
        {ui.sel && !panel && <div className="room-tools">
          <span>{ui.sel.mv ? '손으로 끌어서 옮겨요' : ui.sel.name}</span>
          {ui.sel.peek && !ui.sel.mv && !ui.sel.fresh && <button className="is-peek" onClick={() => E.current.look()}>들여다보기</button>}
          {!ui.sel.mv && <button className="is-move" onClick={() => E.current.move()}>옮기기</button>}
          {ui.sel.id === 'hedgeHouse' && !ui.sel.mv && !ui.sel.fresh && !s.pets.some(p => p.id === 'hedgehog') && <button className="is-peek" onClick={() => askPet(PET_BY_ID.hedgehog)}>고슴도치 데려오기</button>}
          {ui.sel.turn && <button onClick={() => E.current.turn()}>돌리기</button>}
          {ui.sel.fresh ? <button className="is-refund" onClick={() => E.current.cancel()}><img src="/room/thumb/ui_money.png" alt="" />취소하고 환불</button> : <button onClick={() => E.current.stash()}>보관함에 넣기</button>}
          <button className="is-main" onClick={() => E.current.done()}>다 됐어요</button>
        </div>}
        {ui.who && !panel && !ui.sel && <div className="room-tools">
          <span>{ui.who.name}{ui.who.grow != null && <small className="room-grow"><i><b style={{ width: `${Math.round(ui.who.grow * 100)}%` }} /></i>{petStage(ui.who.grow)}</small>}</span>
          {ui.who.pet ? (() => { const p = PET_BY_ID[ui.who.id], mist = p.cage === 'terrarium'; return <>
            <button onClick={() => care('feed')}><b>{p.icon}</b>밥 주기</button>
            <button onClick={() => care('wash')}><b>{mist ? '💧' : '🫧'}</b>{mist ? '물 뿌리기' : '씻기'}</button>
            {p.cage ? <button onClick={() => care('pat')}><b>🖐️</b>쓰다듬기</button> : <button onClick={() => care('ball')}><b>🔴</b>공놀이</button>}
          </>; })() : <>
            <button onClick={() => E.current.who('party')}><b>🎵</b>같이 춤추기</button>
            <button onClick={() => E.current.who('snack')}><b>🍓</b>간식 주기</button>
            <button onClick={() => E.current.who('bye')}><b>👋</b>잘 가</button>
          </>}
          <button className="is-main" aria-label="닫기" onClick={() => E.current.noWho()}>다 됐어요</button>
        </div>}
        {toast && <div className="room-toast" role="status">{toast}</div>}

        {panel === 'estate' && <div className="room-panel">
          <div className="room-panel-head"><h3>부동산</h3><p>유나마트에서 번 돈으로 마음에 드는 집을 살 수 있어요. 안 사는 집은 별장으로 쓰거나 세를 주거나 팔 수 있어요.</p>{home && <button className="room-x" onClick={close}>닫기</button>}</div>
          <div className="room-homes">
            {HOMES.map(h => {
              const own = s.homes.includes(h.id), let1 = rent.lets[h.id], here = h.id === ui.cur, can = canPay(h.price, ui.money);
              return <div key={h.id} className={`room-home${here ? ' is-here' : ''}`}>
                <HomePhoto h={h} />
                {own && <button className="room-sell" onClick={() => askSellHome(h)}>{isDeposit(h) ? '방 빼기' : '집 팔기'}</button>}
                <div><strong>{h.name}</strong><em><b>{h.deal}</b>{h.size}</em><span>{h.desc}</span>
                  {own && !here && !let1 && <p className="room-let is-villa"><span>유나 별장이에요. 언제든 놀러 갈 수 있어요.</span></p>}
                  {let1 && <p className="room-let"><img src={`/room/thumb/f_${let1.who}.jpg`} alt="" /><span>{FRIEND_BY_ID[let1.who].name}가족이 살아요<br />월세 {fmtBig(RENT[h.id])}{let1.earned ? `, 받은 돈 ${fmtBig(let1.earned)}` : ''}</span></p>}</div>
                {here ? <button disabled>지금 사는 집</button>
                  : own ? <span className="room-two">{let1 ? <button onClick={() => askOut(h, false)}>세입자 보내기</button> : <button onClick={() => askLet(h)}>세주기</button>}
                    <button className="is-go" onClick={() => { if (let1) askOut(h, true); else { say(VOICE.roomMove()); moveIn(h.id); } }}>{let1 ? "이사 가기" : "놀러 가기"}</button></span>
                    : <button className={can ? 'is-buy' : 'is-poor'} onClick={() => ask('home', h)}>{fmtBig(h.price)}</button>}
              </div>;
            })}
          </div>
          {!home && <button className="room-back" onClick={onClose}>유나마트에서 돈 벌기</button>}
        </div>}

        {panel === 'store' && lay && <div className="room-panel">
          <div className="room-panel-head"><h3>가구점</h3>
            <div className="room-cats">{ROOM_CATS.map(([id, l, pic]) => <button key={id} className={cat === id ? 'is-on' : ''} onClick={() => { setCat(id); audio.playFreq(620, 'sine', 0.06, 0.2); }}>
              {!id.endsWith('-skin') ? <img src={`/room/thumb/${pic}.jpg`} alt="" /> : <i style={{ backgroundImage: `url(${skinPic(SKIN_BY_ID[pic])})` }} />}<span>{l}</span></button>)}</div>
            <button className="room-x" onClick={close}>닫기</button></div>
          <div className="room-goods" key={cat}>
            {!cat.endsWith('-skin') ? ROOM_ITEMS.filter(i => i.cat === cat).map(i => <button key={i.id} onClick={() => ask('item', i)}>
              <img src={`/room/thumb/${i.id}.jpg`} alt="" loading="lazy" /><strong>{i.name}</strong><em className={canPay(i.price, ui.money) ? '' : 'is-poor'}>{fmtWon(i.price)}</em></button>)
              : SKINS.filter(k => cat === `${k.part}-skin`).map(k => {
                const on = lay[k.part] === k.id, own = s.skins.includes(k.id) || home[k.part] === k.id;
                return <button key={k.id} onClick={() => !on && (own ? useSkin(k) : ask('skin', k))}>
                  <i style={k.tex || k.art ? { ...skinCss(k) } : { background: k.color }} /><strong>{k.name}</strong><em className={on || own || canPay(k.price, ui.money) ? '' : 'is-poor'}>{on ? '쓰는 중' : own ? '바꾸기' : fmtWon(k.price)}</em></button>;
              })}
          </div>
        </div>}

        {want && want.kind === 'let' && <div className="room-ask" onClick={noBuy}><div role="dialog" aria-label="세입자 구하기" onClick={(e) => e.stopPropagation()}>
          <h3>{want.it.name}에 누가 살까요?</h3><p>5분마다 월세 {fmtBig(RENT[want.it.id])}</p>
          <div className="room-who3">{want.who.map(f => <button key={f.id} onClick={() => doLet(f)}><img src={`/room/thumb/f_${f.id}.jpg`} alt="" /><span>{f.name}가족</span></button>)}</div>
          <div><button onClick={noBuy}>별장으로 쓸래요</button></div></div></div>}
        {want && want.kind === 'out' && <div className="room-ask" onClick={noBuy}><div role="dialog" aria-label="세입자 보내기" onClick={(e) => e.stopPropagation()}>
          <img src={`/room/thumb/f_${rent.lets[want.it.id].who}.jpg`} alt="" /><h3>{FRIEND_BY_ID[rent.lets[want.it.id].who].name}가족을 보낼까요?</h3>
          <span className="room-warn">{want.go ? `유나가 ${want.it.name}에 살려면 세입자가 나가야 해요. ` : ''}이제 이 집의 월세는 안 들어와요.</span>
          <div><button onClick={noBuy}>그대로 둘래요</button><button className="is-buy" onClick={doOut}>{want.go ? '이사 가기' : '보내기'}</button></div></div></div>}
        {want && want.kind === 'contract' && <div className="room-ask" onClick={noBuy}><div role="dialog" aria-label={`${want.it.name} 계약서`} className="room-paper" onClick={(e) => e.stopPropagation()}>
          <h3>집 계약서</h3>
          <dl><dt>집</dt><dd>{want.it.name}</dd><dt>{want.it.deal}</dt><dd>{fmtBig(want.it.price)}</dd><dt>사고 남는 돈</dt><dd className="is-left">{fmtBig(ui.money - want.it.price)}</dd></dl>
          <span className="room-warn">{isDeposit(want.it) ? '보증금은 방을 뺄 때 돌려받아요. 정말 계약할까요?' : `다시 팔 때는 중개 수수료 ${fmtBig(homeFee(want.it))}을 내야 해요. 정말 살까요?`}</span>
          <div><button onClick={noBuy}>더 생각할래요</button><StampButton onStart={() => audio.playFreq(330, 'sine', 0.1, 0.25)} onDone={signHome} /></div></div></div>}
        {want && want.kind === 'sellhome' && <div className="room-ask" onClick={noBuy}><div role="dialog" aria-label={`${want.it.name} 팔기`} onClick={(e) => e.stopPropagation()}>
          <img src={`/room/thumb/home_${want.it.id}.jpg`} alt="" /><h3>{isDeposit(want.it) ? `${want.it.name}에서 방을 뺄까요?` : `${attachJosa(want.it.name, '을/를')} 팔까요?`}</h3>
          <p><img src="/room/thumb/ui_money.png" alt="" />{isDeposit(want.it) ? '돌려받는 보증금' : '받는 돈'} {fmtBig(homeBack(want.it))}</p>
          <span className="room-warn">놓아 둔 가구는 보관함으로 가요.{rent.lets[want.it.id] ? ` 세 들어 사는 ${FRIEND_BY_ID[rent.lets[want.it.id].who].name}가족은 이사 가고 월세도 안 들어와요.` : ''}{ui.cur === want.it.id ? ` 유나가 이사 갈 집은 ${nextHome(want.it).name}!` : ''}</span>
          <div><button onClick={noBuy}>{isDeposit(want.it) ? '그대로 둘래요' : '안 팔래요'}</button><button className="is-buy" onClick={toSellContract}>계약하기</button></div></div></div>}
        {want && want.kind === 'sellpaper' && <div className="room-ask" onClick={noBuy}><div role="dialog" aria-label={`${want.it.name} 파는 계약서`} className="room-paper" onClick={(e) => e.stopPropagation()}>
          <h3>{isDeposit(want.it) ? '방 빼는 계약서' : '집 파는 계약서'}</h3>
          <dl><dt>집</dt><dd>{want.it.name}</dd><dt>{want.it.deal}</dt><dd>{fmtBig(want.it.price)}</dd>{homeFee(want.it) > 0 && <><dt>중개 수수료</dt><dd className="is-left">{fmtBig(homeFee(want.it))}</dd></>}<dt>받는 돈</dt><dd className="is-get">{fmtBig(homeBack(want.it))}</dd></dl>
          <span className="room-warn">도장을 찍으면 이 집은 이제 유나 집이 아니에요.</span>
          <div><button onClick={noBuy}>더 생각할래요</button><StampButton onStart={() => audio.playFreq(330, 'sine', 0.1, 0.25)} onDone={signSell} /></div></div></div>}
        {want && want.kind === 'moved' && (() => { const n = want.to.py - want.it.py, go = () => { audio.playPopSound(); say(n > 2 ? VOICE.roomBigger() : n < -2 ? VOICE.roomSmaller() : VOICE.roomMove()); setWant(null); }; return <div className="room-ask" onClick={go}><div role="dialog" aria-label="이사 왔어요" className="is-wide" onClick={(e) => e.stopPropagation()}>
          <h3>{n > 2 ? `${n}평 더 넓어졌어요!` : n < -2 ? '아담한 집으로 이사 왔어요!' : '크기는 비슷해도 구조가 달라요!'}</h3>
          <SizeUp from={want.it} to={want.to} />
          <div><button className="is-buy" onClick={go}>새 집 구경하기</button></div></div></div>; })()}
        {want && want.kind === 'swap' && <div className="room-ask" onClick={noBuy}><div role="dialog" aria-label="이사 갈 집 고르기" className="is-wide" onClick={(e) => e.stopPropagation()}>
          <h3>어느 집으로 이사 갈까요?</h3>
          <span className="room-warn">{want.it.name}{isDeposit(want.it) ? ' 보증금' : ' 판 돈'} {fmtBig(homeBack(want.it))}에 가진 돈 {fmtBig(ui.money)}을 보태서 사요.</span>
          <div className="room-swap">{HOMES.filter(x => x.id !== want.it.id && unlocked(x)).reverse().sort((a, b) => canSwap(want.it, b) - canSwap(want.it, a)).map(x => { const ok = canSwap(want.it, x); return <button key={x.id} className={ok ? '' : 'is-poor'} onClick={() => lookHome(want.it, x)}><div className="room-photo"><img src={`/room/thumb/in_${x.id}.jpg`} alt="" /><b className="room-tag">{x.name}</b></div><span>{x.py}평, {ok ? fmtBig(x.price) : '돈이 모자라요'}</span></button>; })}</div>
          <div><button onClick={noBuy}>이사 안 갈래요</button></div></div></div>}
        {want && want.kind === 'look' && (() => { const x = want.to, ok = canSwap(want.it, x); return <div className="room-ask" onClick={noBuy}><div role="dialog" aria-label={`${x.name} 구경하기`} className="is-wide" onClick={(e) => e.stopPropagation()}>
          <HomePhoto h={x} />
          <h3>{x.name}</h3>
          <span className="room-spec">{x.size}</span>
          <span className="room-warn">{x.desc}. 가구를 놓으면 이런 모습이에요.</span>
          <p><img src="/room/thumb/ui_money.png" alt="" />{x.deal} {fmtBig(x.price)}</p>
          <div><button onClick={() => { audio.playPopSound(); setWant({ kind: 'swap', it: want.it }); }}>다른 집 볼래요</button><button className={ok ? 'is-buy' : 'is-poor'} onClick={() => toSwapPaper(want.it, x)}>{ok ? '이 집으로 이사' : '돈이 모자라요'}</button></div></div></div>; })()}
        {want && want.kind === 'swappaper' && (() => { const back = homeBack(want.it), left = ui.money + back - want.to.price; return <div className="room-ask" onClick={noBuy}><div role="dialog" aria-label="갈아타기 계약서" className="room-paper" onClick={(e) => e.stopPropagation()}>
          <h3>집 팔고 이사 가는 계약서</h3>
          <SizeUp from={want.it} to={want.to} pic="in" />
          <dl><dt>{want.it.name}{isDeposit(want.it) ? ' 보증금' : ' 판 돈'}</dt><dd className="is-get">+{fmtBig(back)}</dd><dt>{want.to.name} {want.to.deal}</dt><dd className="is-left">-{fmtBig(want.to.price)}</dd><dt>이사하고 남는 돈</dt><dd>{fmtBig(left)}</dd></dl>
          <span className="room-warn">{homeFee(want.it) > 0 ? `판 돈은 중개 수수료 ${fmtBig(homeFee(want.it))}을 뺀 값이에요. ` : ''}가구는 보관함으로 가요.</span>
          <div><button onClick={noBuy}>더 생각할래요</button><StampButton onStart={() => audio.playFreq(330, 'sine', 0.1, 0.25)} onDone={signSwap} /></div></div></div>; })()}
        {want && !['let', 'out', 'contract', 'sellhome', 'sellpaper', 'swap', 'look', 'swappaper', 'moved'].includes(want.kind) && <div className="room-ask" onClick={noBuy}>
          <div role="dialog" aria-label={`${want.it.name} 사기`} onClick={(e) => e.stopPropagation()}>
            {want.kind === 'skin' ? <i style={want.it.tex || want.it.art ? { ...skinCss(want.it) } : { background: want.it.color }} />
              : want.kind === 'home' ? <HomePhoto h={want.it} /> : <img src={`/room/thumb/${want.kind === 'pet' ? 'p_' : want.kind === 'outfit' ? 'o_' : want.kind === 'hat' ? 'h_' : ''}${want.it.id}.jpg`} alt="" />}
            <h3>{want.it.name}</h3>
            {want.kind === 'home' && <span className="room-spec">{want.it.size}</span>}
            <p><img src="/room/thumb/ui_money.png" alt="" />{want.it.deal ? `${want.it.deal} ` : ''}{fmtBig(want.kind === 'sell' ? usedPrice(want.it) : want.it.price)}</p>
            {want.why && <span className="room-warn">{want.why.name} 친구가 살 집이에요. 방에 놓으면 데려올 수 있어요.</span>}
            {want.kind === 'sell' && <span className="room-warn">🥕 당근에 올리면 이웃이 사 가요. 산 값 {fmtWon(want.it.price)}의 절반을 받아요.</span>}
            {want.kind === 'home' && <span className="room-warn">지금 가진 돈 {fmtBig(ui.money)}{canPay(want.it.price, ui.money) ? `, 사면 ${fmtBig(ui.money - want.it.price)}이 남아요` : canSwap(home, want.it) ? `. ${attachJosa(home.name, '을/를')} ${isDeposit(home) ? '빼면' : '팔면'} 이사 갈 수 있어요!` : ''}</span>}
            <div>
              <button onClick={noBuy}>{want.kind === 'sell' ? '안 팔래요' : '안 살래요'}</button>
              {want.kind === 'sell' ? <button className="is-buy" onClick={doBuy}>팔기</button>
                : want.kind === 'home' && !canPay(want.it.price, ui.money) && canSwap(home, want.it) ? <button className="is-buy is-swap" onClick={() => toSwapPaper(home, want.it)}>지금 집 {isDeposit(home) ? '빼고' : '팔고'} 이사</button>
                : <button className={canPay(want.it.price, ui.money) ? 'is-buy' : 'is-poor'} onClick={want.kind === 'home' ? toContract : doBuy}>{canPay(want.it.price, ui.money) ? (want.kind === 'home' ? '계약하기' : '사기') : '돈이 모자라요'}</button>}
            </div>
          </div>
        </div>}

        {panel === 'closet' && home && <div className="room-closet">
          {[['옷', 'outfit', 'body', 'o_', OUTFITS], ['머리', 'hat', 'hat', 'h_', HATS]].map(([t, kind, part, pre, l]) => <section key={kind}><h4>{t}</h4><div>{l.map(o => { const on = s.closet.wear[part] === o.id, own = !o.price || s.closet.own.includes(o.id); return <button key={o.id} className={on ? 'is-on' : ''} aria-pressed={on} onClick={() => !on && (own ? wearIt(kind, o) : ask(kind, o))}><img src={`/room/thumb/${pre}${o.id}.jpg`} alt="" /><strong>{o.name}</strong><em className={on || own || canPay(o.price, ui.money) ? '' : 'is-poor'}>{on ? '입는 중' : own ? '입기' : fmtWon(o.price)}</em></button>; })}</div></section>)}
          <button className="room-x" onClick={close}>다 입었어요</button>
        </div>}

        {panel === 'invite' && home && <div className="room-panel">
          <div className="room-panel-head"><h3>친구 초대</h3><p>같이 놀 친구를 골라 주세요. 이 집에는 {home.guests}명까지 올 수 있어요.</p><button className="room-x" onClick={close}>닫기</button></div>
          <div className="room-pals">
            {[['어린이집 친구', DAYCARE_FRIENDS], ['동물 친구', ANIMAL_FRIENDS]].map(([t, l]) => <section key={t}><h4>{t}</h4><div>{l.map(f => <button key={f.id} className={picks.includes(f.id) ? 'is-on' : ''} aria-pressed={picks.includes(f.id)} onClick={() => pick(f.id)}><img src={`/room/thumb/f_${f.id}.jpg`} alt="" /><strong>{f.name}</strong></button>)}</div></section>)}
          </div>
          <button className="room-back is-go" onClick={doInvite}>{picks.length ? `문 열기 (${picks.length}명)` : '오늘은 유나 혼자 놀래요'}</button>
        </div>}

        {panel === 'pets' && home && <div className="room-panel">
          <div className="room-panel-head"><h3>반려동물</h3><p>{home.pets === Infinity ? `넓은 집이라 몇 마리든 같이 살 수 있어요 (지금 ${freePets()}마리).` : `이 집에는 ${home.pets}마리까지 같이 살 수 있어요 (지금 ${freePets()}마리, 사육장·고슴도치 집 친구는 빼고 세요).`} 밥은 유나마트에서 가져와요. 파충류는 사육장을 눌러서 데려와요.</p><button className="room-x" onClick={close}>닫기</button></div>
          <div className="room-goods">{FREE_PETS.map(([t, list]) => [<h4 key={t}>{t}</h4>, ...list.map(p => { const own = s.pets.some(q => q.id === p.id); return <button key={p.id} disabled={own} onClick={() => askPet(p)}><img src={`/room/thumb/p_${p.id}.jpg`} alt="" /><strong>{p.name}</strong><em className={own || canPay(p.price, ui.money) ? '' : 'is-poor'}>{own ? '우리 가족' : fmtWon(p.price)}</em></button>; })])}</div>
        </div>}

        {panel === 'terra' && home && <div className={`room-terra${ui.terra ? '' : ' is-wait'}`}>
          <button className="room-x is-back" onClick={close}>방으로 돌아가기</button>
          {!ui.terra ? <p>사육장을 들여다보는 중이에요</p> : <div className="terra-dock">
            <div className="terra-pets">{REPTILES.map(p => { const r = s.pets.find(q => q.id === p.id), hungry = r && Date.now() - r.fed > HUNGRY_MS, dry = r && Date.now() - r.bath > DIRTY_MS; return <button key={p.id} className={r ? (tsel === p.id ? 'is-on' : '') : 'is-new'} onClick={() => { if (r) { setTsel(p.id); E.current.terraCare('pat', p.id); } else askPet(p); }}>
              <img src={`/room/thumb/p_${p.id}.jpg`} alt="" />{(hungry || dry) && <i>{hungry ? p.icon : ''}{dry ? '💧' : ''}</i>}<strong>{p.name}</strong>{r ? <em>{petStage(r.grow)}</em> : <em className={canPay(p.price, ui.money) ? 'is-price' : 'is-poor'}>{fmtWon(p.price)}</em>}</button>; })}</div>
            {tsel && <div className="terra-care"><button onClick={() => terraDo('feed')}><b>{PET_BY_ID[tsel].icon}</b>밥 주기</button><button onClick={() => terraDo('mist')}><b>💧</b>물 뿌리기</button><button onClick={() => terraDo('pat')}><b>🖐️</b>쓰다듬기</button></div>}
          </div>}
        </div>}
        {panel === 'tank' && <div className="room-panel room-tank"><Tank audio={audio} speak={say} room back={<button className="room-x is-back" onClick={close}>방으로 돌아가기</button>} /></div>}
        {panel === 'stash' && <div className="room-panel">
          <div className="room-panel-head"><h3>보관함</h3><p>{!s.stash.length ? '비어 있어요. 방에서 가구를 고르고 ‘보관함에 넣기’를 누르면 여기 들어와요.' : sell ? '당근에 팔 물건을 눌러 주세요. 산 값의 절반을 받아요.' : '하나씩 누르거나, 자동으로 한 번에 놓아요'}</p>
            {s.stash.length > 0 && !sell && <button className="room-x is-auto" onClick={autoPut}><b>✨</b>자동으로 놓기</button>}
            {s.stash.length > 0 && <button className={`room-x is-carrot${sell ? ' is-on' : ''}`} onClick={() => { audio.playPopSound(); if (!sell) say(VOICE.roomSellMode()); setSell(!sell); }}><b>🥕</b>{sell ? '팔기 그만' : '당근에 팔기'}</button>}
            <button className="room-x" onClick={close}>닫기</button></div>
          <div className={`room-goods${sell ? ' is-sell' : ''}`}>{[...new Set(s.stash)].map(id => <button key={id} onClick={() => (sell ? askSell(id) : putItem(id, 'stash'))}><img src={`/room/thumb/${id}.jpg`} alt="" /><strong>{ITEM_BY_ID[id].name}</strong><em>{sell ? `🥕 ${fmtWon(usedPrice(ITEM_BY_ID[id]))}` : `${count(id)}개`}</em></button>)}</div>
        </div>}
      </div>
    </div>
  );
}
