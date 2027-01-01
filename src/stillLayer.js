// 🖼️ 유나의 방 성능: 가만히 있는 집·가구는 한 번만 그려 두고(색 + 깊이), 움직이는 사람·동물만 매 프레임 그 위에 그린다
//  - 카메라가 움직이거나 가구가 바뀌는 동안은 전부 다시 그린다(full). 멈추면 그 화면을 저장해 두고 재사용한다
//  - 층: 0 가만히 있는 것 · 1 움직이는 것(과 비치는 천·방 벽(userData.ghost): 뒤에 사람이 설 수 있어서) · 2 깊이만 적을 것 · 3 저장해 둔 화면
import * as THREE from 'three';

export function makeStill(renderer, scene) {
  const flat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  let color = null, depth = null, ok = false, W = 0, H = 0; const size = new THREE.Vector2(), at = new THREE.Matrix4();
  const mat = new THREE.ShaderMaterial({
    uniforms: { c: { value: null }, d: { value: null } }, depthFunc: THREE.AlwaysDepth, toneMapped: false,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D c; uniform highp sampler2D d; varying vec2 v; void main(){ gl_FragColor = vec4(texture2D(c, v).rgb, 1.); gl_FragDepth = texture2D(d, v).r; }'
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; quad.renderOrder = -100; quad.layers.set(3); quad.raycast = () => {}; scene.add(quad);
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
    at.copy(cam.matrixWorld); ok = true;
  };
  const api = {
    get ok() { return ok; },
    // changed: 이번 프레임에 집·가구·크기가 바뀌었는지. 저장한 화면을 썼으면 true
    draw(cam, movers, changed) {
      if (changed || !at.equals(cam.matrixWorld)) { ok = false; at.copy(cam.matrixWorld); all(cam); quad.visible = false; renderer.render(scene, cam); return false; }
      quad.visible = false; if (!ok) keep(cam, movers);
      const bg = scene.background; scene.background = null; quad.visible = true; cam.layers.set(1); cam.layers.enable(3); movers.forEach(r => r && r.traverse(o => { if (!o.isLight && o.layers.mask !== 2) o.layers.set(1); }));   // 나중에 붙은 물건(말풍선·새 옷)도
      renderer.render(scene, cam); scene.background = bg; quad.visible = false; all(cam); return true;
    },
    reset: free,   // 저장해 둔 화면을 버리고 다시 그린다
    dispose() { free(); flat.dispose(); mat.dispose(); quad.geometry.dispose(); }
  };
  return api;
}
