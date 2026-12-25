// 🏫 유나의 모험 · 어린이집 교실 (three.js, AdventureGame 이 등원하면 단지 화면 위에 띄운다)
//  - 같은 반 친구 7명(남: 현근 · 현빈 · 준우, 여: 사랑 · 지유 · 소율 · 예원)이 장난감 사이를 오가며 논다. 머리 위에 이름표
//  - 바닥을 누르면 유나가 걸어가고, 장난감을 누르면 그 앞에 앉은 뒤 장난감 놀이 화면(DaycareToys)이 떠서 직접 논다: 블록 쌓기 · 자동차 길 · 소꿉 부엌 · 실로폰 · 곰 인형 · 공 차기
//  - 친구를 누르면 이름을 부르며 인사하고, 잠깐 유나를 따라다니며 같이 논다. 선생님을 누르면 인사
//  - 왼쪽 벽 초록 뒷문으로 나가면 바깥 놀이터(미끄럼틀 · 그네 · 오리 흔들말)와 텃밭(방울토마토 따기 · 물 주기). 친구들도 같이 나간다
//  - 음성은 AdventureGame 의 say(VOICE...) 를 그대로 쓴다 (미리 만든 InJoon 음성)
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import DaycareToys from './DaycareToys.jsx';

const JUA = "'Paperlogy', 'Gowun Dodum', sans-serif";

const DAYCARE_FRIENDS = [
  { id: 'hyeongeun', name: '현근', boy: true, top: '#4dabf7', bottom: '#343a40', hair: '#2b1d16' },
  { id: 'hyeonbin', name: '현빈', boy: true, top: '#69db7c', bottom: '#1c7ed6', hair: '#3b2a20' },
  { id: 'junwoo', name: '준우', boy: true, top: '#ff922b', bottom: '#495057', hair: '#1f1a17' },
  { id: 'sarang', name: '사랑', top: '#f783ac', style: 'pigtails', hair: '#3b2a20', ribbon: '#ffd43b' },
  { id: 'jiyu', name: '지유', top: '#b197fc', style: 'bob', hair: '#2b1d16', ribbon: '#ff8787' },
  { id: 'soyul', name: '소율', top: '#63e6be', style: 'long', hair: '#4a3426', ribbon: '#ffffff' },
  { id: 'yewon', name: '예원', top: '#ffa8a8', style: 'ponytail', hair: '#2b1d16', ribbon: '#74c0fc' },
];

const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const mk = (parent, geo, mat, x, y, z, o = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (o.s) m.scale.set(...o.s); if (o.r) m.rotation.set(...o.r);
  m.castShadow = o.cast !== false; m.receiveShadow = !!o.recv; parent.add(m); return m;
};

// 아이 (유나와 같은 체형): 여자아이는 원피스 + 머리 모양, 남자아이는 티셔츠 + 바지 + 짧은 머리
function makeKid(f) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = L('#ffe0c7'), hair = L(f.hair || '#3b2a20'), top = L(f.top), sock = L('#ffffff');
  const legs = [-1, 1].map(k => {
    const p = new THREE.Group(); p.position.set(k * 0.07, 0.32, 0); body.add(p);
    mk(p, new THREE.CylinderGeometry(0.045, 0.04, 0.28, 10), f.boy ? L(f.bottom) : skin, 0, -0.14, 0);
    mk(p, new THREE.SphereGeometry(0.06, 12, 8), f.boy ? L('#495057') : sock, 0, -0.29, 0.025, { s: [1, 0.6, 1.45] });
    return p;
  });
  if (f.boy) {
    mk(body, new THREE.CylinderGeometry(0.11, 0.13, 0.12, 14), L(f.bottom), 0, 0.33, 0);   // 반바지 허리
    mk(body, new THREE.CylinderGeometry(0.12, 0.14, 0.3, 14), top, 0, 0.5, 0);
    mk(body, new THREE.SphereGeometry(0.12, 12, 8), top, 0, 0.64, 0, { s: [1.1, 0.55, 1] });
  } else {
    mk(body, new THREE.CylinderGeometry(0.1, 0.2, 0.36, 16), top, 0, 0.47, 0);
    mk(body, new THREE.SphereGeometry(0.1, 12, 8), top, 0, 0.64, 0, { s: [1.15, 0.6, 1] });
  }
  const arms = [-1, 1].map(k => {
    const p = new THREE.Group(); p.position.set(k * 0.135, 0.62, 0); body.add(p);
    mk(p, new THREE.CylinderGeometry(0.036, 0.032, 0.14, 8), top, 0, -0.05, 0);
    mk(p, new THREE.CylinderGeometry(0.032, 0.03, 0.16, 8), skin, 0, -0.18, 0);
    mk(p, new THREE.SphereGeometry(0.04, 10, 8), skin, 0, -0.27, 0);
    p.rotation.z = k * 0.12; return p;
  });
  const head = new THREE.Group(); head.position.set(0, 0.87, 0); body.add(head);
  mk(head, new THREE.SphereGeometry(0.2, 22, 16), skin, 0, 0, 0);
  if (f.boy) {
    mk(head, new THREE.SphereGeometry(0.21, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.45), hair, 0, 0.03, -0.02);
    mk(head, new THREE.SphereGeometry(0.18, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.22), hair, 0, 0.06, 0.035, { r: [0.5, 0, 0] });
  } else {
    mk(head, new THREE.SphereGeometry(0.212, 22, 16), hair, 0, 0.035, -0.035);
    mk(head, new THREE.SphereGeometry(0.19, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.32), hair, 0, 0.03, 0.02, { r: [0.35, 0, 0] });
    const rib = L(f.ribbon || '#ff8787');
    if (f.style === 'pigtails') [-1, 1].forEach(k => { mk(head, new THREE.SphereGeometry(0.085, 12, 10), hair, k * 0.235, 0, -0.03, { s: [0.85, 1.25, 0.85] }); mk(head, new THREE.SphereGeometry(0.035, 8, 6), rib, k * 0.185, 0.085, -0.01); });
    else if (f.style === 'bob') { mk(head, new THREE.CylinderGeometry(0.2, 0.23, 0.2, 18, 1, true), hair, 0, -0.06, -0.02, { s: [1, 1, 0.95] }); mk(head, new THREE.BoxGeometry(0.12, 0.03, 0.03), rib, 0.08, 0.17, 0.1, { r: [0, 0.4, 0.3] }); }
    else if (f.style === 'long') { mk(head, new THREE.CylinderGeometry(0.19, 0.2, 0.42, 16), hair, 0, -0.17, -0.07, { s: [1, 1, 0.7] }); mk(head, new THREE.TorusGeometry(0.2, 0.018, 6, 20, Math.PI), rib, 0, 0.06, 0.02, { r: [-0.3, 0, 0] }); }
    else { mk(head, new THREE.SphereGeometry(0.08, 12, 10), hair, 0, 0.12, -0.2); mk(head, new THREE.CylinderGeometry(0.05, 0.03, 0.26, 10), hair, 0, -0.02, -0.26, { r: [0.35, 0, 0] }); mk(head, new THREE.SphereGeometry(0.035, 8, 6), rib, 0, 0.1, -0.25); }
  }
  [-1, 1].forEach(k => {
    mk(head, new THREE.SphereGeometry(0.026, 10, 8), L('#2b1d16'), k * 0.072, 0.0, 0.186, { s: [1, 1.15, 0.5] });
    mk(head, new THREE.SphereGeometry(0.008, 6, 6), L('#ffffff'), k * 0.072 + 0.008, 0.012, 0.199);
    mk(head, new THREE.SphereGeometry(0.035, 10, 8), L('#fb7185', { transparent: true, opacity: 0.5 }), k * 0.115, -0.06, 0.158, { s: [1, 0.7, 0.4] });
  });
  mk(head, new THREE.SphereGeometry(0.022, 10, 8), L('#e11d48'), 0, -0.085, 0.188, { s: [1.3, 0.7, 0.5] });
  return { root, body, legs, arms, head };
}

// 이름표 (머리 위 말풍선)
function nameTag(text, color) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const c = cv.getContext('2d');
  c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.roundRect(8, 8, 240, 70, 34); c.fill();
  c.strokeStyle = color; c.lineWidth = 6; c.stroke();
  c.fillStyle = '#343a40'; c.font = "bold 46px 'Paperlogy', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 128, 45);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false })); sp.scale.set(0.8, 0.3, 1); sp.renderOrder = 5; return sp;
}

