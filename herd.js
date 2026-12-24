// The opening pasture: every animal is a label polygon from the segmentation dataset, stood up like paper theatre.
import * as T from './vendor/three.js';

// u: place across the visible width (-1..1), z: distance from the camera, h: height in metres
export const PLACES = [
  { id: 'c1', u: .5, z: 6.4, h: 1.5, skin: 'hide', yaw: .16, main: true },
  { id: 's7', u: .9, z: 7.6, h: .85, skin: 'wool', yaw: -.2 },
  { id: 'c5', u: .1, z: 9.6, h: 1.25, skin: 'chestnut', yaw: -.2 },
  { id: 'h13', u: -.76, z: 11.5, h: 1.75, skin: 'chestnut', yaw: .22 },
  { id: 's1', u: -.16, z: 11, h: .9, skin: 'wool', yaw: .1 },
  { id: 'c18', u: -.45, z: 13, h: 1.45, skin: 'hide', yaw: -.15 },
  { id: 'c3', u: .84, z: 13, h: 1.55, skin: 'ink', yaw: -.18, wide: true },
  { id: 'c4', u: .2, z: 17, h: 1.6, skin: 'hide', yaw: .2, wide: true },
  { id: 'c35', u: -.6, z: 18, h: 1.35, skin: 'ink', yaw: .12, wide: true },
  { id: 'h18', u: .62, z: 20, h: 1.6, skin: 'chestnut', yaw: -.2, wide: true },
  { id: 's27', u: -.2, z: 20, h: .9, skin: 'wool', yaw: .15, wide: true },
  { id: 'c8', u: -.93, z: 21, h: 1.4, skin: 'chestnut', yaw: .1, wide: true },
  { id: 'c14', u: .4, z: 27, h: 1.45, skin: 'ink', yaw: 0, wide: true },
  { id: 'h24', u: -.36, z: 28, h: 1.7, skin: 'ink', yaw: 0, wide: true },
];
const EYE = 1.3, FOV = 30;
const ease = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; // slight overshoot, like card snapping upright
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function pasture(stage, title, herd, onPick) {
  const byId = Object.fromEntries(herd.map((a) => [a.id, a]));
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  stage.append(renderer.domElement);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(FOV, 1, .1, 120);
  camera.position.set(0, EYE, 0);

  const loader = new T.TextureLoader();
  const tex = (name, size) => {
    const t = loader.load(`assets/tex/${name}.jpg`, wake);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    t.repeat.set(1 / size, 1 / size);
    return t;
  };
  const skin = {
    hide: new T.MeshLambertMaterial({ map: tex('hide', 1.9) }),
    chestnut: new T.MeshLambertMaterial({ map: tex('chestnut', 1.6) }),
    wool: new T.MeshLambertMaterial({ map: tex('wool', .9) }),
    ink: new T.MeshLambertMaterial({ color: '#22304f' }),
  };
  const edge = new T.MeshLambertMaterial({ color: '#ffffff' });

  const sun = new T.DirectionalLight('#fffdf4', 2.5);
  sun.position.set(-9, 13, 7);
  sun.target.position.set(0, 0, -13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 2048);
  sun.shadow.radius = 2;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 1, far: 60 });
  const grass = tex('grass', 1);
  grass.repeat.set(22, 14);
  const groundMat = new T.MeshLambertMaterial({ map: grass });
  const ground = new T.Mesh(new T.PlaneGeometry(110, 70), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -32;
  ground.receiveShadow = true;
  const hemi = new T.HemisphereLight('#ffffff', '#cfe6c6', 2);
  scene.add(sun, sun.target, hemi, ground);

  // three sheets of cut paper for the hills
  const hillMats = [['#59a552', 40, 1.5, .09, .3], ['#7cc073', 52, 2.6, .06, 2.1], ['#a5d3a4', 64, 4, .045, 4.4]].map(([color, z, h, f, o]) => {
    const s = new T.Shape([new T.Vector2(-70, -2)]);
    for (let x = -70; x <= 70; x += 1) s.lineTo(x, h * (.62 + .38 * Math.sin(x * f + o) + .16 * Math.sin(x * f * 2.7 + o * 3)));
    s.lineTo(70, -2);
    const mat = new T.MeshBasicMaterial({ color });
    const m = new T.Mesh(new T.ShapeGeometry(s), mat);
    m.position.z = -z;
    scene.add(m);
    return mat;
  });

  // round sprite for the label points
  const dot = document.createElement('canvas'); dot.width = dot.height = 32;
  const g = dot.getContext('2d');
  const dotTex = new T.CanvasTexture(dot);
  dotTex.colorSpace = T.SRGBColorSpace;
  const paintDot = (ring, fill) => {
    g.clearRect(0, 0, 32, 32);
    g.fillStyle = ring; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.fill();
    g.fillStyle = fill; g.beginPath(); g.arc(16, 16, 10, 0, 7); g.fill();
    dotTex.needsUpdate = true;
  };
  paintDot('#14213b', '#ffd21f');
  const dotMat = new T.PointsMaterial({ map: dotTex, size: 7 * Math.min(devicePixelRatio, 2), sizeAttenuation: false, transparent: true, alphaTest: .4, depthTest: false });

  const animals = PLACES.map((place, i) => {
    const { p, kind, n } = byId[place.id];
    const pts = [];
    for (let k = 0; k < p.length; k += 2) pts.push(new T.Vector2(p[k] * place.h, p[k + 1] * place.h));
    const geo = new T.ExtrudeGeometry(new T.Shape(pts), { depth: .06, bevelEnabled: false });
    const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) + i * .61, uv.getY(k) + i * .37);
    const mesh = new T.Mesh(geo, [skin[place.skin], edge]);
    mesh.castShadow = mesh.receiveShadow = true;
    const dots = new T.Points(new T.BufferGeometry(), dotMat);
    dots.geometry.setAttribute('position', new T.Float32BufferAttribute(pts.flatMap((v) => [v.x, v.y, .065]), 3));
    dots.visible = false;
    dots.renderOrder = 5;
    const group = new T.Group();
    group.add(mesh, dots);
    group.rotation.order = 'YXZ';
    group.rotation.y = place.yaw;
    scene.add(group);
    mesh.userData.i = i;
    return { ...place, kind, n, wideHalf: Math.max(...pts.map((q) => q.x)), group, mesh, dots, up: 0, hop: 0 };
  });
  const main = animals.findIndex((a) => a.main);

  let W, H, picked = -1, look = 0, lookTo = 0, start = 0, last = 0, frame = 0, visible = true;

  function resize() {
    W = stage.clientWidth; H = stage.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // Keep the lens level and shift it, so the horizon always sits just under the name.
    // The hills start below the cedilla, otherwise the name reads "Ayse".
    const horizon = Math.min(.66, Math.max(.4, (title.offsetTop + title.offsetHeight * 1.13) / H + .06));
    camera.setViewOffset(W, H, 0, (.5 - horizon) * H, W, H);
    const half = Math.tan((FOV * Math.PI) / 360) * camera.aspect;
    const narrow = Math.min(1, .45 + camera.aspect * .36);
    for (const a of animals) {
      a.group.visible = !a.wide || camera.aspect > .8;
      const z = a.main && camera.aspect < .8 ? 10.6 : a.z;
      // on narrow screens the front cow must still fit inside the frame
      const x = a.u * half * z;
      a.group.position.set(a.main ? Math.min(x, half * z - a.wideHalf * narrow * 1.04) : x, 0, -z);
      a.group.scale.setScalar(narrow);
    }
    if (picked >= 0 && !animals[picked].group.visible) picked = main;
    wake();
  }

  function wake() { if (!frame && visible) frame = requestAnimationFrame(draw); }

  function draw(now) {
    frame = 0;
    if (!start) start = now;
    const dt = Math.min(.05, (now - last) / 1000 || .016);
    last = now;
    let busy = false;
    animals.forEach((a, i) => {
      const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start - 250 - (30 - a.z) * 48) / 620));
      if (t < 1) busy = true;
      a.group.rotation.x = -Math.PI / 2 * (1 - ease(t));
      a.up = t;
      if (a.hop > 0) { a.hop = Math.max(0, a.hop - dt * 3.2); busy = true; }
      a.group.position.y = Math.sin(a.hop * Math.PI) * .13;
      a.dots.visible = i === picked && t === 1;
    });
    if (picked < 0 && animals[main].up === 1) pick(main, false);
    look += (lookTo - look) * Math.min(1, dt * 5);
    if (Math.abs(lookTo - look) > .002) busy = true;
    camera.position.x = look;
    renderer.render(scene, camera);
    if (picked >= 0) onPick(animals[picked], anchor(animals[picked]));
    if (busy) wake();
  }

  const v = new T.Vector3();
  function anchor(a) {
    v.setFromMatrixPosition(a.group.matrixWorld);
    v.y += a.h * a.group.scale.x;
    v.project(camera);
    return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H };
  }
  function pick(i, hop = true) {
    if (i === picked) return;
    picked = i;
    if (hop && !reduced.matches) animals[i].hop = 1;
    wake();
  }

  const ray = new T.Raycaster();
  const mouse = new T.Vector2();
  function point(e) {
    const r = stage.getBoundingClientRect();
    mouse.set((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2);
    if (e.pointerType === 'mouse' && !reduced.matches) lookTo = mouse.x * .45;
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(animals.filter((a) => a.group.visible && a.up === 1).map((a) => a.mesh))[0];
    if (hit) pick(hit.object.userData.i);
    stage.style.cursor = hit ? 'pointer' : '';
    wake();
  }
  // a finger that starts a scroll on a cow should not select it, so touch waits for the tap
  stage.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') point(e); });
  stage.addEventListener('click', point);
  reduced.addEventListener('change', () => { lookTo = look = 0; animals.forEach((a) => { a.hop = 0; }); wake(); });
  stage.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const order = animals.map((a, i) => i).filter((i) => animals[i].group.visible && animals[i].up === 1).sort((a, b) => animals[a].u - animals[b].u);
    if (order.length) pick(order[(order.indexOf(picked) + step + order.length) % order.length]);
  });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(stage);
  new ResizeObserver(resize).observe(stage);
  document.fonts.ready.then(resize);
  function setTheme(dark, cb) {
    const hills = cb
      ? (dark ? ['#154563', '#1c567a', '#246891'] : ['#68b2dc', '#88c5e7', '#add8ef'])
      : (dark ? ['#1c4229', '#235234', '#2a6140'] : ['#59a552', '#7cc073', '#a5d3a4']);
    hills.forEach((c, i) => hillMats[i].color.set(c));
    groundMat.color.set(cb ? (dark ? '#356c8f' : '#c8e7f8') : (dark ? '#426e4e' : '#ffffff'));
    skin.ink.color.set(cb ? (dark ? '#223b5e' : '#101a2e') : (dark ? '#2b3d63' : '#22304f'));
    sun.color.set(dark ? (cb ? '#cde2f7' : '#cdddf5') : '#fffdf4');
    sun.intensity = dark ? 1.5 : 2.5;
    hemi.color.set(dark ? '#9ec4e6' : '#ffffff');
    hemi.groundColor.set(dark ? (cb ? '#12263a' : '#13223a') : (cb ? '#cde5f5' : '#cfe6c6'));
    hemi.intensity = dark ? 1.4 : 2;
    paintDot(cb ? '#101a2e' : '#14213b', cb ? '#ffb000' : '#ffd21f');
    wake();
  }

  return { refresh: wake, setTheme };
}
