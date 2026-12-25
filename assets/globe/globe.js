// Chronotune globe — realistic Earth, tuned for a near-black UI.
// Usage:
//   import { createGlobe } from './globe.js';
//   const globe = createGlobe(document.getElementById('globe'), {
//     markers: [{ id: 'uk', lat: 51.5, lon: -0.1 }],
//     onPick: ({ lat, lon }) => console.log(lat, lon),   // user clicked the surface
//   });
//   globe.flyTo(35.7, 139.7);
//
// Needs an import map entry for "three" (see index.html). Written against three r186.

import * as THREE from 'three';
import { latLonToXYZ, xyzToLatLon, easeInOutCubic } from './geo.js';

const DEG = Math.PI / 180;

const DEFAULTS = {
  texturePath: './textures/',
  autoRotate: true,
  rotateSpeed: 0.045,      // rad/s
  sunDirection: [-0.55, 0.32, 0.92],
  exposure: 1.0,
  rings: false,       // orbit lines + satellite dots (off: the globe stands alone)
  crystals: false,    // floating glass shards (off)
  graticule: false,
  atmosphere: false,        // thin sun-side rim of air around the limb
  atmosphereStrength: 0.45,
  markers: [],
  maxPixelRatio: 2,
  initialView: { lat: 20, lon: 10 },
  onPick: null,
  onHover: null,
  onReady: null,
};

