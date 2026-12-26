// 🏠 유나의 방: 유나마트에서 번 돈으로 집을 사고(원룸 → 펜트하우스) 가구·소품을 사서 꾸민다
//  - 맨 위 메뉴 '유나의 방' 으로 들어온다. 목록·값·저장은 roomData.js, 3D 모형은 roomModels.js
//  - 조작: 가구를 끌면 옮기기, 콕 누르면 고르기(돌리기·넣어 두기) + 유나가 와서 쓴다, 빈 곳을 끌면 둘러보기, 두 손가락은 확대
//  - 아이패드 프로 1세대 기준 성능: 그림자는 가구가 바뀔 때만 한 번 계산(autoUpdate 끔), 바뀐 것이 없으면 다시 그리지 않고
//    유나만 움직일 땐 30프레임(한동안 안 만지면 15), 느리면 해상도를 한 단계씩 낮춤, 창을 열면 그리기를 멈춤
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { VOICE } from './voiceLines.js';
import { fmtWon } from './shopData.js';
import { makeYuna } from './AdventureGame.jsx';
import { HOMES, HOME_BY_ID, ROOM_CATS, ROOM_ITEMS, ITEM_BY_ID, SKINS, SKIN_BY_ID, GIFT_ITEM, RESERVE, shopMoney, canPay, pay, loadRoom, saveRoom, freshLayout } from './roomData.js';
import { buildHome, spawnItem, makeBlob, skinPic } from './roomModels.js';
import './room.css';

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const DPRS = [1.5, 1.25, 1];
const CELL = 0.16, BODY = 0.15;   // 유나 길찾기 칸 · 몸 반지름