const ROOM = { x0: -5, x1: 5, z0: -3.5, z1: 3.2 };
const YX = -30, YB = { x0: YX - 6.6, x1: YX + 6.6, z0: -3.8, z1: 3.6 };   // 바깥 놀이터 · 텃밭 (교실에서 멀리 떨어진 곳에 따로 만듦)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

export default function DaycareRoom({ audio, say, VOICE, makeTeacher, onLeave }) {
  const wrapRef = useRef(null), cvRef = useRef(null), toyOn = useRef(false), api = useRef({});
  const [toy, setToy] = useState(null);   // 지금 하는 장난감 놀이 화면
  const [zoneUi, setZoneUi] = useState('room'), [fade, setFade] = useState(false), [tomatoes, setTomatoes] = useState(0);
  useEffect(() => {
    const cv = cvRef.current, wrap = wrapRef.current; if (!cv || !wrap) return undefined;
    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); renderer.shadowMap.enabled = true; renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#fff4e6');
    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
    scene.add(new THREE.HemisphereLight('#ffffff', '#e9d8c4', 2.1));
    const sun = new THREE.DirectionalLight('#fff3dd', 1.3); sun.position.set(-3, 8, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7 }); scene.add(sun); scene.add(sun.target);
    const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
    const timers = [];

    // ── 교실 ──
    { const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), L('#e8c89a')); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
      for (let i = -4; i <= 4; i++) mk(scene, new THREE.BoxGeometry(0.02, 0.002, 7), L('#d4b083'), i * 1.1, 0.002, 0, { cast: false });   // 마루 결
      mk(scene, new THREE.BoxGeometry(10, 3, 0.15), L('#ffe3e3'), 0, 1.5, -3.55, { recv: true });   // 뒷벽
      mk(scene, new THREE.BoxGeometry(0.15, 3, 7), L('#e7f5ff'), -5.05, 1.5, 0, { recv: true });   // 왼쪽 벽
      mk(scene, new THREE.BoxGeometry(0.15, 3, 7), L('#e6fcf5'), 5.05, 1.5, 0, { recv: true });    // 오른쪽 벽
      // 창문 두 개 (하늘)
      [-2.3, 1.2].forEach(x => { mk(scene, new THREE.BoxGeometry(1.6, 1.0, 0.04), L('#a5d8ff', { emissive: '#4dabf7', emissiveIntensity: 0.25 }), x, 1.9, -3.46, { cast: false }); mk(scene, new THREE.BoxGeometry(1.7, 0.08, 0.08), L('#ffffff'), x, 1.38, -3.44); mk(scene, new THREE.BoxGeometry(0.05, 1.0, 0.05), L('#ffffff'), x, 1.9, -3.43); });
      // 반 이름 띠
      const cvs = document.createElement('canvas'); cvs.width = 512; cvs.height = 96; const c = cvs.getContext('2d');
      c.fillStyle = '#ffd43b'; c.beginPath(); c.roundRect(0, 0, 512, 96, 40); c.fill(); c.fillStyle = '#e8590c'; c.font = "bold 58px 'Paperlogy', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🌞 햇살반', 256, 50);
      const tx = new THREE.CanvasTexture(cvs); tx.colorSpace = THREE.SRGBColorSpace;
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.42), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); sg.position.set(-0.55, 2.7, -3.46); scene.add(sg);
      // 벽에 아이들 그림
      ['#ffc9c9', '#d0ebff', '#d3f9d8', '#fff3bf'].forEach((col, i) => mk(scene, new THREE.BoxGeometry(0.02, 0.5, 0.65), L(col), -4.96, 1.6, [-2.7, -1.8, 1.8, 2.7][i], { cast: false }));
      // 신발장 겸 사물함 (이름 칸 8개)
      for (let i = 0; i < 8; i++) { mk(scene, new THREE.BoxGeometry(0.42, 0.42, 0.35), L(['#ffa8a8', '#ffd8a8', '#ffec99', '#c0eb75', '#8ce99a', '#99e9f2', '#a5d8ff', '#d0bfff'][i]), 4.75, 0.25 + Math.floor(i / 4) * 0.45, -2.6 + (i % 4) * 0.45); }
      // 가운데 무지개 놀이 매트
      ['#ff8787', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc'].forEach((col, i) => mk(scene, new THREE.BoxGeometry(0.9, 0.02, 2.2), L(col), -1.8 + i * 0.9, 0.012, 0.6, { cast: false, recv: true }));
      // 교실 문 (오른쪽 벽 앞쪽)
      mk(scene, new THREE.BoxGeometry(0.06, 2.1, 1.0), L('#ffd8a8'), 4.97, 1.05, 2.3); mk(scene, new THREE.SphereGeometry(0.05, 8, 6), L('#fab005'), 4.92, 1.0, 1.95);
    }

    // ── 뒷문 (교실 왼쪽 벽) ──
    const backDoor = new THREE.Group(); backDoor.position.set(-4.96, 0, 0); scene.add(backDoor);
    { mk(backDoor, new THREE.BoxGeometry(0.08, 2.2, 1.25), L('#ffffff'), 0, 1.1, 0);
      const leaf = new THREE.Group(); leaf.position.set(0.05, 0, 0.55); backDoor.add(leaf);
      mk(leaf, new THREE.BoxGeometry(0.06, 2.0, 1.05), L('#8ce99a'), 0, 1.0, -0.52); mk(leaf, new THREE.BoxGeometry(0.03, 0.7, 0.6), L('#d3f9d8', { emissive: '#69db7c', emissiveIntensity: 0.15 }), 0.03, 1.4, -0.52);
      mk(leaf, new THREE.SphereGeometry(0.05, 8, 6), L('#fab005'), 0.08, 1.0, -0.92);
      backDoor.userData.leaf = leaf;
      const cvs = document.createElement('canvas'); cvs.width = 256; cvs.height = 80; const c = cvs.getContext('2d'); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(4, 4, 248, 72, 30); c.fill(); c.fillStyle = '#2b8a3e'; c.font = "bold 40px 'Paperlogy', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🌳 바깥 놀이', 128, 42);
      const tx = new THREE.CanvasTexture(cvs); tx.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.34), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); sg.position.set(0.06, 2.42, 0); sg.rotation.y = Math.PI / 2; backDoor.add(sg); }

    // ── 바깥 놀이터 · 텃밭 (교실과 떨어진 곳 x≈YX 에 따로 만들고, 뒷문을 지나면 그리로 옮겨 간다) ──
    const yard = new THREE.Group(); scene.add(yard);
    { const gr = new THREE.Mesh(new THREE.PlaneGeometry(22, 16), L('#a9e08a')); gr.rotation.x = -Math.PI / 2; gr.position.set(YX, 0, 1); gr.receiveShadow = true; yard.add(gr);
      mk(yard, new THREE.BoxGeometry(16, 3.6, 0.3), L('#fff0f6'), YX, 1.8, YB.z0 - 0.45, { recv: true });   // 어린이집 건물 뒷벽
      ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa'].forEach((col, i) => mk(yard, new THREE.BoxGeometry(16, 0.07, 0.02), L(col), YX, 2.7 - i * 0.07, YB.z0 - 0.29, { cast: false }));
      [-1.5, 1.5, 4.5].forEach(dx => { mk(yard, new THREE.BoxGeometry(1.4, 0.9, 0.04), L('#a5d8ff', { emissive: '#4dabf7', emissiveIntensity: 0.2 }), YX + dx, 1.7, YB.z0 - 0.28, { cast: false }); mk(yard, new THREE.BoxGeometry(1.5, 0.07, 0.08), L('#ffffff'), YX + dx, 1.22, YB.z0 - 0.26); });
      // 울타리 (나무 말뚝)
      const pick = L('#fff9db');
      for (let x = YB.x0 - 0.3; x <= YB.x1 + 0.3; x += 0.45) mk(yard, new THREE.BoxGeometry(0.09, 0.7, 0.05), pick, x, 0.35, YB.z1 + 0.6);
      for (let z = YB.z0 - 0.3; z <= YB.z1 + 0.6; z += 0.45) [YB.x0 - 0.4, YB.x1 + 0.4].forEach(x => mk(yard, new THREE.BoxGeometry(0.05, 0.7, 0.09), pick, x, 0.35, z));
      mk(yard, new THREE.BoxGeometry(YB.x1 - YB.x0 + 0.8, 0.06, 0.04), pick, YX, 0.5, YB.z1 + 0.6);
      [-1, 1].forEach(k => mk(yard, new THREE.BoxGeometry(0.04, 0.06, YB.z1 - YB.z0 + 0.9), pick, k > 0 ? YB.x1 + 0.4 : YB.x0 - 0.4, 0.5, (YB.z0 + YB.z1) / 2 + 0.15));
      // 바깥 나무 · 꽃
      [[YB.x0 - 1.6, -2.5], [YB.x1 + 1.7, -1.5], [YB.x1 + 1.5, 3.2]].forEach(([x, z]) => { mk(yard, new THREE.CylinderGeometry(0.12, 0.16, 1.4, 8), L('#8d6e4f'), x, 0.7, z); mk(yard, new THREE.IcosahedronGeometry(0.9, 1), L('#51cf66'), x, 1.9, z); });
      for (let i = 0; i < 14; i++) mk(yard, new THREE.SphereGeometry(0.07, 8, 6), L(['#f06595', '#fcc419', '#ffffff', '#cc5de8'][i % 4]), YB.x0 + Math.random() * (YB.x1 - YB.x0), 0.07, YB.z1 + 0.2 + Math.random() * 0.25, { cast: false }); }
    // 바깥에서 교실로 들어가는 문
    const yardDoor = new THREE.Group(); yardDoor.position.set(YX - 4.6, 0, YB.z0 - 0.28); yard.add(yardDoor);
    { mk(yardDoor, new THREE.BoxGeometry(1.25, 2.2, 0.06), L('#ffffff'), 0, 1.1, 0); mk(yardDoor, new THREE.BoxGeometry(1.05, 2.0, 0.06), L('#8ce99a'), 0, 1.0, 0.03); mk(yardDoor, new THREE.SphereGeometry(0.05, 8, 6), L('#fab005'), 0.4, 1.0, 0.08);
      const cvs = document.createElement('canvas'); cvs.width = 256; cvs.height = 80; const c = cvs.getContext('2d'); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(4, 4, 248, 72, 30); c.fill(); c.fillStyle = '#e8590c'; c.font = "bold 40px 'Paperlogy', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🌞 햇살반', 128, 42);
      const tx = new THREE.CanvasTexture(cvs); tx.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.34), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); sg.position.set(0, 2.42, 0.05); yardDoor.add(sg); }
    // 미끄럼틀: 뒤 사다리로 올라가 앞(카메라 쪽)으로 슝
    const slide = { x: YX + 3.4, z: -2.0, top: 0.95 };
    { const r = new THREE.Group(); r.position.set(slide.x, 0, slide.z); yard.add(r); slide.root = r;
      const pole = L('#4dabf7'), red = L('#ff6b6b'), yl = L('#ffd43b');
      [[-0.4, -0.7], [0.4, -0.7], [-0.4, -0.05], [0.4, -0.05]].forEach(([x, z]) => mk(r, new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), pole, x, 1.15, z));
      mk(r, new THREE.BoxGeometry(0.9, 0.08, 0.75), yl, 0, slide.top, -0.38);
      mk(r, new THREE.ConeGeometry(0.75, 0.5, 4), red, 0, 2.55, -0.38, { r: [0, Math.PI / 4, 0] });
      for (let i = 0; i < 4; i++) mk(r, new THREE.BoxGeometry(0.7, 0.05, 0.06), pole, 0, 0.22 + i * 0.23, -0.82);
      const len = Math.hypot(1.8, slide.top - 0.1), sl = mk(r, new THREE.BoxGeometry(0.62, 0.06, len), red, 0, (slide.top + 0.1) / 2, 0.9, { r: [Math.atan2(slide.top - 0.1, 1.8), 0, 0] });
      [-1, 1].forEach(k => mk(sl, new THREE.BoxGeometry(0.06, 0.16, len), red, k * 0.31, 0.08, 0));
      slide.objs = [r]; }
    // 그네 (A자 틀 + 의자 하나)
    const swing = { x: YX + 5.6, z: 0.4, L: 1.35, py: 1.85 };
    { const r = new THREE.Group(); r.position.set(swing.x, 0, swing.z); yard.add(r); const fr = L('#ff922b');
      [-0.8, 0.8].forEach(x => [-0.45, 0.45].forEach(z => mk(r, new THREE.CylinderGeometry(0.05, 0.05, 2.0, 8), fr, x, 0.95, z * 0.55, { r: [z > 0 ? -0.25 : 0.25, 0, 0] })));
      mk(r, new THREE.CylinderGeometry(0.06, 0.06, 1.8, 8), fr, 0, swing.py, 0, { r: [0, 0, Math.PI / 2] });
      const piv = new THREE.Group(); piv.position.set(0, swing.py, 0); r.add(piv);
      [-0.22, 0.22].forEach(x => mk(piv, new THREE.CylinderGeometry(0.012, 0.012, swing.L, 6), L('#868e96'), x, -swing.L / 2, 0));
      mk(piv, new THREE.BoxGeometry(0.55, 0.05, 0.25), L('#e64980'), 0, -swing.L, 0);
      swing.piv = piv; swing.objs = [r]; }
    // 오리 흔들말
    const rider = { x: YX + 1.6, z: 1.9 };
    { const r = new THREE.Group(); r.position.set(rider.x, 0, rider.z); yard.add(r);
      mk(r, new THREE.CylinderGeometry(0.25, 0.3, 0.06, 14), L('#adb5bd'), 0, 0.03, 0); mk(r, new THREE.CylinderGeometry(0.07, 0.07, 0.3, 8), L('#868e96'), 0, 0.18, 0);
      const duck = new THREE.Group(); duck.position.y = 0.3; r.add(duck); const dy = L('#ffd43b');
      mk(duck, new THREE.SphereGeometry(0.28, 14, 10), dy, 0, 0.12, 0, { s: [1, 0.75, 1.35] }); mk(duck, new THREE.SphereGeometry(0.16, 12, 10), dy, 0, 0.45, 0.25);
      mk(duck, new THREE.ConeGeometry(0.06, 0.16, 8), L('#ff922b'), 0, 0.43, 0.43, { r: [Math.PI / 2, 0, 0] });
      [-1, 1].forEach(k => mk(duck, new THREE.SphereGeometry(0.025, 8, 6), L('#212529'), k * 0.08, 0.5, 0.37));
      rider.duck = duck; rider.objs = [r]; }
    // 텃밭: 나무 틀 두 개, 방울토마토 모종 6그루 (빨간 건 따고, 초록은 시간이 지나면 빨개짐)
    const plants = [], soil = L('#7a5236'), wood = L('#c99a6b'), leafM = L('#2f9e44'), leafM2 = L('#40c057'), RED = new THREE.Color('#f03e3e'), GRN = new THREE.Color('#94d82d');
    [[-1.7], [0.6]].forEach(([bz]) => {
      const bx = YX - 3.6;
      mk(yard, new THREE.BoxGeometry(4.0, 0.32, 1.0), wood, bx, 0.16, bz); mk(yard, new THREE.BoxGeometry(3.85, 0.04, 0.86), soil, bx, 0.33, bz, { cast: false });
      [-1.25, 0, 1.25].forEach(dx => {
        const p = new THREE.Group(); p.position.set(bx + dx, 0.33, bz); yard.add(p);
        mk(p, new THREE.CylinderGeometry(0.015, 0.015, 1.25, 6), L('#c8a27a'), 0.08, 0.62, -0.05);
        for (let k = 0; k < 7; k++) mk(p, new THREE.SphereGeometry(0.17 - k * 0.012, 10, 8), k % 2 ? leafM : leafM2, Math.sin(k * 2.3) * 0.13, 0.18 + k * 0.13, Math.cos(k * 2.3) * 0.1, { s: [1.2, 0.75, 1.1] });
        const toms = [];
        for (let k = 0; k < 7; k++) { const a = k * 2.4 + dx, y = 0.3 + (k % 4) * 0.2, ripe = Math.random() < 0.6;
          const m = mk(p, new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshLambertMaterial({ color: ripe ? RED : GRN }), Math.cos(a) * 0.2, y, Math.sin(a) * 0.14 + 0.08);
          mk(m, new THREE.ConeGeometry(0.03, 0.03, 5), leafM, 0, 0.055, 0); toms.push({ m, ripe, rip: ripe ? 1 : 0 }); }
        plants.push({ x: bx + dx, z: bz, stand: [bx + dx, bz + 0.95], root: p, toms, objs: [p] });
      });
    });
    { const cvs = document.createElement('canvas'); cvs.width = 256; cvs.height = 96; const c = cvs.getContext('2d'); c.fillStyle = '#fff9db'; c.beginPath(); c.roundRect(4, 4, 248, 88, 20); c.fill(); c.strokeStyle = '#c99a6b'; c.lineWidth = 8; c.stroke(); c.fillStyle = '#c92a2a'; c.font = "bold 40px 'Paperlogy', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🍅 햇살반 텃밭', 128, 50);
      const tx = new THREE.CanvasTexture(cvs); tx.colorSpace = THREE.SRGBColorSpace; mk(yard, new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), wood, YX - 6.0, 0.45, 2.0);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); sg.position.set(YX - 6.0, 0.95, 2.03); yard.add(sg); }
    // 물뿌리개
    const can = { x: YX - 1.0, z: 2.0, root: new THREE.Group() };
    { const r = can.root; r.position.set(can.x, 0, can.z); yard.add(r);
      mk(r, new THREE.CylinderGeometry(0.16, 0.18, 0.3, 14), L('#74c0fc'), 0, 0.15, 0); mk(r, new THREE.CylinderGeometry(0.02, 0.03, 0.34, 8), L('#74c0fc'), 0.2, 0.25, 0, { r: [0, 0, -0.9] });
      mk(r, new THREE.TorusGeometry(0.1, 0.02, 6, 14, Math.PI), L('#4dabf7'), -0.02, 0.3, 0, { r: [0, 0, 0] }); can.objs = [r]; }
    const drops = Array.from({ length: 24 }, () => { const m = mk(yard, new THREE.SphereGeometry(0.03, 6, 5), L('#74c0fc', { transparent: true, opacity: 0.85 }), 0, -1, 0, { cast: false }); m.visible = false; return { m, vy: 0 }; });

    // ── 장난감 ──
    const toys = [], tapObjs = [];
    const addToy = (t) => { toys.push(t); return t; };   // 누르는 곳은 다 만든 뒤 한꺼번에 등록
    // 블록 쌓기
    const blocks = addToy({ id: 'blocks', x: -3.3, z: -1.6, n: 0, root: new THREE.Group(), items: [], fallT: 0 });
    { const r = blocks.root; r.position.set(blocks.x, 0, blocks.z); scene.add(r);
      mk(r, new THREE.BoxGeometry(1.1, 0.04, 0.8), L('#ced4da'), 0, 0.02, 0, { recv: true });
      const cols = ['#ff6b6b', '#ffd43b', '#51cf66', '#339af0', '#cc5de8', '#ff922b'];
      for (let i = 0; i < 6; i++) { const b = mk(r, new THREE.BoxGeometry(0.22, 0.16, 0.22), L(cols[i]), 0, 0.12 + i * 0.16, 0); b.visible = false; blocks.items.push({ m: b, vx: 0, vy: 0, vz: 0, vr: 0 }); }
      [-0.35, 0.35].forEach((dx, i) => mk(r, new THREE.BoxGeometry(0.22, 0.16, 0.22), L(cols[(i + 3) % 6]), dx, 0.1, 0.22, { r: [0, i, 0] }));   // 남는 블록
      blocks.objs = [r]; }
    // 자동차 길 매트
    const cars = addToy({ id: 'car', x: 0.4, z: -2.2, root: new THREE.Group(), t: -9, ang: 0 });
    { const r = cars.root; r.position.set(cars.x, 0, cars.z); scene.add(r);
      const road = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.82, 40), L('#495057', { side: THREE.DoubleSide })); road.rotation.x = -Math.PI / 2; road.scale.set(1.6, 1, 1); road.position.y = 0.02; r.add(road);
      const mat = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.9), L('#8ce99a')); mat.rotation.x = -Math.PI / 2; mat.position.y = 0.015; mat.receiveShadow = true; r.add(mat);
      const car = new THREE.Group(); r.add(car);
      mk(car, new THREE.BoxGeometry(0.3, 0.1, 0.16), L('#fa5252'), 0, 0.09, 0); mk(car, new THREE.BoxGeometry(0.16, 0.08, 0.14), L('#a5d8ff'), -0.02, 0.17, 0);
      [[-0.1, -0.08], [0.1, -0.08], [-0.1, 0.08], [0.1, 0.08]].forEach(([x, z]) => mk(car, new THREE.CylinderGeometry(0.04, 0.04, 0.03, 10), L('#212529'), x, 0.04, z, { r: [Math.PI / 2, 0, 0] }));
      cars.car = car; cars.objs = [r]; }
    // 소꿉 부엌 (뒷벽 오른쪽)
    const kitchen = addToy({ id: 'kitchen', x: 3.2, z: -3.0, root: new THREE.Group(), t: -9 });
    { const r = kitchen.root; r.position.set(kitchen.x, 0, kitchen.z); scene.add(r);
      mk(r, new THREE.BoxGeometry(1.3, 0.6, 0.5), L('#ffffff'), 0, 0.3, 0); mk(r, new THREE.BoxGeometry(1.3, 0.04, 0.52), L('#f783ac'), 0, 0.62, 0);
      [-0.3, 0.3].forEach(x => mk(r, new THREE.CylinderGeometry(0.12, 0.12, 0.01, 16), L('#343a40'), x, 0.645, 0));
      mk(r, new THREE.BoxGeometry(0.45, 0.35, 0.02), L('#ffc9c9'), -0.32, 0.3, 0.26); mk(r, new THREE.BoxGeometry(0.45, 0.35, 0.02), L('#ffc9c9'), 0.32, 0.3, 0.26);
      const pot = new THREE.Group(); pot.position.set(-0.3, 0.65, 0); r.add(pot);
      mk(pot, new THREE.CylinderGeometry(0.11, 0.1, 0.14, 16), L('#74c0fc'), 0, 0.07, 0);
      kitchen.lid = mk(pot, new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16), L('#4dabf7'), 0, 0.15, 0);
      mk(r, new THREE.BoxGeometry(0.2, 0.03, 0.12), L('#ffd43b'), 0.32, 0.665, 0);   // 프라이팬 위 달걀
      kitchen.steam = Array.from({ length: 6 }, () => { const m = mk(r, new THREE.SphereGeometry(0.05, 8, 6), L('#ffffff', { transparent: true, opacity: 0 }), -0.3, 0.8, 0, { cast: false }); return m; });
      kitchen.objs = [r]; }
    // 실로폰 (낮은 상 위)
    const xylo = addToy({ id: 'xylo', x: 3.2, z: 0.9, root: new THREE.Group(), bars: [], t: -9 });
    { const r = xylo.root; r.position.set(xylo.x, 0, xylo.z); scene.add(r);
      mk(r, new THREE.BoxGeometry(1.1, 0.04, 0.7), L('#e8b878'), 0, 0.36, 0); [[-0.48, -0.28], [0.48, -0.28], [-0.48, 0.28], [0.48, 0.28]].forEach(([x, z]) => mk(r, new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8), L('#c99a6b'), x, 0.18, z));
      ['#ff6b6b', '#ff922b', '#ffd43b', '#51cf66', '#339af0', '#5c7cfa', '#cc5de8'].forEach((col, i) => xylo.bars.push(mk(r, new THREE.BoxGeometry(0.1, 0.03, 0.42 - i * 0.035), L(col), -0.36 + i * 0.12, 0.4, 0)));
      xylo.objs = [r]; }
    // 곰 인형 (방석 위)
    const bear = addToy({ id: 'bear', x: -3.6, z: 1.6, root: new THREE.Group(), t: -9 });
    { const r = bear.root; r.position.set(bear.x, 0, bear.z); scene.add(r);
      mk(r, new THREE.CylinderGeometry(0.4, 0.42, 0.1, 20), L('#ffc9de'), 0, 0.05, 0, { recv: true });
      const b = new THREE.Group(); b.position.y = 0.1; r.add(b); bear.body = b; const fur = L('#c08457'), lt = L('#f1d3b3');
      mk(b, new THREE.SphereGeometry(0.17, 14, 10), fur, 0, 0.17, 0, { s: [1, 1.05, 0.9] }); mk(b, new THREE.SphereGeometry(0.1, 12, 8), lt, 0, 0.15, 0.1);
      mk(b, new THREE.SphereGeometry(0.13, 14, 10), fur, 0, 0.42, 0); mk(b, new THREE.SphereGeometry(0.06, 10, 8), lt, 0, 0.39, 0.11);
      [-1, 1].forEach(k => { mk(b, new THREE.SphereGeometry(0.05, 10, 8), fur, k * 0.1, 0.53, 0); mk(b, new THREE.SphereGeometry(0.016, 8, 6), L('#212529'), k * 0.045, 0.45, 0.115); mk(b, new THREE.SphereGeometry(0.06, 10, 8), fur, k * 0.17, 0.2, 0.05); mk(b, new THREE.SphereGeometry(0.07, 10, 8), fur, k * 0.09, 0.04, 0.1); });
      mk(b, new THREE.SphereGeometry(0.02, 8, 6), L('#212529'), 0, 0.4, 0.17); mk(b, new THREE.TorusGeometry(0.07, 0.015, 6, 16), L('#e03131'), 0, 0.3, 0.02, { r: [Math.PI / 2, 0, 0] });
      bear.objs = [r]; }
    // 공
    const ball = addToy({ id: 'ball', x: 0.8, z: 1.9, vx: 0, vz: 0, root: new THREE.Group() });
    { const r = ball.root; scene.add(r); const m = mk(r, new THREE.SphereGeometry(0.16, 18, 12), L('#ff8787'), 0, 0.16, 0);
      mk(m, new THREE.TorusGeometry(0.16, 0.02, 6, 20), L('#ffffff'), 0, 0, 0); mk(m, new THREE.TorusGeometry(0.16, 0.02, 6, 20), L('#ffd43b'), 0, 0, 0, { r: [Math.PI / 2, 0, 0] });
      ball.m = m; r.position.set(ball.x, 0, ball.z); ball.objs = [r]; }
    toys.forEach(t => { t.objs.forEach(o => o.traverse(c => { c.userData.toy = t; })); tapObjs.push(...t.objs); });
    const tagTap = (objs, key, val) => objs.forEach(o => { o.traverse(c => { c.userData[key] = val; }); tapObjs.push(o); });
    tagTap([backDoor], 'backDoor', true); tagTap([yardDoor], 'yardDoor', true);
    tagTap(slide.objs, 'play', 'slide'); tagTap(swing.objs, 'play', 'swing'); tagTap(rider.objs, 'play', 'rider'); tagTap(can.objs, 'can', true);
    plants.forEach(pl => tagTap(pl.objs, 'plant', pl));
    // 장난감마다 서는 자리 (앞쪽 = 카메라 쪽)
    blocks.stand = [-3.3, -0.95]; cars.stand = [0.4, -1.0]; kitchen.stand = [3.2, -2.35]; xylo.stand = [3.2, 1.6]; bear.stand = [-3.6, 2.4];

    // ── 사람 ──
    const yuna = makeKid({ top: '#ffd43b', style: 'pigtails', hair: '#3b2a20', ribbon: '#f472b6' }); scene.add(yuna.root);
    const Y = { x: 4.2, z: 2.3, rot: -Math.PI / 2, tx: null, tz: 0, then: null, phase: 0, act: null, actT: 0, happy: 0 };
    const teacher = makeTeacher(); scene.add(teacher.root);
    const T = { x: 3.4, z: 2.6, rot: -2.4 };
    { const tag = nameTag('선생님', '#20c997'); tag.position.set(0, 2.05, 0); teacher.root.add(tag); }
    const roomSpots = [[-3.0, -0.9], [-3.9, -0.9], [0.0, -1.0], [0.9, -1.1], [2.8, -2.3], [3.6, -2.3], [2.7, 1.6], [3.7, 1.6], [-3.0, 2.3], [-4.1, 2.2], [-1.0, 0.8], [1.6, 0.4], [-0.3, 2.0], [1.9, 2.0]];
    const friends = DAYCARE_FRIENDS.map((f, i) => {
      const k = makeKid(f); scene.add(k.root);
      const tag = nameTag(f.name, f.top); tag.position.set(0, 1.32, 0); k.root.add(tag);
      const sp = roomSpots[(i * 2) % roomSpots.length];
      const F = { f, k, x: sp[0], z: sp[1], rot: Math.random() * 6, tx: null, tz: 0, phase: Math.random() * 6, nextT: 3 + Math.random() * 8, followUntil: 0, wave: 0 };
      k.root.traverse(c => { c.userData.friend = F; }); tapObjs.push(k.root);
      return F;
    });
    teacher.root.traverse(c => { c.userData.teacher = true; }); tapObjs.push(teacher.root);
    const pops = [];
    const pop = (txt, x, y, z) => {
      const cvp = document.createElement('canvas'); cvp.width = 128; cvp.height = 128; const c = cvp.getContext('2d'); c.font = '96px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 64, 70);
      const tx = new THREE.CanvasTexture(cvp); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false })); sp.scale.set(0.35, 0.35, 1); sp.position.set(x, y, z); scene.add(sp); pops.push({ sp, t: 0 });
    };

    // ── 하기 ──
    const walkTo = (x, z, then) => { const B = zone === 'yard' ? YB : ROOM; Y.tx = clamp(x, B.x0 + 0.4, B.x1 - 0.4); Y.tz = clamp(z, B.z0 + 0.5, B.z1 - 0.2); Y.then = then || null; Y.act = null; };
    const buddyNear = () => friends.find(F => F.followUntil > clock && Math.hypot(F.x - Y.x, F.z - Y.z) < 2.5);
    const playToy = (t) => {
      Y.rot = Math.atan2(t.x - Y.x, t.z - Y.z); Y.act = t.id; Y.actT = clock;
      const bud = buddyNear(); if (bud) later(() => { pop('💗', bud.x, 1.4, bud.z); }, 600);
      if (t.id === 'blocks') {
        if (blocks.fallT) return;
        if (blocks.n < blocks.items.length) { const b = blocks.items[blocks.n++]; b.m.visible = true; b.m.position.set(0, 0.12 + (blocks.n - 1) * 0.16 + 0.3, 0); b.drop = 0.3; audio.playFreq(500 + blocks.n * 80, 'triangle', 0.1, 0.3); if (blocks.n === 1) say(VOICE.dcToy('blocks')); }
        if (blocks.n >= blocks.items.length) later(() => { blocks.fallT = clock; blocks.items.forEach(b => { const a = Math.random() * 6.28; b.vx = Math.cos(a) * 1.4; b.vz = Math.sin(a) * 1.4 + 0.6; b.vy = 1 + Math.random(); b.vr = (Math.random() - 0.5) * 8; }); audio.playNoise(0.5, 0.35, 600, 0.8); say(VOICE.dcToy('blocksFall')); Y.happy = clock + 1.6; }, 700);
      } else if (t.id === 'car') { cars.t = clock; say(VOICE.dcToy('car')); for (let i = 0; i < 6; i++) later(() => audio.playFreq(140 + i * 15, 'sawtooth', 0.12, 0.08), i * 140); }
      else if (t.id === 'kitchen') { kitchen.t = clock; say(VOICE.dcToy('kitchen')); for (let i = 0; i < 8; i++) later(() => audio.playFreq(700 + Math.random() * 500, 'sine', 0.05, 0.1), i * 200); }
      else if (t.id === 'xylo') { xylo.t = clock; [523, 587, 659, 698, 784, 880, 988].forEach((f, i) => later(() => { audio.playFreq(f, 'triangle', 0.35, 0.3); xylo.hit = i; xylo.hitT = clock; }, i * 170)); later(() => say(VOICE.dcToy('xylo')), 1300); }
      else if (t.id === 'bear') { bear.t = clock; say(VOICE.dcToy('bear')); Y.happy = clock + 1.6; for (let i = 0; i < 3; i++) later(() => pop('💗', bear.x, 1.1, bear.z), i * 180); }
      else if (t.id === 'ball') { const d = Math.hypot(ball.x - Y.x, ball.z - Y.z) || 1; ball.vx = (ball.x - Y.x) / d * 3.2; ball.vz = (ball.z - Y.z) / d * 3.2; audio.playFreq(200, 'sine', 0.12, 0.4); say(VOICE.dcToy('ball')); }
    };
    const greetFriend = (F) => {
      const go = () => {
        Y.rot = Math.atan2(F.x - Y.x, F.z - Y.z); F.rot = Math.atan2(Y.x - F.x, Y.z - F.z); F.tx = null; F.wave = clock + 2.2; F.followUntil = clock + 30; F.nextT = clock + 30;
        say(VOICE.dcFriendHi(F.f.name)); Y.happy = clock + 1.4; for (let i = 0; i < 3; i++) later(() => pop(['👋', '💗'][i % 2], F.x, 1.5, F.z), i * 160);
      };
      const d = Math.hypot(F.x - Y.x, F.z - Y.z);
      if (d > 0.9) walkTo(F.x + (Y.x - F.x) / d * 0.7, F.z + (Y.z - F.z) / d * 0.7, go); else go();
    };

    // ── 바깥 놀이 ──
    let zone = 'room', tomatoN = 0, waterT = -9;
    const yardSpots = [[YX - 4.6, 1.6], [YX - 2.4, 1.6], [YX - 3.6, -0.6], [YX + 2.4, -1.0], [YX + 4.4, -0.8], [YX + 1.0, 0.8], [YX + 2.6, 2.6], [YX + 4.6, 2.4], [YX - 0.6, -1.6], [YX - 1.2, 2.8]];
    const moveZone = (to) => {
      if (Y.anim) return;
      const open = to === 'yard' ? backDoor.userData.leaf : null; if (open) open.rotation.y = -1.3;
      audio.playFreq(520, 'sine', 0.12, 0.2);
      setFade(true);
      later(() => {
        zone = to; Y.tx = null; Y.act = null; if (open) open.rotation.y = 0;
        if (to === 'yard') { Y.x = YX - 4.6; Y.z = YB.z0 + 0.6; Y.rot = 0; walkTo(YX - 4.2, -1.6, null); Object.assign(T, { x: YX - 1.6, z: -3.0 }); scene.background.set('#cfe9ff'); sun.position.set(YX - 3, 8, 5); sun.target.position.set(YX, 0, 0); say(VOICE.dcBackDoor()); }
        else { Y.x = -4.5; Y.z = 0; Y.rot = Math.PI / 2; walkTo(-3.7, 0.2, null); Object.assign(T, { x: 3.4, z: 2.6 }); scene.background.set('#fff4e6'); sun.position.set(-3, 8, 5); sun.target.position.set(0, 0, 0); say(VOICE.dcInside()); }
        const SP = to === 'yard' ? yardSpots : roomSpots;
        friends.forEach((F, i) => { const sp = F.followUntil > clock ? [Y.x + Math.cos(i) * 0.8, Y.z + 0.6 + Math.sin(i) * 0.4] : SP[(i * 3) % SP.length]; F.x = sp[0]; F.z = sp[1]; F.tx = null; F.nextT = clock + 2 + Math.random() * 6; });
        camSnap = true; setZoneUi(to);
        later(() => setFade(false), 120);
      }, 420);
    };
    api.current.goRoom = () => { if (zone === 'yard') moveZone('room'); };
    const seatPose = (k) => { k.legs.forEach(l => { l.rotation.x = -1.45; }); k.arms[0].rotation.set(-0.9, 0, -0.15); k.arms[1].rotation.set(-0.9, 0, 0.15); };
    const playYard = (kind) => {
      if (kind === 'slide') { Y.anim = { k: 'slide', t0: clock, dur: 4.4 }; audio.playFreq(660, 'sine', 0.1, 0.2); }
      else if (kind === 'swing') { Y.anim = { k: 'swing', t0: clock, dur: 7 }; say(VOICE.dcSwing()); }
      else if (kind === 'rider') { Y.anim = { k: 'rider', t0: clock, dur: 4.5 }; say(VOICE.dcRider()); for (let i = 0; i < 6; i++) later(() => audio.playFreq(420 + (i % 2) * 120, 'sine', 0.08, 0.15), i * 600); }
      const bud = buddyNear(); if (bud) later(() => pop('💗', bud.x, 1.4, bud.z), 500);
    };
    const pickTomato = (pl) => {
      Y.rot = Math.atan2(pl.x - Y.x, pl.z - Y.z); Y.act = 'tomato'; Y.actT = clock - 2;
      const t = pl.toms.filter(q => q.m.visible && q.ripe).sort((a, b) => b.m.position.z - a.m.position.z)[0];
      if (!t) { if (pl.toms.some(q => q.m.visible)) { say(VOICE.dcTomatoGreen()); pop('🟢', pl.x, 1.3, pl.z); } else pop('🌱', pl.x, 1.3, pl.z); return; }
      later(() => {
        t.m.visible = false; tomatoN += 1; setTomatoes(tomatoN); audio.playPopSound(); pop('🍅', pl.x, 1.2, pl.z + 0.3); Y.happy = clock + 1.0;
        const left = plants.some(q => q.toms.some(tt => tt.m.visible && tt.ripe));
        if (!left) { later(() => { audio.playFanfare(); say(VOICE.dcTomatoAll()); }, 500); for (let i = 0; i < 4; i++) later(() => pop(['🍅', '⭐', '🎉'][i % 3], Y.x + (Math.random() - 0.5), 1.6, Y.z), 300 + i * 150); }
        else say(VOICE.dcTomato());
      }, 450);
    };
    const water = () => {
      Y.rot = Math.atan2(-1, 0); waterT = clock; say(VOICE.dcWater());
      for (let i = 0; i < 6; i++) later(() => audio.playFreq(1200 + Math.random() * 600, 'sine', 0.05, 0.06), i * 180);
      later(() => { let n = 0; plants.forEach(pl => pl.toms.forEach(q => { if (q.m.visible && !q.ripe && n < 4 && Math.random() < 0.5) { q.ripen = true; n++; } })); }, 1500);
    };
    // 장난감 앞에 앉으면 잠깐 뒤 장난감 놀이 화면을 띄운다
    const openToy = (t) => {
      Y.rot = Math.atan2(t.x - Y.x, t.z - Y.z); Y.act = t.id; Y.actT = clock;
      const bud = buddyNear(); if (bud) later(() => { pop('💗', bud.x, 1.4, bud.z); }, 600);
      say(VOICE.dcToy(t.id)); audio.playFreq(880, 'sine', 0.1, 0.2);
      toyOn.current = true;
      later(() => { if (toyOn.current && Y.act === t.id) setToy(t.id); }, 650);
    };
    api.current.closeToy = () => { toyOn.current = false; Y.actT = clock - 2.5; Y.happy = clock + 1.2; setToy(null); };
    // ── 누르기 ──
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
    const onDown = (e) => {
      if (toyOn.current) return;
      const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
      const hs = ray.intersectObjects(tapObjs, true);
      if (hs.length) {
        const u = hs[0].object.userData;
        if (Y.anim) return;
        if (u.friend) { greetFriend(u.friend); return; }
        if (u.backDoor) { walkTo(-4.6, 0, () => moveZone('yard')); return; }
        if (u.yardDoor) { walkTo(YX - 4.6, YB.z0 + 0.6, () => moveZone('room')); return; }
        if (u.play === 'slide') { walkTo(slide.x, slide.z - 1.05, () => playYard('slide')); return; }
        if (u.play === 'swing') { walkTo(swing.x, swing.z + 0.15, () => playYard('swing')); return; }
        if (u.play === 'rider') { walkTo(rider.x, rider.z + 0.5, () => playYard('rider')); return; }
        if (u.plant) { const pl = u.plant; walkTo(pl.stand[0], pl.stand[1], () => pickTomato(pl)); return; }
        if (u.can) { walkTo(can.x + 0.45, can.z - 0.1, water); return; }
        if (u.teacher) { walkTo(T.x - 0.7, T.z, () => { Y.rot = Math.atan2(T.x - Y.x, T.z - Y.z); T.wave = clock + 2; say(VOICE.dcTeacher()); }); return; }
        if (u.toy) { const t = u.toy; if (t.id === 'ball') { const d = Math.hypot(ball.x - Y.x, ball.z - Y.z) || 1; walkTo(ball.x - (ball.x - Y.x) / d * 0.4, ball.z - (ball.z - Y.z) / d * 0.4, () => openToy(t)); } else if (Math.hypot(t.stand[0] - Y.x, t.stand[1] - Y.z) < 0.3) openToy(t); else walkTo(t.stand[0], t.stand[1], () => openToy(t)); return; }
      }
      if (Y.anim) return;
      if (ray.ray.intersectPlane(plane, hit)) { audio.playFreq(660, 'sine', 0.05, 0.15); walkTo(hit.x, hit.z, null); }
    };
    cv.addEventListener('pointerdown', onDown);

    // ── 매 프레임 ──
    let raf = 0, last = performance.now(), clock = 0, camSnap = false;
    const toy3dHidden = () => toyOn.current && !!wrap.querySelector('[data-toyplay]');   // 놀이 화면이 덮고 있으면 교실은 그리지 않는다
    const camPos = new THREE.Vector3(0, 4.6, 5.6), camLook = new THREE.Vector3(0, 0.3, -0.2), tmp = new THREE.Vector3();
    const poseKid = (k, x, z, rot, moving, phase, extra) => {
      const sw = moving ? Math.sin(phase) : 0;
      k.root.position.set(x, moving ? Math.abs(Math.sin(phase)) * 0.03 : 0, z); k.root.rotation.set(0, rot, 0);
      k.legs[0].rotation.x = sw * 0.7; k.legs[1].rotation.x = -sw * 0.7;
      k.arms[0].rotation.set(-sw * 0.6, 0, -0.12); k.arms[1].rotation.set(sw * 0.6, 0, 0.12); k.body.rotation.x = 0; k.body.position.y = 0;
      if (extra) extra(k);
    };
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; clock += dt;
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
      // 유나 걷기
      let ym = false;
      if (Y.tx != null) { const dx = Y.tx - Y.x, dz = Y.tz - Y.z, d = Math.hypot(dx, dz); if (d < 0.05) { Y.tx = null; const f = Y.then; Y.then = null; if (f) f(); } else { const st = Math.min(d, dt * 2.2); Y.x += dx / d * st; Y.z += dz / d * st; Y.rot += wrapA(Math.atan2(dx, dz) - Y.rot) * Math.min(1, dt * 12); Y.phase += dt * 11; ym = true; } }
      const playing = Y.act && (clock - Y.actT < 3.5 || toyOn.current) && !ym;
      if (!Y.anim) poseKid(yuna, Y.x, Y.z, Y.rot, ym, Y.phase, (k) => {
        if (playing) { const s = Math.sin(clock * 12); k.root.position.y = -0.12; k.legs.forEach(l => { l.rotation.x = -1.1; }); k.body.rotation.x = 0.3; k.arms[0].rotation.set(-1.0 + s * 0.3, 0, -0.1); k.arms[1].rotation.set(-1.0 - s * 0.3, 0, 0.1); }
        if (clock < Y.happy) { k.root.position.y += Math.abs(Math.sin(clock * 7)) * 0.1; k.arms[0].rotation.z = -2.4; k.arms[1].rotation.z = 2.4; }
      });
      // 바깥 놀이 움직임 (미끄럼틀 · 그네 · 흔들말): 자세와 자리를 덮어씀
      if (Y.anim) {
        const A = Y.anim, e = clock - A.t0, k = yuna;
        if (A.k === 'slide') {
          const lx = slide.x, ladZ = slide.z - 1.05;
          if (e < 1.6) { const u = e / 1.6; k.root.position.set(lx, u * slide.top, ladZ + u * 0.5); k.root.rotation.set(0, Math.PI, 0); const s = Math.sin(e * 10); k.legs[0].rotation.x = s * 0.6; k.legs[1].rotation.x = -s * 0.6; k.arms[0].rotation.set(-2.6 + s * 0.3, 0, -0.1); k.arms[1].rotation.set(-2.6 - s * 0.3, 0, 0.1); }
          else if (e < 2.2) { k.root.position.set(lx, slide.top, slide.z - 0.4); k.root.rotation.set(0, 0, 0); seatPose(k); if (!A.said) { A.said = true; say(VOICE.dcSlide()); } }
          else if (e < 3.2) { const u = (e - 2.2) / 1.0, uu = u * u; k.root.position.set(lx, slide.top + (0.12 - slide.top) * uu - 0.0, slide.z - 0.05 + 1.85 * uu); k.root.rotation.set(-Math.atan2(slide.top - 0.1, 1.8), 0, 0); seatPose(k); k.arms[0].rotation.set(-0.4, 0, -1.4); k.arms[1].rotation.set(-0.4, 0, 1.4); if (!A.whee) { A.whee = true; for (let i = 0; i < 8; i++) later(() => audio.playFreq(900 - i * 60, 'sine', 0.08, 0.12), i * 100); } }
          else { Y.x = lx; Y.z = slide.z + 2.3; Y.rot = 0; Y.anim = null; Y.happy = clock + 1.3; }
        } else if (A.k === 'swing') {
          const env = Math.min(1, e / 1.5) * Math.min(1, Math.max(0, (A.dur - e) / 1.5)), a = Math.sin(e * 2.7) * 0.55 * env;
          swing.piv.rotation.x = a;
          k.root.position.set(swing.x, swing.py - swing.L * Math.cos(a) - 0.33, swing.z - swing.L * Math.sin(a)); k.root.rotation.set(a, 0, 0); seatPose(k);
          k.arms[0].rotation.set(-2.7, 0, -0.1); k.arms[1].rotation.set(-2.7, 0, 0.1);
          if (e > A.dur) { swing.piv.rotation.x = 0; Y.x = swing.x; Y.z = swing.z + 0.6; Y.rot = 0; Y.anim = null; Y.happy = clock + 1.2; }
        } else if (A.k === 'rider') {
          const r = Math.sin(e * 5) * 0.28; rider.duck.rotation.x = r;
          k.root.position.set(rider.x, 0.38 + Math.sin(e * 5) * 0.03, rider.z - 0.05); k.root.rotation.set(r, 0, 0); seatPose(k); k.arms[0].rotation.set(-1.3, 0, -0.1); k.arms[1].rotation.set(-1.3, 0, 0.1);
          if (e > A.dur) { rider.duck.rotation.x = 0; Y.x = rider.x; Y.z = rider.z + 0.55; Y.rot = 0; Y.anim = null; Y.happy = clock + 1.2; }
        }
      }
      // 텃밭: 초록 방울토마토는 천천히(물을 주면 바로) 빨개진다 · 물방울
      plants.forEach(pl => pl.toms.forEach(q => {
        if (!q.m.visible) { q.regrow = (q.regrow || 0) + dt; if (q.regrow > 40) { q.regrow = 0; q.m.visible = true; q.ripe = false; q.rip = 0; q.m.material.color.copy(GRN); } return; }
        if (!q.ripe) { q.rip += dt * (q.ripen ? 0.8 : 1 / 50); q.m.material.color.copy(GRN).lerp(RED, Math.min(1, q.rip)); if (q.rip >= 1) { q.ripe = true; q.ripen = false; } }
      }));
      { const on = clock - waterT < 1.6; drops.forEach((d) => {
        if (on && !d.m.visible && Math.random() < 0.3) { d.m.visible = true; d.m.position.set(can.x - 0.2 - Math.random() * 0.15, 0.55, can.z - 0.1 + (Math.random() - 0.5) * 0.15); d.vy = 0; d.vx = -0.8 - Math.random() * 0.6; }
        if (d.m.visible) { d.vy -= 9 * dt; d.m.position.y += d.vy * dt; d.m.position.x += d.vx * dt; if (d.m.position.y < 0.05) d.m.visible = false; }
      });
        if (on) { yuna.arms[1].rotation.set(-1.2, 0, 0.2); } }
      // 친구들: 가끔 다른 장난감으로, 유나랑 친해지면 따라다님
      friends.forEach((F, i) => {
        let moving = false;
        if (F.followUntil > clock) { const a = i * 1.3, gx = Y.x + Math.cos(a) * 0.75, gz = Y.z + Math.sin(a) * 0.5 + 0.2; if (Math.hypot(gx - F.x, gz - F.z) > 0.5) { F.tx = gx; F.tz = gz; } }
        else if (clock > F.nextT) { const SP = zone === 'yard' ? yardSpots : roomSpots, sp = SP[Math.floor(Math.random() * SP.length)]; F.tx = sp[0] + (Math.random() - 0.5) * 0.3; F.tz = sp[1] + (Math.random() - 0.5) * 0.3; F.nextT = clock + 8 + Math.random() * 10; }
        if (F.tx != null) { const dx = F.tx - F.x, dz = F.tz - F.z, d = Math.hypot(dx, dz); if (d < 0.06) F.tx = null; else { const st = Math.min(d, dt * 1.6); F.x += dx / d * st; F.z += dz / d * st; F.rot += wrapA(Math.atan2(dx, dz) - F.rot) * Math.min(1, dt * 10); F.phase += dt * 10; moving = true; } }
        // 서로 겹치지 않게 살짝 밀기
        friends.forEach(o => { if (o === F) return; const dx = F.x - o.x, dz = F.z - o.z, d = Math.hypot(dx, dz); if (d < 0.45 && d > 0.001) { F.x += dx / d * (0.45 - d) * 0.5; F.z += dz / d * (0.45 - d) * 0.5; } });
        { const dx = F.x - Y.x, dz = F.z - Y.z, d = Math.hypot(dx, dz); if (d < 0.45 && d > 0.001) { F.x += dx / d * (0.45 - d); F.z += dz / d * (0.45 - d); } }
        { const B = zone === 'yard' ? YB : ROOM; F.x = clamp(F.x, B.x0 + 0.4, B.x1 - 0.4); F.z = clamp(F.z, B.z0 + 0.5, B.z1 - 0.2); }
        poseKid(F.k, F.x, F.z, F.rot, moving, F.phase, (k) => {
          if (!moving && clock > F.wave) { const s = Math.sin(clock * 6 + i); k.root.position.y = -0.12; k.legs.forEach(l => { l.rotation.x = -1.1; }); k.body.rotation.x = 0.25; k.arms[0].rotation.set(-0.9 + s * 0.25, 0, -0.1); k.arms[1].rotation.set(-0.9 - s * 0.25, 0, 0.1); }
          if (clock < F.wave) k.arms[1].rotation.set(0, 0, 2.6 + Math.sin(clock * 12) * 0.35);
        });
      });
      // 선생님: 유나를 바라보고, 인사하면 손 흔들기
      { T.rot += wrapA(Math.atan2(Y.x - T.x, Y.z - T.z) - T.rot) * Math.min(1, dt * 3); teacher.root.position.set(T.x, 0, T.z); teacher.root.rotation.y = T.rot;
        teacher.arms[1].rotation.set(0, 0, clock < (T.wave || 0) ? 2.6 + Math.sin(clock * 10) * 0.35 : 0.08); teacher.arms[0].rotation.set(0, 0, -0.08); }
      // 장난감 움직임
      blocks.items.forEach((b, i) => {
        if (blocks.fallT) { b.vy -= 9 * dt; b.m.position.x += b.vx * dt; b.m.position.y = Math.max(0.1, b.m.position.y + b.vy * dt); b.m.position.z += b.vz * dt; if (b.m.position.y > 0.1) b.m.rotation.z += b.vr * dt; else { b.vx *= 0.9; b.vz *= 0.9; } }
        else if (b.drop > 0) { b.drop = Math.max(0, b.drop - dt * 2); b.m.position.y = 0.12 + i * 0.16 + b.drop; }
      });
      if (blocks.fallT && clock - blocks.fallT > 3) { blocks.fallT = 0; blocks.n = 0; blocks.items.forEach(b => { b.m.visible = false; b.m.rotation.set(0, 0, 0); }); }
      { const k = clamp((clock - cars.t) / 4, 0, 1), on = clock - cars.t < 4; if (on) cars.ang += dt * 4 * Math.sin(k * Math.PI) + dt; const a = cars.ang; cars.car.position.set(Math.cos(a) * 0.66 * 1.6, 0, Math.sin(a) * 0.66); cars.car.rotation.y = -a - Math.PI / 2 + Math.PI / 2 * 0; cars.car.rotation.y = Math.atan2(-Math.sin(a) * 1.6, Math.cos(a)) + Math.PI / 2; }
      { const on = clock - kitchen.t < 3.5; kitchen.lid.position.y = 0.15 + (on ? Math.abs(Math.sin(clock * 18)) * 0.02 : 0);
        kitchen.steam.forEach((m, i) => { const u = ((clock * 0.6 + i / 6) % 1); m.position.set(-0.3 + Math.sin(clock + i) * 0.05, 0.8 + u * 0.5, 0); m.material.opacity = on ? (1 - u) * 0.6 : Math.max(0, m.material.opacity - dt); m.scale.setScalar(0.6 + u); }); }
      xylo.bars.forEach((b, i) => { b.position.y = 0.4 + (xylo.hit === i && clock - xylo.hitT < 0.15 ? -0.015 : 0); });
      { const on = clock - bear.t < 1.5; bear.body.scale.set(on ? 1 + Math.sin(clock * 10) * 0.06 : 1, on ? 1 - Math.sin(clock * 10) * 0.05 : 1, 1); }
      { ball.x += ball.vx * dt; ball.z += ball.vz * dt; ball.vx *= 1 - dt * 0.8; ball.vz *= 1 - dt * 0.8;
        if (ball.x < ROOM.x0 + 0.3 || ball.x > ROOM.x1 - 0.3) { ball.vx *= -0.7; ball.x = clamp(ball.x, ROOM.x0 + 0.3, ROOM.x1 - 0.3); }
        if (ball.z < ROOM.z0 + 0.3 || ball.z > ROOM.z1) { ball.vz *= -0.7; ball.z = clamp(ball.z, ROOM.z0 + 0.3, ROOM.z1); }
        ball.root.position.set(ball.x, 0, ball.z); ball.m.rotation.x += ball.vz * dt / 0.16; ball.m.rotation.z -= ball.vx * dt / 0.16; }
      for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; p.sp.position.y += dt * 0.8; p.sp.material.opacity = Math.max(0, 1 - p.t / 1.2); if (p.t > 1.2) { scene.remove(p.sp); p.sp.material.map.dispose(); p.sp.material.dispose(); pops.splice(i, 1); } }
      // 카메라: 유나를 살짝 따라감
      { const c0 = zone === 'yard' ? YX : 0, rg = zone === 'yard' ? 4.4 : 2.6, ux = Y.anim ? yuna.root.position.x : Y.x, uz = Y.anim ? yuna.root.position.z : Y.z;
        const kk = camSnap ? 1 : Math.min(1, dt * 2); camSnap = false;
        tmp.set(c0 + clamp((ux - c0) * 0.7, -rg, rg), zone === 'yard' ? 5.0 : 4.6, (zone === 'yard' ? 6.2 : 5.6) + clamp(uz * 0.4, -1, 0.8)); camPos.lerp(tmp, kk);
        tmp.set(c0 + clamp((ux - c0) * 0.85, -rg - 0.4, rg + 0.4), 0.4, -0.6 + uz * 0.5); camLook.lerp(tmp, kk); }
      camera.position.copy(camPos); camera.lookAt(camLook);
      if (!toy3dHidden()) renderer.render(scene, camera);
    };
    if (import.meta.env.DEV) window.__dc = { friends, Y, greetFriend, playToy, openToy, toys, camera, clock: () => clock };
    raf = requestAnimationFrame(loop);
    // 들어오면: 선생님 손잡고 교실 문에서 매트 쪽으로
    walkTo(2.6, 1.0, () => { say(VOICE.dcIn()); Y.happy = clock + 1.5; });
    return () => {
      cancelAnimationFrame(raf); timers.forEach(clearTimeout); cv.removeEventListener('pointerdown', onDown);
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
      renderer.dispose();
    };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const bt = { border: 'none', borderRadius: '24px', minHeight: '52px', padding: '0 20px', fontFamily: JUA, fontSize: '1.15rem', cursor: 'pointer', touchAction: 'manipulation', whiteSpace: 'nowrap', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' };
  return (
    <div ref={wrapRef} style={{ position: 'absolute', inset: 0, zIndex: 6, borderRadius: '26px', overflow: 'hidden', background: '#fff4e6' }}>
      <canvas ref={cvRef} style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none', cursor: 'pointer' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: '12px', textAlign: 'center', pointerEvents: 'none' }}>
        <span style={{ display: 'inline-block', background: 'rgba(255,255,255,0.92)', borderRadius: '18px', padding: '6px 16px', fontFamily: JUA, fontSize: '1.25rem', color: '#e8590c', boxShadow: '0 4px 12px -6px rgba(0,0,0,0.3)' }}>{zoneUi === 'yard' ? '🌳 바깥 놀이 · 텃밭이랑 놀이터를 콕!' : '🌞 햇살반 · 친구나 장난감을 콕! 초록 문은 바깥 놀이'}</span>
      </div>
      {zoneUi === 'yard' && <button onClick={() => api.current.goRoom()} style={{ ...bt, position: 'absolute', left: '12px', bottom: '12px', background: '#d3f9d8', color: '#2b8a3e' }}>🏫 교실로</button>}
      {tomatoes > 0 && <div style={{ position: 'absolute', left: '12px', top: '58px', background: 'rgba(255,255,255,0.92)', borderRadius: '16px', padding: '5px 14px', fontFamily: JUA, fontSize: '1.15rem', color: '#c92a2a', pointerEvents: 'none' }}>🍅 {tomatoes}</div>}
      <div style={{ position: 'absolute', inset: 0, background: '#ffffff', opacity: fade ? 1 : 0, transition: 'opacity .3s', pointerEvents: 'none', zIndex: 7 }} />
      <button onClick={onLeave} style={{ ...bt, position: 'absolute', right: '12px', bottom: '12px', background: '#ffe066', color: '#7c4a03' }}>🏠 하원하기</button>
      {toy && <div data-toyplay="" style={{ position: 'absolute', inset: 0, zIndex: 8 }}><DaycareToys kind={toy} audio={audio} say={say} VOICE={VOICE} onClose={() => api.current.closeToy()} /></div>}
    </div>
  );
}