// ---------------------------------------------------------------- shaders
const EARTH_VERT = /* glsl */ `
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal);
    vV = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;

const EARTH_FRAG = /* glsl */ `
  uniform sampler2D dayMap, nightMap, specMap, cloudMap;
  uniform vec3 sunDir; uniform float exposure; uniform float cloudShift;
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){
    vec3 N = normalize(vN), V = normalize(vV), L = normalize(sunDir);
    vec3 day = texture2D(dayMap, vUv).rgb;
    // the hand-drawn caps break into shards above ~65 deg; replace that band with one smooth ice field before lighting
    float ay = abs(vUv.y - 0.5) * 2.0;
    float polar = smoothstep(0.70, 0.78, ay);
    day = mix(day, vec3(0.46, 0.51, 0.57), polar);
    vec3 night = texture2D(nightMap, vUv).rgb;
    float spec = texture2D(specMap, vUv).r;
    float cl = texture2D(cloudMap, vUv + vec2(cloudShift + 0.0007, -0.0005)).a * (1.0 - polar);
    float ndl = dot(N, L);
    float lit = smoothstep(-0.10, 0.30, ndl);

    vec3 ambient = vec3(0.018, 0.034, 0.07);
    vec3 col = day * (ambient + max(ndl, 0.0) * 1.12);
    col *= 1.0 - cl * 0.38 * lit;                       // cloud shadows


    col += night * (1.0 - smoothstep(-0.08, 0.10, ndl)) * 0.85 * (1.0 - cl * 0.75);


    gl_FragColor = vec4(col * exposure, 1.0);
    #include <colorspace_fragment>
  }`;

const CLOUD_FRAG = /* glsl */ `
  uniform sampler2D cloudMap; uniform vec3 sunDir; uniform float opacity;
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){
    vec3 N = normalize(vN), L = normalize(sunDir), V = normalize(vV);
    float a = texture2D(cloudMap, vUv).a * (1.0 - smoothstep(0.66, 0.78, abs(vUv.y - 0.5) * 2.0));
    float ndl = dot(N, L);
    float lit = 0.03 + 0.97 * smoothstep(-0.12, 0.35, ndl);
    vec3 c = mix(vec3(0.85, 0.9, 1.0), vec3(1.0), smoothstep(0.0, 0.6, ndl)) * lit;
    float edge = 1.0 - 0.35 * pow(1.0 - max(dot(N, V), 0.0), 2.0);
    gl_FragColor = vec4(c, a * opacity * edge);
    #include <colorspace_fragment>
  }`;

const ATMO_VERT = /* glsl */ `
  varying vec3 vWN; varying vec3 vVN;
  void main(){
    vWN = normalize(mat3(modelMatrix) * normal);
    vVN = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const ATMO_FRAG = /* glsl */ `
  uniform vec3 sunDir; uniform float strength;
  varying vec3 vWN; varying vec3 vVN;
  void main(){
    float rim = pow(clamp(-vVN.z / 0.50, 0.0, 1.0), 3.4);
    float sunSide = 0.30 + 0.70 * smoothstep(-0.55, 0.65, dot(normalize(vWN), normalize(sunDir)));
    vec3 col = mix(vec3(0.16, 0.38, 0.85), vec3(0.45, 0.72, 1.0), sunSide);
    vec3 g = col * rim * sunSide * strength;
    // premultiplied: alpha follows the glow so the transparent canvas stays clear outside it
    gl_FragColor = vec4(g, max(g.r, max(g.g, g.b)));
    #include <colorspace_fragment>
  }`;

const GLASS_VERT = /* glsl */ `
  varying vec3 vP;
  void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }`;
const GLASS_FRAG = /* glsl */ `
  uniform float t;
  varying vec3 vP;
  void main(){
    vec3 n = normalize(cross(dFdx(vP), dFdy(vP)));
    vec3 v = normalize(-vP);
    n *= sign(dot(n, v));
    float fres = pow(1.0 - abs(dot(n, v)), 2.0);
    vec3 l = normalize(vec3(-0.5, 0.6, 0.7));
    float d = max(dot(n, l), 0.0);
    float glint = pow(max(dot(reflect(-l, n), v), 0.0), 18.0);
    vec3 c = mix(vec3(0.42, 0.62, 0.86), vec3(0.95, 0.98, 1.0), d) * (0.22 + 0.5 * fres + 0.55 * d) + glint * 0.8;
    c += vec3(0.95, 0.5, 0.28) * 0.10 * (0.5 + 0.5 * sin(t * 0.8 + d * 6.0)); // faint ember refraction
    float a = clamp(0.20 + 0.50 * fres + 0.32 * d + glint, 0.0, 0.9);
    gl_FragColor = vec4(c, a);
    #include <colorspace_fragment>
  }`;

// ---------------------------------------------------------------- helpers
function loadTexture(loader, url, { srgb = true, renderer } = {}) {
  return new Promise((resolve, reject) => {
    loader.load(url, (t) => {
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
      t.wrapS = THREE.RepeatWrapping;
      t.needsUpdate = true;
      resolve(t);
    }, undefined, reject);
  });
}

function circleLine(radius, segments = 256) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

function buildGraticule(step = 15, r = 1.0025) {
  const pos = [];
  const seg = 3;
  for (let lat = -75; lat <= 75; lat += step) {
    for (let lon = -180; lon < 180; lon += seg) {
      pos.push(...latLonToXYZ(lat, lon, r), ...latLonToXYZ(lat, lon + seg, r));
    }
  }
  for (let lon = -180; lon < 180; lon += step) {
    for (let lat = -90; lat < 90; lat += seg) {
      pos.push(...latLonToXYZ(lat, lon, r), ...latLonToXYZ(lat + seg, lon, r));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

// ---------------------------------------------------------------- main
export function createGlobe(container, userOpts = {}) {
  const opts = { ...DEFAULTS, ...userOpts };
  const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let autoRotate = opts.autoRotate && !reduceMotion;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab;';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  const CAM_Z = 6.2;
  camera.position.set(0, 0, CAM_Z);

  const sunDir = new THREE.Vector3(...opts.sunDirection).normalize();

  // world root that spins; everything geographic hangs off it
  const earthGroup = new THREE.Group();
  earthGroup.rotation.order = 'XYZ';
  scene.add(earthGroup);

  const loader = new THREE.TextureLoader();
  const T = opts.texturePath;

  // --- earth + clouds (meshes are turned -90deg so lon 0 sits on +Z, matching geo.js)
  const sphereGeo = new THREE.SphereGeometry(1, 128, 96);
  const earthMat = new THREE.ShaderMaterial({
    vertexShader: EARTH_VERT, fragmentShader: EARTH_FRAG,
    uniforms: {
      dayMap: { value: null }, nightMap: { value: null }, specMap: { value: null }, cloudMap: { value: null },
      sunDir: { value: sunDir }, exposure: { value: opts.exposure }, cloudShift: { value: 0 },
    },
  });
  const earth = new THREE.Mesh(sphereGeo, earthMat);
  earth.rotation.y = -Math.PI / 2;
  earthGroup.add(earth);

  const cloudMat = new THREE.ShaderMaterial({
    vertexShader: EARTH_VERT, fragmentShader: CLOUD_FRAG, transparent: true, depthWrite: false,
    uniforms: { cloudMap: { value: null }, sunDir: { value: sunDir }, opacity: { value: 0.48 } },
  });
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.011, 128, 96), cloudMat);
  clouds.rotation.y = -Math.PI / 2;
  earthGroup.add(clouds);

  // --- graticule
  if (opts.graticule) {
    const grat = new THREE.LineSegments(
      buildGraticule(),
      new THREE.LineBasicMaterial({ color: 0x8fc0ff, transparent: true, opacity: 0.07, depthWrite: false }),
    );
    earthGroup.add(grat);
  }

  // --- atmosphere (fixed to camera space, not spinning)
  const atmoMat = new THREE.ShaderMaterial({
    vertexShader: ATMO_VERT, fragmentShader: ATMO_FRAG, side: THREE.BackSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false,
    uniforms: { sunDir: { value: sunDir }, strength: { value: 0.7 } },
  });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.16, 96, 64), atmoMat);
  if (opts.atmosphere) {
    atmoMat.uniforms.strength.value = opts.atmosphereStrength;
    scene.add(atmo);
  }

  // --- orbit rings + satellites (stay in scene space, so they frame the globe while it spins)
  const orbitGroup = new THREE.Group();
  const orbiters = [];
  const crystals = [];
  const glassMat = new THREE.ShaderMaterial({
    vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
  });

  if (opts.rings) {
    const defs = [
      { r: 1.62, tilt: [-18 * DEG, 0, 8 * DEG], color: 0xf2a382, op: 0.55, speed: 0.20, phase: 0.6 },
      { r: 1.88, tilt: [24 * DEG, 0, -14 * DEG], color: 0x7fb4e6, op: 0.32, speed: -0.13, phase: 2.4 },
      { r: 1.34, tilt: [64 * DEG, 0, 30 * DEG], color: 0xf2ece1, op: 0.16, speed: 0.09, phase: 4.1 },
    ];
    for (const d of defs) {
      const holder = new THREE.Group();
      holder.rotation.set(...d.tilt);
      const line = new THREE.LineLoop(circleLine(d.r), new THREE.LineBasicMaterial({
        color: d.color, transparent: true, opacity: d.op, depthWrite: false,
      }));
      holder.add(line);
      const sat = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 16, 12),
        new THREE.MeshBasicMaterial({ color: d.color, toneMapped: false }),
      );
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 16, 12),
        new THREE.MeshBasicMaterial({ color: d.color, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      sat.add(halo);
      holder.add(sat);
      orbitGroup.add(holder);
      orbiters.push({ sat, r: d.r, speed: d.speed, phase: d.phase });
    }
  }

  if (opts.crystals) {
    const shardGeo = new THREE.OctahedronGeometry(1, 0);
    const edgesGeo = new THREE.EdgesGeometry(shardGeo);
    const defs = [
      { r: 1.55, ang: 3.55, y: -0.18, s: 0.075, stretch: 1.55, spin: 0.5, bob: 0.8 },
      { r: 2.05, ang: 0.35, y: -0.62, s: 0.048, stretch: 1.45, spin: -0.7, bob: 1.3 },
      { r: 1.95, ang: 2.2, y: 0.85, s: 0.034, stretch: 1.4, spin: 0.9, bob: 1.9 },
      { r: 1.7, ang: 5.4, y: 0.55, s: 0.026, stretch: 1.35, spin: -1.1, bob: 0.4 },
    ];
    for (const d of defs) {
      const g = new THREE.Group();
      const m = new THREE.Mesh(shardGeo, glassMat);
      const e = new THREE.LineSegments(edgesGeo, new THREE.LineBasicMaterial({ color: 0xeaf4ff, transparent: true, opacity: 0.55, depthWrite: false }));
      g.add(m, e);
      g.scale.set(d.s, d.s * d.stretch, d.s);
      orbitGroup.add(g);
      crystals.push({ g, ...d });
    }
  }
  scene.add(orbitGroup);

  // --- markers (children of earthGroup so they ride the surface)
  const markerRoot = new THREE.Group();
  earthGroup.add(markerRoot);
  let markerMap = new Map();
  const dotGeo = new THREE.SphereGeometry(0.0075, 16, 12);
  const ringGeo = new THREE.RingGeometry(0.014, 0.0165, 48);

  function setMarkers(list = []) {
    for (const m of markerMap.values()) { markerRoot.remove(m.group); m.group.traverse((o) => { if (o.material) o.material.dispose?.(); }); }
    markerMap = new Map();
    list.forEach((m, i) => {
      const group = new THREE.Group();
      const p = new THREE.Vector3(...latLonToXYZ(m.lat, m.lon, 1.004));
      group.position.copy(p);
      group.lookAt(p.clone().multiplyScalar(2));
      const color = new THREE.Color(m.color ?? 0xf2a382);
      const dot = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: 0xf2ece1, toneMapped: false }));
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      const glow = new THREE.Mesh(new THREE.CircleGeometry(0.034, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }));
      group.add(glow, ring, dot);
      markerRoot.add(group);
      markerMap.set(m.id ?? String(i), { group, ring, dot, glow, phase: i * 0.7, data: m, active: false });
    });
  }
  setMarkers(opts.markers);

  function setActiveMarker(id) {
    for (const [k, m] of markerMap) m.active = k === id;
  }

  // --- view state --------------------------------------------------------------
  const view = { rotX: opts.initialView.lat * DEG, rotY: -opts.initialView.lon * DEG, velX: 0, velY: 0 };
  const applyView = () => earthGroup.rotation.set(view.rotX, view.rotY, 0);
  applyView();
  let zoom = 1; let zoomTarget = 1;
  let fly = null;

  function flyTo(lat, lon, { duration = 1.6, zoom: z = 1 } = {}) {
    // shortest way around in longitude
    const targetY = -lon * DEG;
    let dy = ((targetY - view.rotY + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    const tx = Math.max(-1.2, Math.min(1.2, lat * DEG));
    zoomTarget = z;
    view.velX = view.velY = 0;
    if (!(duration > 0)) { // instant move (reduced motion): a zero duration would divide by zero in the frame loop
      fly = null; view.rotX = tx; view.rotY += dy; applyView();
      return;
    }
    fly = { t: 0, dur: duration, fx: view.rotX, fy: view.rotY, tx, dy };
  }

  // --- interaction -------------------------------------------------------------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pickSphere = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32));
  earthGroup.add(pickSphere); pickSphere.visible = false;
  let dragging = false, moved = 0, lastX = 0, lastY = 0, downX = 0, downY = 0;
  let hovering = false;

  function pick(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1));
    ray.setFromCamera(ndc, camera);
    pickSphere.visible = true;
    const hit = ray.intersectObject(pickSphere, false)[0];
    pickSphere.visible = false;
    if (!hit) return null;
    const local = earthGroup.worldToLocal(hit.point.clone());
    return xyzToLatLon(local.x, local.y, local.z);
  }

  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => {
    dragging = true; moved = 0; lastX = downX = e.clientX; lastY = downY = e.clientY;
    fly = null; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing';
  });
  el.addEventListener('pointermove', (e) => {
    if (dragging) {
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      moved += Math.abs(dx) + Math.abs(dy);
      const k = 0.0052 / zoom;
      view.rotY += dx * k; view.rotX += dy * k;
      view.rotX = Math.max(-1.25, Math.min(1.25, view.rotX));
      view.velY = dx * k * 60; view.velX = dy * k * 60;
      lastX = e.clientX; lastY = e.clientY;
    } else if (opts.onHover) {
      const p = pick(e.clientX, e.clientY);
      if (!!p !== hovering) { hovering = !!p; el.style.cursor = p ? 'pointer' : 'grab'; }
      opts.onHover(p);
    } else {
      const p = pick(e.clientX, e.clientY);
      if (!!p !== hovering) { hovering = !!p; el.style.cursor = p ? 'pointer' : 'grab'; }
    }
  });
  const end = (e) => {
    if (!dragging) return;
    dragging = false; el.style.cursor = hovering ? 'pointer' : 'grab';
    if (moved < 5 && opts.onPick) {
      const p = pick(e.clientX, e.clientY);
      if (p) opts.onPick(p);
    }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', () => { dragging = false; });
  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomTarget = Math.max(0.8, Math.min(2.4, zoomTarget * (e.deltaY < 0 ? 1.08 : 0.926)));
  }, { passive: false });

  // --- sizing ----------------------------------------------------------------------
  function resize() {
    const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
    renderer.setPixelRatio(Math.min(opts.maxPixelRatio, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the globe + rings fully visible on tall/narrow containers
    const fitH = 2.25;
    const vFov = camera.fov * DEG;
    const needDist = fitH / Math.tan(vFov / 2) / 2 / Math.min(1, camera.aspect);
    camera.position.z = Math.max(CAM_Z, needDist * 0.95);
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // --- loop ----------------------------------------------------------------------------
  let last = performance.now(), elapsed = 0;
  let raf = 0, running = true, ready = false;

  function frame() {
    raf = requestAnimationFrame(frame);
    if (!running) return;
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    elapsed += dt;
    const t = elapsed;

    if (fly) {
      fly.t += dt;
      const k = easeInOutCubic(Math.min(1, fly.t / fly.dur));
      view.rotX = fly.fx + (fly.tx - fly.fx) * k;
      view.rotY = fly.fy + fly.dy * k;
      if (fly.t >= fly.dur) fly = null;
    } else if (!dragging) {
      view.rotY += view.velY * dt; view.rotX += view.velX * dt;
      view.velY *= Math.pow(0.04, dt); view.velX *= Math.pow(0.04, dt);
      view.rotX = Math.max(-1.25, Math.min(1.25, view.rotX));
      if (autoRotate && Math.abs(view.velY) < 0.05) view.rotY -= opts.rotateSpeed * dt;
    }
    applyView();

    zoom += (zoomTarget - zoom) * Math.min(1, dt * 4);
    camera.zoom = zoom; camera.updateProjectionMatrix();

    clouds.rotation.y = -Math.PI / 2 + t * 0.006;
    earthMat.uniforms.cloudShift.value = -(t * 0.006) / (Math.PI * 2);
    glassMat.uniforms.t.value = t;

    for (const o of orbiters) {
      const a = o.phase + t * o.speed;
      o.sat.position.set(Math.cos(a) * o.r, 0, Math.sin(a) * o.r);
    }
    orbitGroup.rotation.y = t * 0.012;
    for (const c of crystals) {
      const a = c.ang + t * 0.03 * (c.spin > 0 ? 1 : -1);
      c.g.position.set(Math.cos(a) * c.r, c.y + Math.sin(t * 0.6 + c.bob * 3) * 0.035, Math.sin(a) * c.r);
      c.g.rotation.set(t * 0.2 * c.spin, t * 0.35 * c.spin, t * 0.1);
    }

    for (const m of markerMap.values()) {
      const p = ((t * 0.55 + m.phase) % 1.6) / 1.6;
      const s = 1 + p * (m.active ? 3.2 : 2.2);
      m.ring.scale.setScalar(s);
      m.ring.material.opacity = (1 - p) * (m.active ? 0.95 : 0.6);
      m.glow.material.opacity = m.active ? 0.38 : 0.2;
    }

    renderer.render(scene, camera);
    opts.onFrame?.();
  }

  // --- load textures, then start ---------------------------------------------------------------
  const loaded = Promise.all([
    loadTexture(loader, T + 'earth_day_4096.jpg', { renderer }),
    loadTexture(loader, T + 'earth_night_2048.jpg', { renderer }),
    loadTexture(loader, T + 'earth_spec_2048.png', { srgb: false, renderer }),
    loadTexture(loader, T + 'earth_clouds_2048.png', { renderer }),
  ]).then(([day, night, spec, cloud]) => {
    earthMat.uniforms.dayMap.value = day;
    earthMat.uniforms.nightMap.value = night;
    earthMat.uniforms.specMap.value = spec;
    earthMat.uniforms.cloudMap.value = cloud;
    cloudMat.uniforms.cloudMap.value = cloud;
    ready = true;
    container.dataset.ready = 'true';
    opts.onReady?.();
  });
  loaded.catch((err) => { container.dataset.error = String(err?.message || err); console.error('[globe] texture load failed', err); });

  frame();

  return {
    ready: () => loaded,
    flyTo,
    setMarkers,
    setActiveMarker,
    setAutoRotate(v) { autoRotate = !!v && !reduceMotion; },
    pause() { running = false; },
    resume() { running = true; last = performance.now(); },
    zoomTo(z) { zoomTarget = Math.max(0.8, Math.min(2.4, z)); },
    getView() { // lat/lon currently facing the camera
      const w = earthGroup.worldToLocal(new THREE.Vector3(0, 0, 1).multiplyScalar(1));
      return xyzToLatLon(w.x, w.y, w.z);
    },
    resize,
    // where a lat/lon sits on screen right now (client pixels), and whether it faces the viewer
    project(lat, lon) {
      const local = new THREE.Vector3(...latLonToXYZ(lat, lon, 1.004));
      const world = earthGroup.localToWorld(local.clone());
      const centre = earthGroup.getWorldPosition(new THREE.Vector3());
      const facing = world.clone().sub(centre).dot(camera.position.clone().sub(world)) > 0;
      const ndc = world.clone().project(camera);
      const rect = renderer.domElement.getBoundingClientRect();
      return { x: rect.left + (ndc.x + 1) / 2 * rect.width, y: rect.top + (1 - ndc.y) / 2 * rect.height, visible: facing };
    },
    renderer, scene, camera,
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect();
      scene.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { Object.values(x.uniforms || {}).forEach((u) => u.value?.isTexture && u.value.dispose()); x.dispose(); }); });
      renderer.dispose(); renderer.domElement.remove();
    },
  };
}
