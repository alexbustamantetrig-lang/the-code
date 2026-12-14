/* The O of The Code, drawn as Poldo draws: circles, geometry and dots, in 3D. */
import * as THREE from 'three';

const host = document.querySelector('.seal');
if (host) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 7.2);

  const white = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
  const soft = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
  const group = new THREE.Group();
  scene.add(group);

  const ring = (r, seg = 160) => {
    const pts = [];
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)); }
    return new THREE.BufferGeometry().setFromPoints(pts);
  };

  // Outer O: two thick-looking concentric rings
  const outer = new THREE.Group();
  [1.62, 1.56, 1.5].forEach((r, i) => outer.add(new THREE.Line(ring(r), i === 1 ? white : soft)));
  group.add(outer);

  // Great circles on the faces of an icosahedron: the sphere of the mandala
  const ico = new THREE.IcosahedronGeometry(1, 0);
  const pos = ico.getAttribute('position');
  const normals = [];
  for (let i = 0; i < pos.count; i += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(pos, i);
    const b = new THREE.Vector3().fromBufferAttribute(pos, i + 1);
    const c = new THREE.Vector3().fromBufferAttribute(pos, i + 2);
    normals.push(a.add(b).add(c).normalize());
  }
  const sphere = new THREE.Group();
  const base = ring(1.12, 120);
  const seen = [];
  normals.forEach((n) => {
    if (seen.some((m) => Math.abs(m.dot(n)) > 0.98)) return;
    seen.push(n);
    const l = new THREE.Line(base, soft);
    l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    sphere.add(l);
  });
  group.add(sphere);

  // Inner geometry: icosahedron edges + dotted vertices (puntillismo)
  const inner = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.62, 0)), white);
  group.add(inner);
  const dotsGeo = new THREE.IcosahedronGeometry(1.12, 2);
  const dots = new THREE.Points(dotsGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.035, transparent: true, opacity: 0.9 }));
  group.add(dots);

  // Flower of life on the front plane
  const flower = new THREE.Group();
  const petal = ring(0.31, 90);
  flower.add(new THREE.Line(petal, white));
  for (let k = 0; k < 6; k++) {
    const l = new THREE.Line(petal, white);
    const a = (k / 6) * Math.PI * 2;
    l.position.set(Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0);
    flower.add(l);
  }
  group.add(flower);

  let tx = 0, ty = 0, rx = 0, ry = 0;
  addEventListener('pointermove', (e) => {
    tx = (e.clientX / innerWidth - 0.5) * 0.9;
    ty = (e.clientY / innerHeight - 0.5) * 0.7;
  }, { passive: true });

  const size = () => {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(host);
  size();

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(host);

  const clock = new THREE.Clock();
  const tick = () => {
    const t = clock.getElapsedTime();
    rx += (ty - rx) * 0.05; ry += (tx - ry) * 0.05;
    group.rotation.x = rx;
    group.rotation.y = ry;
    sphere.rotation.y = t * 0.22; sphere.rotation.x = t * 0.08;
    inner.rotation.y = -t * 0.35; inner.rotation.z = t * 0.12;
    dots.rotation.y = t * 0.1;
    flower.rotation.z = -t * 0.15;
    outer.rotation.z = t * 0.05;
    renderer.render(scene, camera);
  };
  if (reduce) tick();
  else renderer.setAnimationLoop(() => { if (visible) tick(); });
}
