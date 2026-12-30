import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VIEWS, type ViewName } from './views';

// The model is sewn from the flat pattern in garments/moon-tee. One unit is 10 cm.
const FILES = '/moon-tee/';
const BLACK = 0x1c1c1f;
const BEIGE = 0xd9c6a3;

export type TeeScene = {
  show(view: ViewName, instantly?: boolean): void;
  turn(degrees: number): void;
  zoom(factor: number): void;
  stop(): void;
};

/** A dark studio with three soft boxes, used for reflections and fill. */
function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  const box = new THREE.BoxGeometry();
  const walls = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0x4b505e, side: THREE.BackSide }));
  walls.scale.setScalar(20);
  room.add(walls);
  const lamp = (power: number, size: [number, number, number], at: [number, number, number]) => {
    const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(power) }));
    m.scale.set(...size);
    m.position.set(...at);
    room.add(m);
  };
  lamp(5, [9, 0.2, 7], [0, 9.6, 2]);
  lamp(4, [0.2, 11, 5], [-9.6, 1, 1]);
  lamp(7, [0.2, 11, 3], [9.6, 1, -4]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const map = pmrem.fromScene(room, 0.03).texture;
  pmrem.dispose();
  return map;
}

export async function startTee(canvas: HTMLCanvasElement, calm: boolean, onView: (view: ViewName | null) => void): Promise<TeeScene> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.62;
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 80);

  // The lights travel with the camera, as if the tee were on a turntable.
  const rig = new THREE.Group();
  const key = new THREE.DirectionalLight(0xfff4e4, 2.5);
  key.position.set(-7, 8, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.05;
  key.shadow.bias = -0.0006;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 4, far: 26 });
  const rim = new THREE.DirectionalLight(0xbfd0ff, 2.2);
  rim.position.set(8, 4, -7);
  rig.add(key, key.target, rim, rim.target);
  scene.add(rig);

  const textures = new THREE.TextureLoader();
  const load = async (file: string, colour: boolean, repeat?: [number, number]) => {
    const t = await textures.loadAsync(FILES + file);
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = false;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  };
  const [gltf, panel, patch, neck, knit, rib] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(FILES + 'moon-tee.glb'),
    load('panel.webp', true), load('patch.webp', true), load('neck.webp', true),
    load('knit-n.webp', false, [120, 120]), load('rib-n.webp', false, [30, 25]),
  ]);

  const tile = (map: THREE.Texture, across: number, down: number) => {
    const t = map.clone();
    t.repeat.set(across, down);
    return t;
  };
  const cloth = (more: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({
    roughness: 1, specularIntensity: 0.35, vertexColors: true, sheen: 0.7, sheenRoughness: 0.7, sheenColor: new THREE.Color(0x5b5f6b),
    normalMap: knit, normalScale: new THREE.Vector2(0.42, 0.42), ...more,
  });
  const beige = { sheenColor: new THREE.Color(0x6b5a40), sheen: 0.2 };
  const materials: Record<string, THREE.Material> = {
    black: cloth({ color: BLACK }),
    lining: cloth({ color: BEIGE, ...beige }),
    panel: cloth({ map: panel, normalMap: tile(knit, 34, 60.5), ...beige }),
    patch: cloth({ map: patch, normalMap: tile(knit, 14, 14) }),
    rib: cloth({ color: BLACK, normalMap: rib, normalScale: new THREE.Vector2(1, 1) }),
    neckprint: new THREE.MeshStandardMaterial({ map: neck, emissive: 0xffffff, emissiveMap: neck, emissiveIntensity: 0.22, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }),
  };

  const tee = new THREE.Group();
  for (const child of [...gltf.scene.children]) {
    const mesh = child as THREE.Mesh;
    if (mesh.name === 'thread') { tee.add(sew(mesh)); continue; }
    mesh.material = materials[mesh.name];
    mesh.castShadow = mesh.receiveShadow = mesh.name !== 'neckprint';
    tee.add(mesh);
  }
  scene.add(tee);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.enableDamping = !calm;
  controls.dampingFactor = 0.07;
  controls.rotateSpeed = 0.8;
  controls.minPolarAngle = 0.5;
  controls.maxPolarAngle = 2.1;
  canvas.style.touchAction = 'pan-y'; // the page still scrolls under a finger
  const keepScroll = (e: WheelEvent) => { if (!e.ctrlKey) e.stopImmediatePropagation(); };
  canvas.addEventListener('wheel', keepScroll, { capture: true });

  // Camera moves
  type Shot = { yaw: number; pitch: number; far: number; at: THREE.Vector3 };
  let whole = 26;
  const shotFor = (name: ViewName): Shot => {
    const v = VIEWS[name];
    const narrow = Math.max(1, 0.85 / camera.aspect);
    return { yaw: v.yaw, pitch: v.pitch, far: v.far ? v.far * narrow : whole, at: new THREE.Vector3(...v.at) };
  };
  const place = (s: Shot) => {
    const yaw = THREE.MathUtils.degToRad(s.yaw), pitch = THREE.MathUtils.degToRad(s.pitch);
    controls.target.copy(s.at);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(s.far).add(s.at);
    camera.lookAt(s.at);
  };
  const now = (): Shot => {
    const d = camera.position.clone().sub(controls.target), far = d.length();
    return { yaw: THREE.MathUtils.radToDeg(Math.atan2(d.x, d.z)), pitch: THREE.MathUtils.radToDeg(Math.asin(d.y / far)), far, at: controls.target.clone() };
  };
  let move: { from: Shot; to: Shot; start: number; time: number } | null = null;
  let current: ViewName | null = 'front';
  const go = (to: Shot, time = 1100) => {
    if (calm) { move = null; place(to); return wake(); }
    const from = now();
    from.yaw = to.yaw + ((((from.yaw - to.yaw + 180) % 360) + 360) % 360) - 180; // the short way round
    move = { from, to, start: performance.now(), time };
    wake();
  };
  controls.addEventListener('start', () => { move = null; if (current) { current = null; onView(null); } });
  controls.addEventListener('change', () => wake());

  // Draws only while something moves
  let frame = 0, idle = 0, seen = true;
  const full = () => Math.min(window.devicePixelRatio, 2);
  let sharp = full(), last = 0, slow = 0; // slower phones get fewer pixels, not a slower tee
  const draw = (t: number) => {
    frame = 0;
    const gap = t - last;
    last = t;
    if (gap < 1000) slow = gap > 34 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 6 && sharp > 0.75) {
      slow = 0;
      sharp = Math.max(0.75, sharp * 0.7);
      if (sharp < 1.2 && key.shadow.mapSize.x > 1024) { key.shadow.mapSize.set(1024, 1024); key.shadow.map?.dispose(); key.shadow.map = null; }
    }
    if (renderer.getPixelRatio() !== sharp) renderer.setPixelRatio(sharp);
    if (move) {
      const k = Math.min(1, Math.max(0, (t - move.start) / move.time)), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      const { from, to } = move, mix = THREE.MathUtils.lerp;
      place({ yaw: mix(from.yaw, to.yaw, e), pitch: mix(from.pitch, to.pitch, e), far: mix(from.far, to.far, e), at: from.at.clone().lerp(to.at, e) });
      if (k === 1) move = null; else idle = 0;
    } else controls.update();
    const yaw = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
    rig.rotation.y = yaw;
    scene.environmentRotation.y = yaw;
    renderer.render(scene, camera);
    if (frame || !seen) return;
    if (idle++ < 15) frame = requestAnimationFrame(draw);
    else if (sharp < full()) { renderer.setPixelRatio(full()); renderer.render(scene, camera); } // at rest, every pixel counts
  };
  function wake() { idle = 0; if (!frame && seen) frame = requestAnimationFrame(draw); }

  const fit = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(sharp);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const right = w >= 800 ? w * 0.17 : 0; // on wide screens the name sits on the left
    camera.setViewOffset(w, h, -right, 0, w, h);
    const room = (w - right * 2) / h;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    whole = Math.max(4 / half, 4.4 / (half * room)) + 1;
    controls.minDistance = 5;
    controls.maxDistance = whole * 1.15;
    if (current) { move = null; place(shotFor(current)); }
    wake();
  };
  fit();
  const size = new ResizeObserver(fit);
  size.observe(canvas);
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
  watch.observe(canvas);
  if (!calm) { const end = shotFor('front'); place({ ...end, yaw: end.yaw - 75 }); go(end, 1700); }

  return {
    show(view, instantly) { current = view; if (instantly) { move = null; place(shotFor(view)); wake(); } else go(shotFor(view)); },
    turn(degrees) { current = null; onView(null); const s = now(); go({ ...s, yaw: s.yaw + degrees }, 420); },
    zoom(factor) { current = null; onView(null); const s = now(); go({ ...s, far: THREE.MathUtils.clamp(s.far * factor, controls.minDistance, controls.maxDistance) }, 420); },
    stop() {
      cancelAnimationFrame(frame);
      seen = false;
      size.disconnect(); watch.disconnect(); controls.dispose();
      canvas.removeEventListener('wheel', keepScroll, { capture: true });
      scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
      for (const m of Object.values(materials)) m.dispose();
      for (const t of [panel, patch, neck, knit, rib]) t.dispose();
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}

/** Each line in the file is one stitch, from where the needle goes in to where it comes out. */
function sew(lines: THREE.Object3D) {
  const { position, normal } = (lines as THREE.LineSegments).geometry.attributes;
  lines.updateMatrixWorld(true);
  const count = position.count / 2;
  const stitches = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0065, 1, 2, 6), new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.55 }), count);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    a.fromBufferAttribute(position, i * 2).applyMatrix4(lines.matrixWorld);
    b.fromBufferAttribute(position, i * 2 + 1).applyMatrix4(lines.matrixWorld);
    up.fromBufferAttribute(normal, i * 2).normalize();
    const along = b.clone().sub(a), length = along.length();
    along.normalize();
    side.crossVectors(along, up).normalize();
    up.crossVectors(side, along);
    m.makeBasis(side.multiplyScalar(1.25), along.multiplyScalar(length), up).setPosition(a.add(b).multiplyScalar(0.5));
    stitches.setMatrixAt(i, m);
  }
  stitches.frustumCulled = false;
  stitches.receiveShadow = true;
  return stitches;
}
