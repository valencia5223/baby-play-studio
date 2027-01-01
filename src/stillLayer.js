// 🖼️ 유나의 방 성능: 가만히 있는 집·가구는 한 번만 그려 두고(색 + 깊이), 움직이는 사람·동물만 매 프레임 그 위에 그린다
//  - 카메라가 움직이거나 가구가 바뀌는 동안은 전부 다시 그린다(full). 멈추면 그 화면을 저장해 두고 재사용한다
//  - 층: 0 가만히 있는 것 · 1 움직이는 것(과 비치는 천·방 벽(userData.ghost): 뒤에 사람이 설 수 있어서) · 2 깊이만 적을 것 · 3 저장해 둔 화면
//  - ao: 실사 집에서만. 멈춘 순간 한 번, 저장한 깊이로 구석·가구 밑 그늘(AO)을 계산해 0.4초에 걸쳐 스며들게 한다 (움직이는 동안은 계산하지 않음)
import * as THREE from 'three';

export function makeStill(renderer, scene) {
  const flat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  let color = null, depth = null, ok = false, W = 0, H = 0; const size = new THREE.Vector2(), at = new THREE.Matrix4();
  const mat = new THREE.ShaderMaterial({
    uniforms: { c: { value: null }, d: { value: null }, o: { value: null }, k: { value: 0 } }, depthFunc: THREE.AlwaysDepth, toneMapped: false,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D c, o; uniform float k; uniform highp sampler2D d; varying vec2 v; void main(){ vec3 q = texture2D(c, v).rgb; if (k > 0.) { float a = 1. - texture2D(o, v).r; q *= mix(vec3(1.), vec3(1. - a * 0.86, 1. - a * 0.95, 1. - a), k); } gl_FragColor = vec4(q, 1.); gl_FragDepth = texture2D(d, v).r; }'
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; quad.renderOrder = -100; quad.layers.set(3); quad.raycast = () => {}; scene.add(quad);
  // 구석 그늘: 반쪽 해상도에서 24곳을 살펴 어둡기를 구하고, 깊이가 비슷한 이웃끼리만 흐리게 한다
  const fsQ = (frag, u) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'precision highp float; varying vec2 v; uniform highp sampler2D d; uniform vec2 px, nf; float lin(vec2 p){ float z = texture2D(d, p).r * 2. - 1.; return 2. * nf.x * nf.y / (nf.y + nf.x - z * (nf.y - nf.x)); }' + frag });
  let A = null;
  const shade = (cam) => {
    const w = W >> 1, h = H >> 1;
    if (!A) {
      const o = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, px = { value: new THREE.Vector2() }, nf = { value: new THREE.Vector2() }, d = { value: null };
      A = { a: new THREE.WebGLRenderTarget(w, h, o), b: new THREE.WebGLRenderTarget(w, h, o), px, nf, d, s: new THREE.Scene(), c: new THREE.Camera(),
        m1: fsQ('uniform vec2 t; vec3 P(vec2 p){ return vec3((p * 2. - 1.) * t, -1.) * lin(p); } void main(){ vec3 p = P(v); if (p.z < -nf.y * 0.95) { gl_FragColor = vec4(1.); return; } vec3 l = p - P(v - vec2(px.x, 0.)), r = P(v + vec2(px.x, 0.)) - p, e = p - P(v - vec2(0., px.y)), u = P(v + vec2(0., px.y)) - p; vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(e.z) < abs(u.z) ? e : u)); float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, s = 0.; for (int i = 0; i < 24; i++) { float f = (float(i) + 0.5) / 24., an = float(i) * 2.39996 + g, R = 0.34 * f; vec2 q = v + vec2(cos(an), sin(an)) * R / (-p.z * 2. * t); vec3 c = P(q) - p; float L = length(c); s += max(0., dot(c / max(L, 1e-4), n) - 0.18) * smoothstep(0.42, 0.1, L) * smoothstep(0.012, 0.05, L); } gl_FragColor = vec4(vec3(clamp(1. - s / 24. * 2.1, 0.25, 1.)), 1.); }', { d, px, nf, t: { value: new THREE.Vector2() } }),
        m2: fsQ('uniform sampler2D a; uniform vec2 dir; void main(){ float z = lin(v), s = 0., w = 0.; for (int i = -4; i <= 4; i++) { vec2 q = v + dir * px * float(i); float k = exp(-float(i * i) / 9.) * step(abs(lin(q) - z), 0.06 + z * 0.004); s += texture2D(a, q).r * k; w += k; } gl_FragColor = vec4(vec3(s / max(w, 1e-4)), 1.); }', { d, px, nf, a: { value: null }, dir: { value: new THREE.Vector2() } }) };
      A.q = new THREE.Mesh(quad.geometry, A.m1); A.q.frustumCulled = false; A.s.add(A.q);
    }
    A.a.setSize(w, h); A.b.setSize(w, h); A.px.value.set(1 / w, 1 / h); A.nf.value.set(cam.near, cam.far); A.d.value = depth.depthTexture; A.m1.uniforms.t.value.set(1 / cam.projectionMatrix.elements[0], 1 / cam.projectionMatrix.elements[5]);
    const go = (m, t) => { A.q.material = m; renderer.setRenderTarget(t); renderer.render(A.s, A.c); };
    go(A.m1, A.a); A.m2.uniforms.a.value = A.a.texture; A.m2.uniforms.dir.value.set(1, 0); go(A.m2, A.b); A.m2.uniforms.a.value = A.b.texture; A.m2.uniforms.dir.value.set(0, 1); go(A.m2, A.a); renderer.setRenderTarget(null);
    mat.uniforms.o.value = A.a.texture;
  };
  let fade = 0;
  const free = () => { if (color) color.dispose(); if (depth) { depth.depthTexture.dispose(); depth.dispose(); } color = depth = null; ok = false; };
  const all = (cam) => { cam.layers.set(0); cam.layers.enable(1); };
  // 움직이는 묶음(movers)과 나머지를 나눈다
  const sort = (movers) => {
    scene.traverse(o => {
      if (o === quad) return; if (o.isLight) { o.layers.enableAll(); return; } o.layers.set(0);
      const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m) return;
      if ((m.transparent && m.depthWrite) || o.userData.ghost) o.layers.set(1); else if (o.isMesh && m.depthWrite && m.colorWrite && !m.stencilWrite) o.layers.enable(2);
    });
    movers.forEach(r => r && r.traverse(o => { if (!o.isLight) o.layers.set(1); }));
  };
  const keep = (cam, movers) => {
    renderer.getDrawingBufferSize(size);
    if (!color || W !== size.x || H !== size.y) {
      free(); W = size.x; H = size.y; color = new THREE.FramebufferTexture(W, H); color.minFilter = color.magFilter = THREE.NearestFilter;
      depth = new THREE.WebGLRenderTarget(W, H, { depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      mat.uniforms.c.value = color; mat.uniforms.d.value = depth.depthTexture;
    }
    sort(movers); cam.layers.set(0); renderer.render(scene, cam); renderer.copyFramebufferToTexture(color);
    cam.layers.set(2); scene.overrideMaterial = flat; renderer.setRenderTarget(depth); renderer.render(scene, cam); renderer.setRenderTarget(null); scene.overrideMaterial = null;
    fade = 0; if (api.ao) { const sh = renderer.shadowMap.needsUpdate; shade(cam); renderer.shadowMap.needsUpdate = sh; }
    at.copy(cam.matrixWorld); ok = true;
  };
  const api = {
    ao: false,
    get ok() { return ok; },
    // changed: 이번 프레임에 집·가구·크기가 바뀌었는지. 저장한 화면을 썼으면 true
    draw(cam, movers, changed) {
      if (changed || !at.equals(cam.matrixWorld)) { ok = false; at.copy(cam.matrixWorld); all(cam); quad.visible = false; renderer.render(scene, cam); return false; }
      quad.visible = false; if (!ok) keep(cam, movers);
      if (api.ao && fade < 1) fade = Math.min(1, fade + 0.05); mat.uniforms.k.value = api.ao ? fade * (2 - fade) : 0; const bg = scene.background; scene.background = null; quad.visible = true; cam.layers.set(1); cam.layers.enable(3); movers.forEach(r => r && r.traverse(o => { if (!o.isLight && o.layers.mask !== 2) o.layers.set(1); }));   // 나중에 붙은 물건(말풍선·새 옷)도
      renderer.render(scene, cam); scene.background = bg; quad.visible = false; all(cam); return true;
    },
    dispose() { free(); if (A) { [A.a, A.b, A.m1, A.m2].forEach(q => q.dispose()); A = null; } flat.dispose(); mat.dispose(); quad.geometry.dispose(); }
  };
  return api;
}