// ── 바닥 자리 계산 (돌아간 네모끼리 겹치는지) ──
const axes = (b) => { const c = Math.cos(b.r || 0), s = Math.sin(b.r || 0); return [[c, -s], [s, c]]; };   // 가로축 · 앞뒤축 (x, z)
const reach = (b, ax) => { const [u, v] = axes(b); return b.hw * Math.abs(u[0] * ax[0] + u[1] * ax[1]) + b.hd * Math.abs(v[0] * ax[0] + v[1] * ax[1]); };
const overlap = (a, b, gap = -0.012) => [...axes(a), ...axes(b)].every(ax => Math.abs((a.x - b.x) * ax[0] + (a.z - b.z) * ax[1]) < reach(a, ax) + reach(b, ax) + gap);
const inside = (b, x, z, m = 0) => { const [u, v] = axes(b), dx = x - b.x, dz = z - b.z; return Math.abs(dx * u[0] + dz * u[1]) < b.hw - m && Math.abs(dx * v[0] + dz * v[1]) < b.hd - m; };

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
  const sync = (o = {}) => setUi(u => ({ ...u, money: shopMoney(), cur: S.current.cur, homes: S.current.homes.length, stash: S.current.stash.length, ...o }));
  const toastT = useRef(0);
  const tell = (text) => { clearTimeout(toastT.current); setToast(text); toastT.current = setTimeout(() => setToast(null), 3200); };
  useEffect(() => () => clearTimeout(toastT.current), []);
  const panelRef = useRef(panel); panelRef.current = panel;

  useEffect(() => {
    const cv = canvasRef.current, wrap = wrapRef.current;
    let alive = true, raf = 0; const timers = new Set();
    const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms); timers.add(id); return id; };

    // ── 렌더러 · 빛 ──
    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, stencil: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
    const scene = new THREE.Scene(), DAY = new THREE.Color('#dde7f0'), NIGHT = new THREE.Color('#2b3358'); scene.background = DAY.clone();
    const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); scene.environment = env;
    const hemi = new THREE.HemisphereLight('#ffffff', '#d8c3a8', 0.9); scene.add(hemi);
    const sun = new THREE.DirectionalLight('#ffe9c8', 4.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3; scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight('#fff7ea', 1.15); fill.position.set(4, 5, 6); scene.add(fill);
    const lamps = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffc987', 0, 6.5, 1.7); l.visible = false; scene.add(l); return l; });
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

    const g = { home: null, H: null, items: [], sel: null, night: false, dirty: true, yaw: 44 * DEG, pitch: 30 * DEG, zoom: 1, dist: 10, px: 0, pz: 0, near: false, zz: 1, lastTouch: performance.now(), token: 0, fx: [], uid: 1 };
    const touchScene = () => { g.dirty = true; };
    const reshadow = () => { renderer.shadowMap.needsUpdate = true; g.dirty = true; };

    // 고른 가구 둘레 표시
    const ring = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.roundRect(8, 8, 112, 112, 20); x.stroke(); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fill();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.renderOrder = 3; m.visible = false; scene.add(m); return m;
    })();

    // ── 유나 ──
    const Y = { w: new THREE.Group(), y: makeYuna(), x: 0, z: 0.6, rot: 0.6, mode: 'idle', path: [], phase: 0, next: 4, task: null, act: null, until: 0 };
    Y.w.add(Y.y.root); Y.y.root.rotation.order = 'YXZ'; Y.y.root.traverse(o => { o.castShadow = false; }); Y.blob = makeBlob(0.3, 0.26, 0.42); Y.w.visible = Y.blob.visible = false; scene.add(Y.w, Y.blob);
    const box = (P) => ({ x: P.x, z: P.z, hw: P.w / 2, hd: P.d / 2, r: P.r });
    const blockers = () => [...(g.H ? g.H.solids : []), ...g.items.filter(P => (P.it.kind === 'floor' && !(P.it.act === 'robot' && P.lit)) || (P.it.kind === 'top' && !P.on)).map(box)];
    const flood = () => {   // 유나 자리에서 갈 수 있는 칸을 모두 찾는다
      const h = g.home, nx = Math.floor(h.w / CELL), nz = Math.floor(h.d / CELL), bl = blockers(), free = new Uint8Array(nx * nz);
      const cx = (i) => -h.w / 2 + (i + 0.5) * h.w / nx, cz = (j) => -h.d / 2 + (j + 0.5) * h.d / nz;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = cx(i), z = cz(j); free[j * nx + i] = Math.abs(x) < h.w / 2 - BODY && Math.abs(z) < h.d / 2 - BODY && !bl.some(b => inside(b, x, z, -BODY)) ? 1 : 0; }
      let s = -1, best = 1e9; for (let k = 0; k < free.length; k++) if (free[k]) { const q = Math.hypot(cx(k % nx) - Y.x, cz(k / nx | 0) - Y.z); if (q < best) { best = q; s = k; } }
      if (s < 0) return null;
      const prev = new Int32Array(free.length).fill(-2), q = [s]; prev[s] = -1;
      for (let a = 0; a < q.length; a++) { const k = q[a], i = k % nx, j = k / nx | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i + dx, v = j + dz; if (u < 0 || v < 0 || u >= nx || v >= nz) continue; const n = v * nx + u; if (!free[n] || prev[n] !== -2 || (dx && dz && (!free[j * nx + u] || !free[v * nx + i]))) continue; prev[n] = k; q.push(n); } }
      return { q, prev, pt: (k) => ({ x: cx(k % nx), z: cz(k / nx | 0) }), clear: (a, b) => { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 0.08); for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (bl.some(o => inside(o, x, z, -BODY * 0.95))) return false; } return true; } };
    };
    const walkTo = (tx, tz, then) => {
      const f = flood(); if (!f) return false;
      let k = f.q[0], best = 1e9; f.q.forEach(n => { const p = f.pt(n), q = Math.hypot(p.x - tx, p.z - tz); if (q < best) { best = q; k = n; } });
      const path = []; for (let n = k; n >= 0; n = f.prev[n]) path.unshift(f.pt(n));
      const out = []; let a = { x: Y.x, z: Y.z }, i = 0;
      while (i < path.length) { let j = path.length - 1; while (j > i && !f.clear(a, path[j])) j--; out.push(path[j]); a = path[j]; i = j + 1; }
      Y.path = out; Y.mode = 'walk'; Y.then = then || null; return true;
    };
    const blanket = (() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 14, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f2c879', roughness: 0.95 })); m.scale.set(1.05, 0.72, 1.2); m.visible = false; Y.w.add(m); return m; })();
    const getUp = () => {   // 앉거나 누웠다가 내려온다
      if (Y.mode !== 'act') return; const P = Y.act; Y.act = null; Y.whee = false; if (P && P.it.rock) P.body.rotation.x = 0; Y.mode = 'idle'; Y.next = 3 + Math.random() * 3; blanket.visible = false; stopTune();
      if (P) { Y.x = P.x + Math.sin(P.r) * (P.d / 2 + 0.25); Y.z = P.z + Math.cos(P.r) * (P.d / 2 + 0.25); Y.rot = P.r; }
      const f = flood(); if (f) { const p = f.pt(f.q[0]); if (blockers().some(b => inside(b, Y.x, Y.z, -BODY)) || Math.abs(Y.x) > g.home.w / 2 - BODY || Math.abs(Y.z) > g.home.d / 2 - BODY) { Y.x = p.x; Y.z = p.z; } }
      g.dirty = true;
    };
    const float = (ch, n = 1) => { for (let i = 0; i < n; i++) later(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emo(ch), transparent: true, depthTest: false, toneMapped: false })); const p = Y.w.position; s.position.set(p.x + (Math.random() - 0.5) * 0.5, p.y + 1.15, p.z); s.scale.setScalar(0.24); s.renderOrder = 9; s.userData.t = 0; scene.add(s); g.fx.push(s); }, i * 260); };
    const floatAt = (P, ch) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emo(ch), transparent: true, depthTest: false, toneMapped: false })), p = P.grp.position, f = P.it.kind === 'wall' ? 0.3 : 0; s.position.set(p.x + Math.sin(P.grp.rotation.y) * f + (Math.random() - 0.5) * 0.2, p.y + (P.it.kind === 'wall' ? -0.35 : P.h + 0.1), p.z + Math.cos(P.grp.rotation.y) * f); s.scale.setScalar(0.2); s.renderOrder = 9; s.userData.t = 0; scene.add(s); g.fx.push(s); };
    let tune = [];
    const stopTune = () => { tune.forEach(id => { clearTimeout(id); timers.delete(id); }); tune = []; };
    const play = (notes, beat) => { stopTune(); let t = 0; notes.forEach((n, i) => { tune.push(later(() => { audio.playXylophone(N[n[0]], 0.5); if (i % 3 === 0) float('🎵'); }, t)); t += beat * +n[1]; }); return t; };
    const happy = (sec = 2) => { Y.happy = sec; float('💖', 2); };

    // 가구를 콕: 켜고 끄는 것은 바로, 앉고 눕는 것은 유나가 걸어가서
    const useItem = (P) => {
      const a = P.it.act; if (!a || !Y.w.visible) return;
      if (a === 'lamp') { P.lit = !P.lit; audio.playFreq(P.lit ? 880 : 520, 'triangle', 0.08, 0.3); applyLight(); store(); return; }
      if (a === 'tv') { P.lit = !P.lit; showTv(P); audio.playFreq(P.lit ? 760 : 420, 'sine', 0.1, 0.3); store(); if (P.lit) happy(); return; }
      if (a === 'power' || a === 'robot') { P.lit = !P.lit; P.emoT = 0.2; audio.playFreq(P.lit ? 784 : 440, 'sine', 0.1, 0.3); if (P.lit) later(() => audio.playFreq(1046, 'sine', 0.12, 0.3), 110); if (a === 'robot') { select(null); if (!P.lit) reshadow(); } applyLight(); store(); return; }
      if (a === 'wash') { if (P.run > 0) return; P.run = 6; P.emoT = 0; audio.playBubblePop && audio.playBubblePop(); return; }
      if (a === 'micro') { if (P.run > 0) return; P.run = 3; P.lit = true; applyLight(); audio.playFreq(1200, 'square', 0.06, 0.12); later(() => [0, 260, 520].forEach(ms => later(() => audio.playXylophone(1568, 0.5), ms)), 3000); }
      if (a === 'bell') { [0, 260, 520].forEach(ms => later(() => audio.playXylophone(1318, 0.5), ms)); happy(); return; }
      if (a === 'duck') { audio.playFreq(980, 'square', 0.07, 0.16); later(() => audio.playFreq(760, 'square', 0.1, 0.16), 90); happy(); return; }
      if (Y.mode === 'act') getUp();
      const local = (x, z) => ({ x: P.x + Math.cos(P.r) * x + Math.sin(P.r) * z, z: P.z - Math.sin(P.r) * x + Math.cos(P.r) * z });
      const T = P.on ? g.items.find(o => o.uid === P.on) || P : P, f = a === 'slide' ? local(0, -P.d / 2 - 0.25) : P.on ? { x: P.x + Math.sin(T.r) * (T.d / 2 + 0.28), z: P.z + Math.cos(T.r) * (T.d / 2 + 0.28) } : local(0, P.d / 2 + 0.28);
      walkTo(f.x, f.z, () => {
        if (!g.items.includes(P)) return;
        if (a === 'happy') { Y.rot = Math.atan2(P.x - Y.x, P.z - Y.z); happy(2.4); say(VOICE.roomNice()); return; }
        if (a === 'fridge') { Y.rot = Math.atan2(P.x - Y.x, P.z - Y.z); P.openT = 2.6; audio.playPopSound(); later(() => { audio.playYum(); Y.happy = 1.6; float(['🍓', '🥛', '🍰', '🍎'][Math.random() * 4 | 0], 2); }, 900); return; }
        if (a === 'cook') { Y.rot = Math.atan2(P.x - Y.x, P.z - Y.z); [0, 400, 800].forEach(ms => later(() => { audio.playFreq(500 + ms * 0.3, 'triangle', 0.08, 0.25); floatAt(P, '🍳'); }, ms)); later(() => { audio.playYum(); happy(1.8); }, 1500); return; }
        if (a === 'micro') { Y.rot = Math.atan2(P.x - Y.x, P.z - Y.z); later(() => { audio.playYum(); happy(1.8); }, Math.max(0, P.run || 0) * 1000 + 500); return; }
        if (a === 'slide') { Y.mode = 'act'; Y.act = P; Y.kind = a; Y.until = 99; Y.st = 0; Y.fx0 = Y.x; Y.fz0 = Y.z; Y.rot = P.r; return; }
        if (a === 'yum') { Y.rot = Math.atan2(P.x - Y.x, P.z - Y.z); happy(2); audio.playYum(); return; }
        if (a === 'music') { Y.rot = Math.atan2(P.x - Y.x, P.z - Y.z) + Math.PI; Y.dance = play(DANCE, 230) / 1000; return; }
        Y.mode = 'act'; Y.act = P; Y.kind = a; Y.until = 9;
        if (a === 'sit') { const p = local(0, P.it.seat[1]); Y.x = p.x; Y.z = p.z; Y.h = P.it.seat[0]; Y.rot = P.r; say(VOICE.roomSit()); }
        if (a === 'piano') { const p = local(0, P.d / 2 - 0.15); Y.x = p.x; Y.z = p.z; Y.h = 0.35; Y.rot = P.r + Math.PI; Y.until = play(STAR, 380) / 1000 + 0.6; }
        if (a === 'sleep') { const p = local(0, -P.d / 2 + 1.24); Y.x = p.x; Y.z = p.z; Y.h = P.it.surf; Y.rot = P.r; blanket.visible = true; say(VOICE.roomSleep()); }
      });
      g.dirty = true;
    };

    // ── 가구 자리 ──
    const surfOf = (P) => (P.it.surf === true ? P.h : P.it.surf || 0);
    const kids = (P) => g.items.filter(c => c.on === P.uid);
    const place = (P) => {
      const h = g.home;
      if (P.it.kind === 'wall') { if (P.side === 'l') { P.grp.position.set(-h.w / 2 + 0.002, P.y, P.z); P.grp.rotation.y = Math.PI / 2; } else { P.grp.position.set(P.x, P.y, -h.d / 2 + 0.002); P.grp.rotation.y = 0; } }
      else { P.grp.position.set(P.x, P.y + (P.drop || 0), P.z); P.grp.rotation.y = P.r; }
      g.dirty = true;
    };
    const limit = (P, x, z) => { const h = g.home, b = { ...box(P), x, z }, ex = reach(b, [1, 0]), ez = reach(b, [0, 1]); return [ex * 2 > h.w ? 0 : clamp(x, -h.w / 2 + ex + 0.01, h.w / 2 - ex), ez * 2 > h.d ? 0 : clamp(z, -h.d / 2 + ez + 0.01, h.d / 2 - ez)]; };
    const fits = (P, x = P.x, z = P.z) => {
      const b = { ...box(P), x, z }, h = g.home;
      if (P.it.kind === 'wall') {
        const c = P.side === 'l' ? z : x, r = [c - P.w / 2, c + P.w / 2, P.y - P.h / 2, P.y + P.h / 2], len = P.side === 'l' ? h.d : h.w;
        if (r[0] < -len / 2 || r[1] > len / 2 || r[3] > h.h || r[2] < 0.1) return false;
        if (g.H.blocks[P.side].some(q => r[0] < q[1] && r[1] > q[0] && r[2] < q[3] && r[3] > q[2])) return false;
        return !g.items.some(o => { if (o === P || o.it.kind !== 'wall' || o.side !== P.side) return false; const k = P.side === 'l' ? o.z : o.x; return Math.abs(k - c) < (o.w + P.w) / 2 && Math.abs(o.y - P.y) < (o.h + P.h) / 2; });
      }
      if (reach(b, [1, 0]) * 2 > h.w || Math.abs(x) + reach(b, [1, 0]) > h.w / 2 + 0.02 || Math.abs(z) + reach(b, [0, 1]) > h.d / 2 + 0.02) return false;
      if (P.on) return !g.items.some(o => o !== P && o.on === P.on && overlap(b, box(o)));
      if (g.H.solids.some(s => overlap(b, s))) return false;
      if (P.it.kind === 'rug') return true;
      return !g.items.some(o => o !== P && o.on !== P.uid && !o.on && !(o.it.act === 'robot' && o.lit) && (o.it.kind === 'floor' || o.it.kind === 'top') && overlap(b, box(o)));
    };
    // 겹치면 가장 가까운 빈자리로 (없으면 false)
    const settle = (P) => {
      if (fits(P)) return true;
      if (P.it.kind === 'wall') {
        const h = g.home, L = (s) => (s === 'l' ? h.d : h.w), at = P.side === 'l' ? P.z : P.x, y0 = P.y, s0 = P.side; let best = null;
        ['b', 'l'].forEach(s => { P.side = s; for (let c = -L(s) / 2; c <= L(s) / 2; c += 0.1) for (let y = 0.9; y < h.h; y += 0.1) { P.x = P.z = c; P.y = y; if (fits(P)) { const q = (s === s0 ? Math.abs(c - at) : 4) + Math.abs(y - y0); if (!best || q < best.q) best = { q, s, c, y }; } } });
        if (!best) { P.side = s0; P.y = y0; return false; } P.side = best.s; P.y = best.y; P.x = P.z = best.c; return true;
      }
      const x0 = P.x, z0 = P.z;
      if (P.on) { const T = g.items.find(o => o.uid === P.on); for (let r = 0.05; r < 1.2; r += 0.06) for (let a = 0; a < 16; a++) { const x = x0 + Math.cos(a / 16 * TAU) * r, z = z0 + Math.sin(a / 16 * TAU) * r; if (T && inside(box(T), x, z, 0.05) && fits(P, x, z)) { P.x = x; P.z = z; return true; } } P.on = null; P.y = 0; }
      for (let r = 0; r < 13; r += 0.12) for (let a = 0; a < 20; a++) { const [x, z] = limit(P, x0 + Math.cos(a / 20 * TAU) * r, z0 + Math.sin(a / 20 * TAU) * r); if (fits(P, x, z)) { P.x = x; P.z = z; return true; } }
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
      const src = []; if (g.H && g.H.firePos) src.push({ p: g.H.firePos, i: n ? 3.4 : 1.2, c: '#ff9a4a' });
      g.items.forEach(P => { if (P.glow) { P.glow.emissiveIntensity = P.lit ? (P.it.act !== 'lamp' ? 1.6 : n ? 1.1 : 0.7) : 0; if (P.lit && P.it.act === 'lamp') src.push({ p: P.grp.position.clone().add(new THREE.Vector3(0, P.lightY, 0)), i: (n ? 4.2 : 1.1) * (P.it.kind === 'floor' ? 1.3 : 0.8), c: '#ffc987' }); } });
      const on = src.length > 0; lamps.forEach((l, i) => { l.visible = on; const q = src[i]; l.intensity = q ? q.i : 0; if (q) { l.position.copy(q.p); l.color.set(q.c); } }); g.dirty = true;
    };
    const showTv = (P) => { const m = P.screen.material; m.emissiveMap = tvPicture(); m.emissiveIntensity = P.lit ? 0.95 : 0; m.needsUpdate = true; g.dirty = true; };

    // ── 가구 넣기 ──
    const addItem = async (id, rec) => {
      const tok = g.token, m = await spawnItem(id); if (!alive || tok !== g.token) return null;
      const it = ITEM_BY_ID[id], P = { uid: rec ? rec.uid : `i${Date.now().toString(36)}${g.uid++}`, id, it, w: m.w, h: m.h, d: m.d, glow: m.glow, screen: m.screen, door: m.door, spin: m.spin, body: m.obj, lightY: m.lightY, x: 0, z: 0, y: 0, r: 0, on: null, side: null, ...(rec ? { x: rec.x, z: rec.z, y: rec.y || 0, r: rec.r || 0, on: rec.on, side: rec.side, lit: !!rec.lit } : {}) };
      P.grp = new THREE.Group(); P.grp.add(m.obj); if (it.kind === 'floor' || it.kind === 'top') { P.blob = makeBlob(m.w, m.d, it.kind === 'top' ? 0.35 : 0.5); P.blob.visible = !P.on; P.grp.add(P.blob); }
      if (it.act === 'robot') m.obj.traverse(o => { o.castShadow = false; });   // 돌아다녀서 그림자는 바닥 그늘만
      if (['wash', 'micro'].includes(it.act)) P.lit = false; P.grp.userData.P = P; g.items.push(P); scene.add(P.grp); if (P.screen) showTv(P); place(P); return P;
    };
    const findSpot = (P) => {   // 새로 산 가구의 첫 자리: 소품은 탁자 위, 큰 가구는 뒤쪽 벽, 나머지는 가운데
      const h = g.home, k = P.it.kind;
      if (k === 'wall') { P.side = 'b'; P.x = P.z = 0; P.y = 1.55; return settle(P); }
      if (k === 'top') {
        const wide = P.w > 0.7;
        for (const T of g.items.filter(o => o.it.surf && o.it.cat !== 'bed' && surfOf(o) < 1.1 && o.w > P.w * (wide ? 0.85 : 1.1))) for (const u of [0, -0.3, 0.3, -0.6, 0.6]) { P.on = T.uid; P.r = T.r; P.y = surfOf(T); P.x = T.x + Math.cos(T.r) * u * T.w / 2; P.z = T.z - Math.sin(T.r) * u * T.w / 2; if (fits(P)) return true; }
        P.on = null; P.y = 0; P.r = 0; P.x = 0; P.z = 0.3; return settle(P);
      }
      if (k === 'rug') { P.x = 0; P.z = 0.2; return settle(P); }
      if (!P.it.mid) for (const tall of P.h > 0.95 ? [1, 0] : [0]) {   // 키 큰 가구는 먼저 창을 가리지 않는 자리로
        const clear = (s, c) => !tall || !g.H.blocks[s].some(q => c - P.w / 2 < q[1] && c + P.w / 2 > q[0] && q[3] > 1.3);
        P.r = 0; for (let x = -h.w / 2 + P.w / 2 + 0.05; x < h.w / 2 - P.w / 2; x += 0.1) { P.x = x; P.z = -h.d / 2 + P.d / 2 + 0.03; if (clear('b', x) && fits(P)) return true; }
        P.r = Math.PI / 2; for (let z = -h.d / 2 + P.w / 2 + 0.05; z < h.d / 2 - 1.15 - P.w / 2; z += 0.1) { P.z = z; P.x = -h.w / 2 + P.d / 2 + 0.03; if (clear('l', z) && fits(P)) return true; }
        P.r = 0;
      }
      P.x = 0; P.z = 0.2; return settle(P);
    };
    const select = (P, mv = false) => { g.sel = P; g.mv = mv && P ? P : null; setUi(u => ({ ...u, sel: P ? { mv, uid: P.uid, name: P.it.name, turn: P.it.kind !== 'wall' && P.id !== 'rugRound' } : null })); g.dirty = true; };
    const removeItem = (P) => {
      if (Y.act === P) getUp();
      kids(P).forEach(c => { c.on = null; c.y = 0; if (c.blob) c.blob.visible = true; });
      scene.remove(P.grp); if (P.glow) P.glow.dispose(); if (P.screen) P.screen.material.dispose(); if (P.blob) P.blob.geometry.dispose();
      const left = g.items.filter(c => c !== P); const fell = g.items.filter(c => c !== P && !c.on && c.it.kind === 'top'); g.items = left; fell.forEach(c => { settle(c); place(c); });
    };
    const popIn = (P) => { P.dropV = 0; P.drop = 0.5; };

    // ── 집 불러오기 ──
    const openHome = async (id) => {
      const tok = ++g.token; if (Y.mode === 'act') { Y.act = null; Y.mode = 'idle'; blanket.visible = false; } stopTune();
      select(null); setUi(u => ({ ...u, busy: true }));
      g.items.forEach(P => { scene.remove(P.grp); if (P.blob) P.blob.geometry.dispose(); }); g.items = [];
      if (g.H) { scene.remove(g.H.root); g.H.dispose(); g.H = null; }
      const home = HOME_BY_ID[id], lay = S.current.layouts[id]; g.home = home;
      const H = await buildHome(home); if (!alive || tok !== g.token) { H.dispose(); return; }
      g.H = H; scene.add(H.root);
      await Promise.all([H.setSkin('wall', lay.wall), H.setSkin('floor', lay.floor), ...lay.items.map(r => addItem(r.id, r).catch(() => null))]);
      if (!alive || tok !== g.token) return;
      g.items.forEach(P => { if (P.on && !g.items.some(o => o.uid === P.on)) { P.on = null; P.y = 0; if (P.blob) P.blob.visible = true; settle(P); place(P); } });
      const R = Math.max(home.w, home.d); sun.position.set(-7.2, 7.4, -5.6); sun.target.position.set(0, 0, 0); Object.assign(sun.shadow.camera, { left: -R * 0.85, right: R * 0.85, top: R * 0.8, bottom: -R * 0.8, near: 1, far: 26 }); sun.shadow.camera.updateProjectionMatrix();
      Y.x = 0.3; Y.z = home.d * 0.28; Y.mode = 'idle'; const f = flood(); if (f) { const p = f.pt(f.q[0]); Y.x = p.x; Y.z = p.z; } Y.w.visible = Y.blob.visible = true;
      g.zoom = 1; g.near = false; g.px = g.pz = 0; fitCam(); applyLight(); reshadow(); setUi(u => ({ ...u, busy: false, near: false }));
    };

    // ── 카메라 ──
    const look = new THREE.Vector3(), tmp = new THREE.Vector3();
    const aim = (dist) => { const h = g.home; look.set(g.px, (h ? h.h * 0.2 : 1) * (g.near ? 0.7 : 1), g.pz); camera.position.set(look.x + Math.sin(g.yaw) * Math.cos(g.pitch) * dist, look.y + Math.sin(g.pitch) * dist, look.z + Math.cos(g.yaw) * Math.cos(g.pitch) * dist); camera.lookAt(look); camera.updateMatrixWorld(); };
    const fitCam = () => {   // 방 전체가 딱 들어오는 거리
      if (!g.home) return; const { w, d, h } = g.home, pts = [[-1, -1, 0], [1, -1, 0], [-1, 1, 0], [1, 1, 0], [-1, -1, 1], [1, -1, 1], [-1, 1, 1]].map(([x, z, y]) => new THREE.Vector3(x * w / 2, y * h, z * d / 2));
      const { yaw, pitch, px, pz } = g; g.px = g.pz = 0; g.yaw = 44 * DEG; g.pitch = 30 * DEG; let lo = 3, hi = 40;
      for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; aim(m); const ok = pts.every(p => { tmp.copy(p).project(camera); return Math.abs(tmp.x) < 0.95 && Math.abs(tmp.y) < 0.9; }); if (ok) hi = m; else lo = m; }
      g.yaw = yaw; g.pitch = pitch; g.dist = hi * (g.home.see || 1); g.px = px; g.pz = pz; g.dirty = true;
    };
    const nearZoom = () => clamp(7.4 / g.dist * g.zoom, 0.2, 1);   // 유나 둘레 3m 쯤이 보이는 거리
    let dprI = 0;
    const resize = () => { const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPRS[dprI])); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fitCam(); };
    const ro = new ResizeObserver(resize); ro.observe(wrap); resize();

    // ── 터치 ──
    const ray = new THREE.Raycaster(), ptrs = new Map(), plane = new THREE.Plane(), hit = new THREE.Vector3(); let act = null;
    const aimRay = (e) => { const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); };
    const floorAt = (y = 0) => { plane.setComponents(0, 1, 0, -y); return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null; };
    const wallAt = (P) => {
      const h = g.home, c = [];
      plane.setComponents(0, 0, 1, h.d / 2); if (ray.ray.intersectPlane(plane, hit) && hit.x > -h.w / 2) c.push({ side: 'b', c: hit.x, y: hit.y, t: hit.distanceTo(camera.position) });
      plane.setComponents(1, 0, 0, h.w / 2); if (ray.ray.intersectPlane(plane, hit) && hit.z > -h.d / 2) c.push({ side: 'l', c: hit.z, y: hit.y, t: hit.distanceTo(camera.position) });
      if (!c.length) return null; const q = c.sort((a, b) => a.t - b.t)[0], L = q.side === 'l' ? h.d : h.w; q.c = clamp(q.c, -L / 2 + P.w / 2 + 0.03, L / 2 - P.w / 2 - 0.03); q.y = clamp(q.y, P.h / 2 + 0.2, h.h - P.h / 2 - 0.05); return q;
    };
    const itemAt = () => { const hs = ray.intersectObjects(g.items.map(P => P.grp), true); for (const q of hs) { let o = q.object; if (g.items.some(P => P.blob === o)) continue; while (o && !o.userData.P) o = o.parent; if (o) return { P: o.userData.P, y: q.point.y }; } return null; };
    const onDown = (e) => {
      if (!g.H) return; e.preventDefault(); g.lastTouch = performance.now(); try { cv.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) { if (act && act.moved && act.P) drop(act.P); const [a, b] = [...ptrs.values()]; act = { pinch: Math.hypot(a.x - b.x, a.y - b.y), zoom: g.zoom }; return; }
      if (ptrs.size > 2) return;
      // 그냥 만지면 고르기만 하고, '옮기기'를 누른 가구만 끌린다 (손이 스쳐서 가구가 밀리지 않게)
      aimRay(e); let h = itemAt(); const tapP = h ? h.P : null; if (h && h.P !== g.mv) h = null; act = { tapP, x: e.clientX, y: e.clientY, P: h ? h.P : null, moved: false, yaw: g.yaw, pitch: g.pitch };
      if (h && h.P.it.kind !== 'wall') { act.gy = h.P.it.kind === 'top' && h.P.on ? h.P.y : Math.min(h.y, 0.9); const p = floorAt(act.gy); if (p) { act.ox = h.P.x - p.x; act.oz = h.P.z - p.z; } }
    };
    const onMove = (e) => {
      if (!ptrs.has(e.pointerId) || !act) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); g.lastTouch = performance.now();
      if (act.pinch) { if (ptrs.size < 2) return; const [a, b] = [...ptrs.values()]; g.zoom = clamp(act.zoom * act.pinch / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), 0.4, 1.15); g.dirty = true; return; }
      const dx = e.clientX - act.x, dy = e.clientY - act.y; if (!act.moved && Math.hypot(dx, dy) < 9) return;
      const P = act.P;
      if (!P) { act.moved = true; g.yaw = clamp(act.yaw - dx * 0.0045, 8 * DEG, 82 * DEG); g.pitch = clamp(act.pitch + dy * 0.0035, 12 * DEG, 68 * DEG); g.dirty = true; return; }
      if (!act.moved) { act.moved = true; act.from = { x: P.x, z: P.z, y: P.y, on: P.on, side: P.side, r: P.r }; if (Y.act === P || kids(P).includes(Y.act)) getUp(); holdKids(P); P.grp.traverse(o => { if (o.isMesh && o.castShadow) { o.userData.cs = true; o.castShadow = false; } }); reshadow(); audio.playPopSound(); }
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
      if (Y.mode !== 'act') { const f = flood(); if (f && blockers().some(b => inside(b, Y.x, Y.z, -0.02))) { const p = f.pt(f.q[0]); Y.x = p.x; Y.z = p.z; } Y.mode = 'idle'; Y.path = []; Y.next = 1.5; }
    };
    const onUp = (e) => {
      if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); if (!act) return;
      if (act.pinch) { if (!ptrs.size) act = null; return; }
      const a = act; if (a.P && a.moved) drop(a.P); act = null; if (a.moved || e.type === 'pointercancel') return;
      if (a.P) return;   // 옮기는 중인 가구를 콕 누른 것
      if (a.tapP) { audio.playFreq(660, 'sine', 0.07, 0.25); select(a.tapP); useItem(a.tapP); }
      else { select(null); aimRay(e); const p = floorAt(0), h = g.home; if (p && Math.abs(p.x) < h.w / 2 && Math.abs(p.z) < h.d / 2) { if (Y.mode === 'act') getUp(); walkTo(p.x, p.z); } }
    };
    const onWheel = (e) => { e.preventDefault(); g.zoom = clamp(g.zoom * (1 + e.deltaY * 0.0009), 0.42, 1.1); g.dirty = true; g.lastTouch = performance.now(); };
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp); cv.addEventListener('wheel', onWheel, { passive: false });

    // ── 매 프레임 ──
    const pose = (dt, t) => {
      const y = Y.y, set = (l0, l1, a0, a1, z0 = -0.12, z1 = 0.12) => { y.legs[0].p.rotation.x = l0; y.legs[1].p.rotation.x = l1; y.arms[0].rotation.set(a0, 0, z0); y.arms[1].rotation.set(a1, 0, z1); };
      let h = 0; y.root.rotation.x = 0; y.root.position.set(0, 0, 0); y.head.rotation.set(0, 0, Math.sin(t * 1.5) * 0.03);
      if (Y.happy > 0) Y.happy -= dt; if (Y.dance > 0) { Y.dance -= dt; if (Y.dance <= 0) happy(1.5); }
      if (Y.mode === 'walk') {
        const p = Y.path[0];
        if (!p) { Y.mode = 'idle'; Y.next = 3 + Math.random() * 4; const f = Y.then; Y.then = null; if (f) f(); }
        else { const dx = p.x - Y.x, dz = p.z - Y.z, L = Math.hypot(dx, dz), st = 0.95 * dt; if (L <= st) { Y.x = p.x; Y.z = p.z; Y.path.shift(); } else { Y.x += dx / L * st; Y.z += dz / L * st; let q = Math.atan2(dx, dz) - Y.rot; q = Math.atan2(Math.sin(q), Math.cos(q)); Y.rot += q * Math.min(1, dt * 9); } }
        Y.phase += dt * 9; const s = Math.sin(Y.phase); set(s * 0.65, -s * 0.65, -s * 0.55, s * 0.55); h = Math.abs(s) * 0.025;
      } else if (Y.mode === 'act') {
        Y.until -= dt;
        if (Y.kind === 'sleep') { y.root.rotation.x = -Math.PI / 2; h = Y.h + 0.17; set(0, 0, 0, 0); y.body.scale.y = 1; blanket.position.set(0, -0.12, -0.28); blanket.scale.y = 0.72 + Math.sin(t * 1.6) * 0.03; Y.z3 = (Y.z3 || 0) - dt; if (Y.z3 <= 0) { Y.z3 = 1.7; float('💤'); } }
        else if (Y.kind === 'slide') {
          Y.st += dt; const P = Y.act, q = Y.st, D = P.d / 2, top = 0.74, mix = (a, b, k) => a + (b - a) * clamp(k, 0, 1); let z;
          if (q < 1.6) { z = mix(-D - 0.1, -D + 0.42, q / 1.6); h = mix(0, top, q / 1.6); const s = Math.sin(q * 11); set(-0.6 - s * 0.5, -0.6 + s * 0.5, -1.4 + s * 0.4, -1.4 - s * 0.4); }
          else if (q < 2.1) { z = -D + 0.5; h = top - 0.22; set(-1.4, -1.4, -0.4, -0.4); if (!Y.whee) { Y.whee = true; audio.playFreq(700, 'sine', 0.5, 0.2); } }
          else { const k = clamp((q - 2.1) / 0.75, 0, 1), u = k * k; z = mix(-D + 0.55, D - 0.1, u); h = (top - 0.12) * (1 - Math.pow(u, 0.8)) - 0.12; set(-1.5, -1.5, 0, 0, -2.5, 2.5); if (k >= 1) { Y.whee = false; getUp(); happy(1.4); audio.playPopSound(); } }
          if (Y.mode === 'act') { Y.x = P.x + Math.sin(P.r) * z; Y.z = P.z + Math.cos(P.r) * z; }
        }
        else if (Y.act.it.rock) { const P = Y.act, a = Math.sin(t * 3.4) * 0.16; P.body.rotation.x = a; y.root.rotation.x = a; const o = Math.sin(a) * Y.h, z = P.it.seat[1] + o; Y.x = P.x + Math.sin(P.r) * z; Y.z = P.z + Math.cos(P.r) * z; h = Y.h - 0.3; set(-0.9, -0.9, -1.2, -1.2, 0.1, -0.1); if (Math.random() < dt * 0.6) float('🎵'); }
        else { h = Y.h - 0.3; const k = Y.kind === 'piano' ? Math.sin(t * 9) * 0.12 : 0, sw = Y.kind === 'piano' ? 0 : Math.sin(t * 2.6) * 0.14; set(-1.4 + sw, -1.4 - sw, Y.kind === 'piano' ? -1.15 + k : -0.35, Y.kind === 'piano' ? -1.15 - k : -0.35); }
        if (Y.until <= 0) getUp();
      } else {
        if (Y.dance > 0) { const s = Math.sin(t * 8); set(s * 0.3, -s * 0.3, 0, 0, -1.6 - s * 0.7, 1.6 - s * 0.7); h = Math.abs(s) * 0.06; Y.rot += Math.sin(t * 4) * dt * 1.6; }
        else if (Y.happy > 0) { set(0, 0, 0, 0, -2.5 - Math.sin(t * 12) * 0.25, 2.5 + Math.sin(t * 12) * 0.25); h = Math.abs(Math.sin(t * 7)) * 0.1; }
        else { set(0, 0, 0, 0); y.body.scale.y = 1 + Math.sin(t * 2) * 0.008; Y.next -= dt; if (Y.next <= 0 && !(act && act.moved)) { Y.next = 6; const q = g.home; walkTo((Math.random() - 0.5) * q.w * 0.85, (Math.random() - 0.3) * q.d * 0.7); } }
      }
      Y.w.position.set(Y.x, h, Y.z); Y.w.rotation.y = Y.rot; Y.blob.position.set(Y.x, 0.006, Y.z); Y.blob.visible = Y.mode !== 'act';
    };
    // 돌아가는 가전: 선풍기 날개 · 세탁기 · 냉장고 문 · 로봇 청소기
    const live = (P, dt) => {
      if (P.run > 0) { P.run -= dt; if (P.run <= 0) { if (P.it.act === 'micro') { P.lit = false; applyLight(); } else { [0, 200, 400].forEach((ms, i) => later(() => audio.playXylophone([784, 988, 1174][i], 0.5), ms)); floatAt(P, '✨'); } } }
      if (P.spin && (P.lit || P.run > 0)) P.spin.rotation.z -= dt * (P.it.act === 'wash' ? 7 : 11);
      if (P.door) { P.openT = Math.max(0, (P.openT || 0) - dt); const a = P.openT > 0.4 ? -1.75 : 0; P.door.rotation.y += (a - P.door.rotation.y) * Math.min(1, dt * 7); }
      if ((P.lit && P.it.emo) || (P.run > 0 && P.it.act === 'wash')) { P.emoT = (P.emoT || 0) - dt; if (P.emoT <= 0) { P.emoT = P.it.act === 'wash' ? 0.8 : 3.2; floatAt(P, P.it.emo || '🫧'); } }
      if (P.it.act === 'robot' && P.lit && !(act && act.P === P)) {
        if (P.turnTo != null) { const q = P.turnTo - P.r, m = dt * 2.6; P.r += Math.abs(q) < m ? q : Math.sign(q) * m; if (Math.abs(q) < m) P.turnTo = null; }
        else { const x = P.x + Math.sin(P.r) * dt * 0.42, z = P.z + Math.cos(P.r) * dt * 0.42, near = Math.hypot(Y.x - x, Y.z - z) < 0.36 && Y.mode !== 'act'; if (!near && fits(P, x, z)) { P.x = x; P.z = z; } else P.turnTo = P.r + (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 1.5); }
        place(P);
      }
    };
    let last = performance.now(), acc = 0, slow = 0, t = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop); const gap = now - last;
      if (panelRef.current || !g.H || !g.home) { last = now; return; }   // 창이 열려 있으면 쉰다
      const hot = g.dirty || act || g.fx.length || g.items.some(P => P.drop), idle = now - g.lastTouch > 25000;
      if (!hot && gap < (idle && Y.mode !== 'walk' ? 62 : 30)) return;
      last = now; const dt = Math.min(0.07, gap / 1000); t += dt; acc += dt;
      pose(dt, t);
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
      { const f = g.near ? Y : { x: 0, z: 0 }, k = 1 - Math.exp(-dt * 3.5), z = g.near ? nearZoom() : g.zoom; g.px += (f.x - g.px) * k; g.pz += (f.z - g.pz) * k; g.zz += (z - g.zz) * (act ? 1 : k * 1.6); }
      aim(g.dist * g.zz); renderer.render(scene, camera); g.dirty = false;
      // 끌거나 돌려 보는 중에 계속 느리면 해상도를 한 단계 낮춘다
      if (hot) { slow = gap > 34 ? slow + dt : Math.max(0, slow - dt); if (slow > 1.5 && dprI < DPRS.length - 1) { dprI++; slow = 0; resize(); } }
    };
    raf = requestAnimationFrame(loop);

    E.current = {
      g, Y, renderer, scene, camera,
      openHome,
      night: () => { g.night = !g.night; applyLight(); reshadow(); audio.playFreq(g.night ? 392 : 660, 'sine', 0.18, 0.3); if (g.night && !g.items.some(P => P.lit && P.glow)) say(VOICE.roomNight()); setUi(u => ({ ...u, night: g.night })); },
      add: async (id) => { const P = await addItem(id); if (!P) return false; if (!findSpot(P)) { removeItem(P); return false; } if (P.blob) P.blob.visible = !P.on; popIn(P); place(P); select(P, true); reshadow(); store(); happy(1.6); return true; },
      turn: () => { const P = g.sel; if (!P) return; if (Y.act === P) getUp(); holdKids(P); const from = { x: P.x, z: P.z, r: P.r, on: P.on, y: P.y }; P.r = (P.r + Math.PI / 4) % TAU; const [x, z] = limit(P, P.x, P.z); if (!P.on) { P.x = x; P.z = z; } if (!settle(P)) Object.assign(P, from); if (P.blob) P.blob.visible = !P.on; place(P); moveKids(P); audio.playFreq(740, 'triangle', 0.08, 0.3); if (P.glow) applyLight(); reshadow(); store(); },
      stash: () => { const P = g.sel; if (!P) return; removeItem(P); S.current.stash.push(P.id); select(null); applyLight(); reshadow(); store(); saveRoom(S.current); audio.playPopSound(); say(VOICE.roomStash()); sync(); },
      near: () => { g.near = !g.near; g.zoom = 1; g.dirty = true; g.lastTouch = performance.now(); audio.playPopSound(); setUi(u => ({ ...u, near: g.near })); },
      move: () => { const P = g.sel; if (!P) return; select(P, true); audio.playPopSound(); say(VOICE.roomMoveMode()); },
      done: () => select(null),
      skin: async (part, id) => { S.current.layouts[g.home.id][part] = id; saveRoom(S.current); if (g.H) await g.H.setSkin(part, id); g.dirty = true; happy(1.6); },
      wake: () => { g.dirty = true; g.lastTouch = performance.now(); }
    };
    if (import.meta.env.DEV) window.__room = E.current;
    if (S.current.cur) openHome(S.current.cur); else { setUi(u => ({ ...u, busy: false })); say(VOICE.roomHello()); }
    const hidden = () => { g.dirty = true; last = performance.now(); }; document.addEventListener('visibilitychange', hidden);
    return () => {
      alive = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout); ro.disconnect(); document.removeEventListener('visibilitychange', hidden);
      cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onUp); cv.removeEventListener('wheel', onWheel);
      if (g.H) g.H.dispose(); env.dispose(); renderer.dispose(); E.current = null;
    };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── 사고팔기 ──
  const poor = (price) => { audio.playFreq(220, 'triangle', 0.18, 0.35); say(VOICE.roomNeedMoney()); tell(`${fmtWon(price + RESERVE - shopMoney())} 더 모으면 살 수 있어요 (시장 볼 돈 ${fmtWon(RESERVE)}은 남겨 둬요)`); };
  const moveIn = (id) => { S.current.cur = id; saveRoom(S.current); setPanel(null); sync(); E.current.openHome(id); };
  // 콕 누르면 바로 사지 않고 큰 그림과 '사기' 버튼을 보여 준다
  const ask = (kind, it) => { audio.playPopSound(); say(VOICE.roomAsk()); setWant({ kind, it }); };
  const noBuy = () => { audio.playFreq(440, 'sine', 0.08, 0.25); setWant(null); };
  const doBuy = () => { const { kind, it } = want; setWant(null); if (kind === 'home') buyHome(it); else if (kind === 'skin') useSkin(it); else putItem(it.id, 'buy'); };
  const buyHome = (h) => {
    if (!canPay(h.price)) { poor(h.price); return; } if (!pay(h.price)) return;
    const first = !S.current.homes.length; S.current.homes.push(h.id); S.current.layouts[h.id] = freshLayout(h.id);
    if (first) S.current.stash.push(GIFT_ITEM);
    audio.playFanfare(); say(VOICE.roomBuyHome(h)); moveIn(h.id);
    if (first) tell('이사 선물로 구름 침대를 보관함에 넣어 뒀어요');
  };
  const full = () => E.current.g.items.length >= HOME_BY_ID[S.current.cur].max && (tell('방이 꽉 찼어요. 안 쓰는 가구를 보관함에 넣어 주세요'), true);
  const busyRef = useRef(false);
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
    if (from === 'buy') { pay(it.price); audio.playYum(); say(VOICE.roomBuy(it)); }
    else { const s = S.current.stash; s.splice(s.indexOf(id), 1); saveRoom(S.current); }
    sync();
  };
  const useSkin = (s) => {
    const own = S.current.skins.includes(s.id) || HOME_BY_ID[S.current.cur][s.part] === s.id;
    if (!own) { if (!canPay(s.price)) { poor(s.price); return; } pay(s.price); S.current.skins.push(s.id); saveRoom(S.current); }
    setPanel(null); audio.playYum(); say(VOICE.roomSkin()); E.current.skin(s.part, s.id); sync();
  };
  const open = (p) => { audio.playPopSound(); if (p === 'estate') say(VOICE.roomHello()); setWant(null); setPanel(p); if (E.current) E.current.done(); };
  const close = () => { audio.playFreq(440, 'sine', 0.08, 0.25); setPanel(null); if (E.current) E.current.wake(); };

  const s = S.current, home = ui.cur ? HOME_BY_ID[ui.cur] : null, lay = ui.cur ? s.layouts[ui.cur] : null;
  const count = (id) => s.stash.filter(x => x === id).length;
  return (
    <div className="room">
      <div className="room-bar">
        <button className="room-btn" onClick={onClose}><img src="/icons/shop.png" alt="" />유나마트</button>
        <h2 className="room-title">{home ? `유나의 ${home.name}` : '유나의 방'}</h2>
        {home && <>
          <button className="room-btn" onClick={() => E.current && E.current.night()}><img src={ui.night ? '/icons/shadow.png' : '/icons/story.png'} alt="" />{ui.night ? '낮으로' : '밤으로'}</button>
          <button className="room-btn" onClick={() => open('stash')}><img src="/room/thumb/ui_box.png" alt="" />보관함{ui.stash ? ` ${ui.stash}` : ''}</button>
          <button className="room-btn is-main" onClick={() => open('store')}><img src="/room/thumb/ui_chair.png" alt="" />가구점</button>
        </>}
        <button className="room-btn" onClick={() => open('estate')}><img src="/icons/adventure.png" alt="" />부동산</button>
        <div className="room-money"><img src="/room/thumb/ui_money.png" alt="가진 돈" />{fmtWon(ui.money)}</div>
      </div>

      <div className="room-view" ref={wrapRef}>
        <canvas ref={canvasRef} />
        {ui.busy && home && <div className="room-load">집에 불을 켜는 중이에요</div>}
        {home && !panel && !ui.busy && <button className="room-near" onClick={() => E.current.near()}>{ui.near ? '집 전체 보기' : '유나 가까이 보기'}</button>}
        {ui.sel && !panel && <div className="room-tools">
          <span>{ui.sel.mv ? '손으로 끌어서 옮겨요' : ui.sel.name}</span>
          {!ui.sel.mv && <button className="is-move" onClick={() => E.current.move()}>옮기기</button>}
          {ui.sel.turn && <button onClick={() => E.current.turn()}>돌리기</button>}
          <button onClick={() => E.current.stash()}>보관함에 넣기</button>
          <button className="is-main" onClick={() => E.current.done()}>다 됐어요</button>
        </div>}
        {toast && <div className="room-toast" role="status">{toast}</div>}

        {panel === 'estate' && <div className="room-panel">
          <div className="room-panel-head"><h3>부동산</h3><p>유나마트에서 번 돈으로 작은 집부터 차례로 살 수 있어요.</p>{home && <button className="room-x" onClick={close}>닫기</button>}</div>
          <div className="room-homes">
            {HOMES.map((h, i) => {
              const own = s.homes.includes(h.id), here = h.id === ui.cur, lock = !own && i > 0 && !s.homes.includes(HOMES[i - 1].id), can = canPay(h.price, ui.money);
              return <div key={h.id} className={`room-home${lock ? ' is-lock' : ''}${here ? ' is-here' : ''}`}>
                <img src={`/room/thumb/home_${h.id}.jpg`} alt="" />
                <div><strong>{h.name}</strong><em>{h.size}</em><span>{h.desc}</span></div>
                {here ? <button disabled>지금 사는 집</button>
                  : own ? <button className="is-go" onClick={() => { say(VOICE.roomMove()); moveIn(h.id); }}>이사 가기</button>
                    : lock ? <button onClick={() => { audio.playFreq(260, 'triangle', 0.14, 0.3); say(VOICE.roomOrder(HOMES[i - 1])); }}>{HOMES[i - 1].name} 다음에</button>
                      : <button className={can ? 'is-buy' : 'is-poor'} onClick={() => ask('home', h)}>{fmtWon(h.price)}</button>}
              </div>;
            })}
          </div>
          {!home && <button className="room-back" onClick={onClose}>유나마트에서 돈 벌기</button>}
        </div>}

        {panel === 'store' && lay && <div className="room-panel">
          <div className="room-panel-head"><h3>가구점</h3>
            <div className="room-cats">{ROOM_CATS.map(([id, l, pic]) => <button key={id} className={cat === id ? 'is-on' : ''} onClick={() => { setCat(id); audio.playFreq(620, 'sine', 0.06, 0.2); }}>
              {pic ? <img src={`/room/thumb/${pic}.jpg`} alt="" /> : <i style={{ backgroundImage: `url(${skinPic(SKIN_BY_ID.cloud)})` }} />}<span>{l}</span></button>)}</div>
            <button className="room-x" onClick={close}>닫기</button></div>
          <div className="room-goods" key={cat}>
            {cat !== 'skin' ? ROOM_ITEMS.filter(i => i.cat === cat).map(i => <button key={i.id} onClick={() => ask('item', i)}>
              <img src={`/room/thumb/${i.id}.jpg`} alt="" loading="lazy" /><strong>{i.name}</strong><em className={canPay(i.price, ui.money) ? '' : 'is-poor'}>{fmtWon(i.price)}</em></button>)
              : SKINS.map(k => {
                const on = lay[k.part] === k.id, own = s.skins.includes(k.id) || home[k.part] === k.id;
                return <button key={k.id} onClick={() => !on && (own ? useSkin(k) : ask('skin', k))}>
                  <i style={k.tex || k.art ? { backgroundImage: `url(${skinPic(k)})`, filter: `brightness(${k.bright || 1})` } : { background: k.color }} /><strong>{k.name}</strong><em className={on || own || canPay(k.price, ui.money) ? '' : 'is-poor'}>{on ? '쓰는 중' : own ? '바꾸기' : fmtWon(k.price)}</em></button>;
              })}
          </div>
        </div>}

        {want && <div className="room-ask" onClick={noBuy}>
          <div role="dialog" aria-label={`${want.it.name} 사기`} onClick={(e) => e.stopPropagation()}>
            {want.kind === 'skin' ? <i style={want.it.tex || want.it.art ? { backgroundImage: `url(${skinPic(want.it)})`, filter: `brightness(${want.it.bright || 1})` } : { background: want.it.color }} />
              : <img src={`/room/thumb/${want.kind === 'home' ? 'home_' : ''}${want.it.id}.jpg`} alt="" />}
            <h3>{want.it.name}</h3>
            <p><img src="/room/thumb/ui_money.png" alt="" />{fmtWon(want.it.price)}</p>
            <div>
              <button onClick={noBuy}>안 살래요</button>
              <button className={canPay(want.it.price, ui.money) ? 'is-buy' : 'is-poor'} onClick={doBuy}>{canPay(want.it.price, ui.money) ? '사기' : '돈이 모자라요'}</button>
            </div>
          </div>
        </div>}

        {panel === 'stash' && <div className="room-panel">
          <div className="room-panel-head"><h3>보관함</h3><p>{s.stash.length ? '누르면 방에 놓아요' : '비어 있어요. 방에서 가구를 고르고 ‘보관함에 넣기’를 누르면 여기 들어와요.'}</p><button className="room-x" onClick={close}>닫기</button></div>
          <div className="room-goods">{[...new Set(s.stash)].map(id => <button key={id} onClick={() => putItem(id, 'stash')}><img src={`/room/thumb/${id}.jpg`} alt="" /><strong>{ITEM_BY_ID[id].name}</strong><em>{count(id)}개</em></button>)}</div>
        </div>}
      </div>
    </div>
  );
}
