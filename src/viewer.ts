import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Sky } from "three/addons/objects/Sky.js";
import {
  buildFurniture,
  buildGreenhouseGlass,
  buildGreenhousePlants,
  buildHeroTech,
  buildLandscape,
  buildScreenCage,
  buildNightLights,
  buildPoolAndSpa,
  buildWinterAccents,
  wx,
  wz,
  type ArchMats,
} from "./archviz";
import { LIGHTS, RADIANT_ZONES, RECEPTACLES, serpentine } from "./mep";
import {
  DOOR_H,
  ROOF_PLATES,
  ROOMS,
  SLIDER_H,
  WALL_H,
  WALL_T,
  WALLS,
  type Opening,
  type Room,
  type WallSeg,
} from "./plan";
import {
  applyMaps,
  concreteTexture,
  drywallTexture,
  epoxyTexture,
  gravelTexture,
  paverTexture,
  solarTexture,
  stuccoTexture,
  tileTexture,
  woodTexture,
} from "./textures";

export type LayerId = "realistic" | "wireframe" | "plumbing" | "electrical" | "hvac" | "dimensions" | "landscape";
export type TimeOfDay = "day" | "golden" | "night";
export type Season = "spring" | "summer" | "fall" | "winter";

export interface ViewerHandle {
  setLayer: (id: LayerId, on: boolean) => void;
  setCutaway: (on: boolean) => void;
  setPreset: (name: string) => void;
  setTimeOfDay: (mode: TimeOfDay) => void;
  setSunAngle: (value: number) => void;
  setSeason: (season: Season) => void;
  setWalkthrough: (on: boolean) => void;
  resize: () => void;
  dispose: () => void;
}

interface Inspectable {
  title: string;
  lines: string[];
}

export function createViewer(
  canvas: HTMLCanvasElement,
  labelRoot: HTMLElement,
  onInspect: (info: Inspectable | null) => void,
): ViewerHandle {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const labelRenderer = new CSS2DRenderer({ element: labelRoot });
  labelRenderer.domElement.style.position = "absolute";
  labelRenderer.domElement.style.inset = "0";
  labelRenderer.domElement.style.pointerEvents = "none";

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#8ea0b0");
  scene.fog = new THREE.Fog("#8ea0b0", 140, 260);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const sky = new Sky();
  sky.scale.setScalar(450);
  scene.add(sky);
  const skyUniforms = sky.material.uniforms;
  skyUniforms.turbidity.value = 4;
  skyUniforms.rayleigh.value = 1.6;
  skyUniforms.mieCoefficient.value = 0.005;
  skyUniforms.mieDirectionalG.value = 0.8;

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 500);
  camera.position.set(62, 78, 74);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.set(0, 1, -2);
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 8;
  controls.maxDistance = 220;
  controls.screenSpacePanning = true;

  const hemi = new THREE.HemisphereLight("#f4efe6", "#6d7c6a", 0.7);
  scene.add(hemi);
  const fill = new THREE.PointLight("#fff4e4", 10, 70, 1.6);
  fill.position.set(0, 7, 4);
  scene.add(fill);
  const patioFill = new THREE.PointLight("#eef6ff", 8, 55, 1.7);
  patioFill.position.set(0, 7, -8);
  scene.add(patioFill);
  const sun = new THREE.DirectionalLight("#fff6e8", 1.55);
  sun.position.set(40, 70, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -52;
  sun.shadow.camera.right = 52;
  sun.shadow.camera.top = 52;
  sun.shadow.camera.bottom = -52;
  sun.shadow.camera.near = 8;
  sun.shadow.camera.far = 180;
  sun.shadow.bias = -0.00025;
  scene.add(sun);

  const realistic = new THREE.Group();
  const landscape = new THREE.Group();
  const winterFx = new THREE.Group();
  const architecture = new THREE.Group();
  const wire = new THREE.Group();
  const plumbing = new THREE.Group();
  const electrical = new THREE.Group();
  const hvac = new THREE.Group();
  const dimensions = new THREE.Group();
  const roofGroup = new THREE.Group();
  const screenRoof = new THREE.Group();
  scene.add(realistic, landscape, winterFx, wire, plumbing, electrical, hvac, dimensions);
  realistic.add(architecture, roofGroup, screenRoof);

  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(48, 50, 0.7, 48),
    new THREE.MeshStandardMaterial({ color: "#e4dfd6", roughness: 0.9 }),
  );
  plinth.position.set(0, -0.4, -2);
  plinth.receiveShadow = true;
  plinth.visible = false;
  scene.add(plinth);

  const pickables: THREE.Object3D[] = [];
  const flowMarkers: { mesh: THREE.Mesh; curve: THREE.Curve<THREE.Vector3>; speed: number; t: number }[] = [];

  const wood = woodTexture();
  const tile = tileTexture();
  const paver = paverTexture();
  const epoxy = epoxyTexture();
  const stucco = stuccoTexture();
  const drywall = drywallTexture();
  const solarMaps = solarTexture();

  const mats = {
    wall: applyMaps(new THREE.MeshStandardMaterial({ color: "#f3f0ea", roughness: 0.9, metalness: 0 }), drywall, 0.012),
    wallExt: applyMaps(new THREE.MeshStandardMaterial({ color: "#e8e3da", roughness: 0.92, metalness: 0 }), stucco, 0.018),
    glass: new THREE.MeshPhysicalMaterial({
      color: "#e7f2f4",
      transparent: true,
      opacity: 0.18,
      roughness: 0.06,
      metalness: 0,
      transmission: 0.78,
      thickness: 0.12,
      ior: 1.42,
      clearcoat: 0.7,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.7,
    }),
    frost: new THREE.MeshPhysicalMaterial({
      color: "#eef3f2",
      transparent: true,
      opacity: 0.48,
      roughness: 0.46,
      metalness: 0,
      transmission: 0.22,
      thickness: 0.16,
      clearcoat: 0.25,
    }),
    roof: new THREE.MeshStandardMaterial({ color: "#d9d3c8", roughness: 0.88 }),
    solar: applyMaps(
      new THREE.MeshStandardMaterial({ color: "#2c333c", metalness: 0.42, roughness: 0.32 }),
      solarMaps,
      0.02,
    ),
    solarFrame: new THREE.MeshStandardMaterial({ color: "#8d9196", metalness: 0.62, roughness: 0.34 }),
    oak: applyMaps(new THREE.MeshStandardMaterial({ color: "#dbc7aa", roughness: 0.78, metalness: 0 }), wood, 0.02),
    tile: applyMaps(new THREE.MeshStandardMaterial({ color: "#e5dac7", roughness: 0.72, metalness: 0 }), tile, 0.015),
    concrete: applyMaps(new THREE.MeshStandardMaterial({ color: "#d5d2cc", roughness: 0.7, metalness: 0 }), epoxy, 0.012),
    paver: applyMaps(new THREE.MeshStandardMaterial({ color: "#e6e0d6", roughness: 0.86, metalness: 0 }), paver, 0.02),
    metal: new THREE.MeshStandardMaterial({ color: "#9aa0a6", metalness: 0.7, roughness: 0.32 }),
    dark: new THREE.MeshStandardMaterial({ color: "#2a2e33", roughness: 0.48, metalness: 0.28 }),
    frame: new THREE.MeshStandardMaterial({ color: "#3a3f45", metalness: 0.55, roughness: 0.36 }),
    door: applyMaps(new THREE.MeshStandardMaterial({ color: "#cbb28f", roughness: 0.8, metalness: 0 }), wood, 0.015),
    accent: applyMaps(new THREE.MeshStandardMaterial({ color: "#e5dac7", roughness: 0.8, metalness: 0 }), wood, 0.015),
    plant: new THREE.MeshStandardMaterial({ color: "#7d8a68", roughness: 0.9, metalness: 0 }),
    car: new THREE.MeshStandardMaterial({ color: "#3a3f45", metalness: 0.45, roughness: 0.38 }),
    fabric: new THREE.MeshStandardMaterial({ color: "#cbb28f", roughness: 0.9, metalness: 0 }),
    linen: new THREE.MeshStandardMaterial({ color: "#e5dac7", roughness: 0.88, metalness: 0 }),
    steel: new THREE.MeshStandardMaterial({ color: "#8e949a", metalness: 0.72, roughness: 0.3 }),
    cabinet: new THREE.MeshStandardMaterial({ color: "#f7f5f1", roughness: 0.84, metalness: 0 }),
    counter: new THREE.MeshStandardMaterial({ color: "#3a3d42", roughness: 0.42, metalness: 0.08 }),
    trim: new THREE.MeshStandardMaterial({ color: "#f3f0ea", roughness: 0.86, metalness: 0 }),
    glow: new THREE.MeshStandardMaterial({ color: "#fff1d2", emissive: "#ffcc88", emissiveIntensity: 0.15, roughness: 0.4 }),
    led: new THREE.MeshStandardMaterial({ color: "#7dffb0", emissive: "#3dff88", emissiveIntensity: 0.8, roughness: 0.3 }),
    poolLed: new THREE.MeshStandardMaterial({ color: "#7ee7ff", emissive: "#39d0ff", emissiveIntensity: 0.2, roughness: 0.3 }),
  };

  const grass = new THREE.MeshStandardMaterial({ color: "#cfc8bb", roughness: 0.94, metalness: 0 });
  const gravel = applyMaps(new THREE.MeshStandardMaterial({ color: "#d8d2c8", roughness: 0.92, metalness: 0 }), gravelTexture(), 0.03);
  const driveway = applyMaps(new THREE.MeshStandardMaterial({ color: "#d5d2cc", roughness: 0.78, metalness: 0 }), concreteTexture(), 0.015);

  buildLandscape(landscape, mats as ArchMats, grass, gravel, driveway);
  buildGreenhousePlants(landscape, mats as ArchMats, pickables);
  buildWinterAccents(winterFx);
  buildFloors(realistic, mats, pickables);
  buildWalls(architecture, mats, pickables);
  buildRoof(roofGroup, mats);
  buildGreenhouseGlass(realistic, roofGroup, mats as ArchMats, pickables);
  buildScreenCage(realistic, screenRoof, mats as ArchMats);
  const waters = buildPoolAndSpa(realistic, mats as ArchMats, pickables);
  buildFurniture(realistic, mats as ArchMats);
  buildHeroTech(realistic, mats as ArchMats, pickables);
  const nightLights = buildNightLights(realistic, mats as ArchMats);
  buildWireframe(wire);
  buildPlumbing(plumbing, flowMarkers);
  buildElectrical(electrical);
  buildHvac(hvac);
  buildDimensions(dimensions);

  let timeMode: TimeOfDay = "day";
  let season: Season = "summer";
  const seasonSun: Record<Season, number> = { spring: 0.52, summer: 0.78, fall: 0.34, winter: 0.22 };
  const foliageColor: Record<Season, string> = {
    spring: "#9aaa86",
    summer: "#7d8a68",
    fall: "#b08968",
    winter: "#d5d0c6",
  };
  const groundColor: Record<Season, string> = {
    spring: "#d5d2c6",
    summer: "#cfc8bb",
    fall: "#d4c4ae",
    winter: "#e4e0d8",
  };
  const applySeasonLook = () => {
    mats.plant.color.set(foliageColor[season]);
    grass.color.set(groundColor[season]);
    winterFx.visible = season === "winter" && layers.landscape;
    mats.poolLed.emissiveIntensity = season === "winter" || timeMode !== "day" ? 1.8 : 0.15;
    mats.glow.emissiveIntensity = season === "winter" ? Math.max(mats.glow.emissiveIntensity, 0.7) : mats.glow.emissiveIntensity;
  };
  const applyTime = (mode: TimeOfDay, sunT?: number) => {
    timeMode = mode;
    const night = mode === "night";
    const golden = mode === "golden";
    const elev = sunT ?? (night ? -0.08 : golden ? 0.12 : seasonSun[season]);
    const phi = THREE.MathUtils.degToRad(90 - elev * 78);
    const theta = THREE.MathUtils.degToRad(golden ? 250 : night ? 300 : 160);
    const sunPos = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
    skyUniforms.sunPosition.value.copy(sunPos);
    sun.position.copy(sunPos).multiplyScalar(90);
    sun.color.set(night ? "#9bb0d0" : golden ? "#ffb066" : "#fff6e8");
    sun.intensity = night ? 0.1 : golden ? 1.05 : 1.25;
    hemi.intensity = night ? 0.14 : golden ? 0.38 : 0.62;
    hemi.color.set(night ? "#6d7ea0" : golden ? "#ffd2a1" : "#f7f1e6");
    fill.intensity = night ? 1.4 : 5;
    patioFill.intensity = night ? 0.9 : 3.5;
    renderer.toneMappingExposure = night ? 0.64 : golden ? 0.94 : 1.02;
    scene.environmentIntensity = night ? 0.14 : golden ? 0.42 : 0.7;
    const fogColor = night ? "#14181e" : golden ? "#e2c2a0" : "#ddd6cc";
    scene.fog = new THREE.Fog(fogColor, night ? 100 : 150, night ? 240 : 300);
    scene.background = new THREE.Color(fogColor);
    sky.visible = false;
    const lightsOn = night || golden;
    nightLights.visible = lightsOn && layers.realistic;
    mats.glow.emissiveIntensity = lightsOn || season === "winter" ? 1.4 : 0.12;
    mats.poolLed.emissiveIntensity = lightsOn || season === "winter" ? 2.2 : 0.15;
    mats.led.emissiveIntensity = night ? 1.4 : 0.7;
    if (season === "winter" && !night) {
      scene.fog = new THREE.Fog("#e4e0d8", 140, 280);
      scene.background = new THREE.Color("#e4e0d8");
    }
    applySeasonLook();
  };

  const layers: Record<LayerId, boolean> = {
    realistic: true,
    wireframe: false,
    plumbing: false,
    electrical: false,
    hvac: false,
    dimensions: true,
    landscape: true,
  };
  let cutaway = false;

  function applyLayers(): void {
    realistic.visible = layers.realistic || layers.wireframe;
    realistic.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.userData.keepSolid) return;
      if (obj instanceof THREE.Mesh && layers.wireframe && !layers.realistic) {
        obj.visible = false;
      } else if (obj instanceof THREE.Mesh) {
        obj.visible = true;
      }
    });
    architecture.traverse((obj) => {
      if (obj.userData.clayEdge) obj.visible = layers.realistic;
    });
    const mepOn = layers.plumbing || layers.electrical || layers.hvac;
    roofGroup.visible = !cutaway && (layers.realistic || layers.wireframe);
    screenRoof.visible = !cutaway && layers.realistic;
    roofGroup.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const mat = obj.material;
      if (Array.isArray(mat)) return;
      if (mat instanceof THREE.MeshPhysicalMaterial) {
        mat.transparent = true;
        mat.opacity = mepOn ? 0.08 : 0.18;
        mat.depthWrite = false;
        return;
      }
      mat.transparent = mepOn;
      mat.opacity = mepOn ? 0.12 : 1;
      mat.depthWrite = !mepOn;
    });
    wire.visible = layers.wireframe;
    plumbing.visible = layers.plumbing;
    electrical.visible = layers.electrical;
    hvac.visible = layers.hvac;
    dimensions.visible = layers.dimensions;
    labelRoot.style.display = layers.dimensions ? "block" : "none";
    architecture.scale.y = 1;
    sky.visible = false;
    landscape.visible = layers.landscape && (layers.realistic || layers.wireframe);
    plinth.visible = !layers.landscape;
    applyTime(timeMode);
  }
  applyLayers();

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0;
  let downY = 0;

  canvas.addEventListener("pointerdown", (e) => {
    downX = e.clientX;
    downY = e.clientY;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    const hit = hits.find((h) => h.object.userData.inspect);
    if (!hit) {
      onInspect(null);
      return;
    }
    onInspect(hit.object.userData.inspect as Inspectable);
  });

  let camAnim: { from: THREE.Vector3; to: THREE.Vector3; tFrom: THREE.Vector3; tTo: THREE.Vector3; t: number } | null = null;

  function setPreset(name: string): void {
    const presets: Record<string, { pos: [number, number, number]; target: [number, number, number]; cut?: boolean }> = {
      isometric: { pos: [62, 78, 74], target: [0, 1, -2] },
      top: { pos: [0, 145, 6], target: [0, 0, -2] },
      pool: { pos: [0, 20, -34], target: [0, 3.2, -4] },
      compute: { pos: [-28, 20, 40], target: [-31, 2, 16], cut: true },
      solar: { pos: [18, 92, 52], target: [0, 8, 2] },
      interior: { pos: [26, 38, 30], target: [16, 1.2, 4], cut: true },
    };
    const p = presets[name] ?? presets.isometric;
    if (p.cut) cutaway = true;
    camAnim = {
      from: camera.position.clone(),
      to: new THREE.Vector3(...p.pos),
      tFrom: controls.target.clone(),
      tTo: new THREE.Vector3(...p.target),
      t: 0,
    };
    applyLayers();
  }

  const clock = new THREE.Clock();
  let raf = 0;
  let walking = false;
  let walkYaw = Math.PI;
  let walkPitch = 0;
  let lookDrag = false;
  let lookX = 0;
  let lookY = 0;
  const keys = new Set<string>();
  const orbitPose = { pos: camera.position.clone(), target: controls.target.clone() };
  const EYE = 5.5;

  function applyWalkLook(): void {
    const dir = new THREE.Vector3(
      Math.sin(walkYaw) * Math.cos(walkPitch),
      Math.sin(walkPitch),
      Math.cos(walkYaw) * Math.cos(walkPitch),
    );
    camera.lookAt(camera.position.clone().add(dir));
  }

  function setWalkthrough(on: boolean): void {
    if (on === walking) return;
    walking = on;
    camAnim = null;
    if (on) {
      orbitPose.pos.copy(camera.position);
      orbitPose.target.copy(controls.target);
      controls.enabled = false;
      camera.position.set(wx(40), EYE, wz(5.5));
      walkYaw = Math.PI;
      walkPitch = -0.16;
      applyWalkLook();
      canvas.style.cursor = "grab";
    } else {
      controls.enabled = true;
      camera.position.copy(orbitPose.pos);
      controls.target.copy(orbitPose.target);
      controls.update();
      canvas.style.cursor = "";
      keys.clear();
    }
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && walking) {
      setWalkthrough(false);
      canvas.dispatchEvent(new CustomEvent("freehouse-walk", { detail: false }));
      return;
    }
    if (!walking) return;
    keys.add(e.key.toLowerCase());
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) e.preventDefault();
  };
  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.key.toLowerCase());
  };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  canvas.addEventListener("pointerdown", (e) => {
    if (!walking) return;
    lookDrag = true;
    lookX = e.clientX;
    lookY = e.clientY;
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!walking || !lookDrag) return;
    walkYaw -= (e.clientX - lookX) * 0.005;
    walkPitch = Math.max(-1.1, Math.min(1.1, walkPitch - (e.clientY - lookY) * 0.004));
    lookX = e.clientX;
    lookY = e.clientY;
    applyWalkLook();
  });
  const endLook = () => {
    lookDrag = false;
    if (walking) canvas.style.cursor = "grab";
  };
  canvas.addEventListener("pointerup", endLook);
  canvas.addEventListener("pointerleave", endLook);

  function stepWalk(dt: number): void {
    const speed = 14;
    const turn = 1.8;
    if (keys.has("arrowleft")) walkYaw += turn * dt;
    if (keys.has("arrowright")) walkYaw -= turn * dt;
    const forward = new THREE.Vector3(Math.sin(walkYaw), 0, Math.cos(walkYaw));
    const right = new THREE.Vector3(Math.cos(walkYaw), 0, -Math.sin(walkYaw));
    const next = camera.position.clone();
    if (keys.has("arrowup") || keys.has("w")) next.addScaledVector(forward, speed * dt);
    if (keys.has("arrowdown") || keys.has("s")) next.addScaledVector(forward, -speed * dt);
    if (keys.has("a")) next.addScaledVector(right, -speed * dt);
    if (keys.has("d")) next.addScaledVector(right, speed * dt);
    next.x = Math.max(-46, Math.min(46, next.x));
    next.z = Math.max(-40, Math.min(36, next.z));
    next.y = EYE;
    if (canWalk(next.x + 40, 30 - next.z)) camera.position.copy(next);
    else {
      const slideX = camera.position.clone();
      slideX.x = next.x;
      slideX.y = EYE;
      const slideZ = camera.position.clone();
      slideZ.z = next.z;
      slideZ.y = EYE;
      if (canWalk(slideX.x + 40, 30 - slideX.z)) camera.position.copy(slideX);
      else if (canWalk(slideZ.x + 40, 30 - slideZ.z)) camera.position.copy(slideZ);
    }
    applyWalkLook();
  }

  function canWalk(planX: number, planY: number): boolean {
    const radius = 0.7;
    for (const wall of WALLS) {
      const dx = wall.x2 - wall.x1;
      const dy = wall.y2 - wall.y1;
      const len = Math.hypot(dx, dy);
      if (len < 0.05) continue;
      const ux = dx / len;
      const uy = dy / len;
      const relX = planX - wall.x1;
      const relY = planY - wall.y1;
      const along = relX * ux + relY * uy;
      const dist = Math.abs(relX * uy - relY * ux);
      if (along < -radius || along > len + radius || dist > WALL_T / 2 + radius) continue;
      const openings = wall.openings ?? [];
      const inOpening = openings.some((op) => {
        if (op.kind === "window") return false;
        const a = op.at + 0.15;
        const b = op.at + op.width - 0.15;
        return along >= a && along <= b;
      });
      if (!inOpening) return false;
    }
    return true;
  }

  function frame(): void {
    raf = requestAnimationFrame(frame);
    const dt = clock.getDelta();
    const t = clock.elapsedTime;
    if (walking) stepWalk(dt);
    else controls.update();
    if (camAnim && !walking) {
      camAnim.t = Math.min(1, camAnim.t + dt * 1.6);
      const k = 1 - Math.pow(1 - camAnim.t, 3);
      camera.position.lerpVectors(camAnim.from, camAnim.to, k);
      controls.target.lerpVectors(camAnim.tFrom, camAnim.tTo, k);
      if (camAnim.t >= 1) camAnim = null;
    }
    waters.pool.position.y = 0.28 + Math.sin(t * 1.4) * 0.02;
    waters.spa.position.y = 1.45 + Math.sin(t * 1.8) * 0.015;
    const poolMat = waters.pool.material as THREE.MeshPhysicalMaterial;
    poolMat.opacity = 0.68 + Math.sin(t * 1.7) * 0.04;
    for (const marker of flowMarkers) {
      marker.t = (marker.t + dt * marker.speed) % 1;
      marker.mesh.position.copy(marker.curve.getPointAt(marker.t));
    }
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
  }

  function resize(): void {
    const parent = canvas.parentElement;
    const w = parent?.clientWidth || canvas.clientWidth || 800;
    const h = parent?.clientHeight || canvas.clientHeight || 600;
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    labelRenderer.setSize(w, h);
  }

  resize();
  frame();

  return {
    setLayer(id, on) {
      layers[id] = on;
      if (id === "realistic" && on) layers.wireframe = layers.wireframe;
      applyLayers();
    },
    setCutaway(on) {
      cutaway = on;
      applyLayers();
    },
    setPreset,
    setTimeOfDay(mode) {
      applyTime(mode);
    },
    setSunAngle(value) {
      const t = Math.max(0, Math.min(1, value));
      const mode: TimeOfDay = t < 0.18 ? "night" : t < 0.42 ? "golden" : "day";
      applyTime(mode, t);
    },
    setSeason(next) {
      season = next;
      applyTime(timeMode);
    },
    setWalkthrough,
    resize,
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      controls.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}

function roomMaterial(room: Room, mats: Record<string, THREE.Material>): THREE.Material {
  if (room.kind === "wet") return mats.tile;
  if (room.kind === "garage" || room.kind === "service") return mats.concrete;
  if (room.kind === "outdoor") return mats.paver;
  if (room.id === "kitchen") return mats.oak;
  if (room.kind === "glass") return mats.paver;
  return mats.oak;
}

function buildFloors(
  group: THREE.Group,
  mats: Record<string, THREE.Material>,
  pickables: THREE.Object3D[],
): void {
  for (const room of ROOMS) {
    if (room.id === "pool") continue;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(room.w - 0.15, 0.12, room.d - 0.15), roomMaterial(room, mats));
    mesh.position.set(wx(room.x + room.w / 2), 0.02, wz(room.y + room.d / 2));
    mesh.receiveShadow = true;
    mesh.userData.inspect = inspectRoom(room);
    group.add(mesh);
    pickables.push(mesh);

    const label = document.createElement("div");
    label.className = "room-label";
    label.textContent = room.name;
    const obj = new CSS2DObject(label);
    const labelY = room.id === "patio" ? room.y + 3.2 : room.y + room.d / 2;
    obj.position.set(wx(room.x + room.w / 2), 1.4, wz(labelY));
    group.add(obj);
  }
}

function inspectRoom(room: Room): Inspectable {
  return {
    title: room.name,
    lines: [
      `${room.w}' × ${room.d}' · ${(room.w * room.d).toFixed(0)} sq ft`,
      `Thermal role: ${room.thermal}`,
      room.finish,
      room.summary,
      ...room.specs,
    ],
  };
}

function buildWalls(
  group: THREE.Group,
  mats: Record<string, THREE.Material>,
  pickables: THREE.Object3D[],
): void {
  for (const seg of WALLS) {
    const len = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
    if (len < 0.05) continue;
    if (isGreenhouseWall(seg)) continue;
    const low = isPatioWall(seg);
    const height = low ? 3.2 : WALL_H;
    const pieces = splitWall(seg, height);
    for (const piece of pieces) {
      const mat = seg.exterior ? mats.wallExt : mats.wall;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(piece.length, piece.height, WALL_T), mat);
      mesh.position.set(wx(piece.cx), piece.y, wz(piece.cy));
      mesh.rotation.y = piece.rot;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.wall = true;
      group.add(mesh);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(mesh.geometry),
        new THREE.LineBasicMaterial({ color: "#968f84", transparent: true, opacity: 0.55 }),
      );
      edges.position.copy(mesh.position);
      edges.rotation.copy(mesh.rotation);
      edges.userData.clayEdge = true;
      group.add(edges);
      if (!low && piece.height > 2) {
        const base = new THREE.Mesh(new THREE.BoxGeometry(piece.length, 0.28, WALL_T + 0.04), mats.trim);
        base.position.set(wx(piece.cx), 0.16, wz(piece.cy));
        base.rotation.y = piece.rot;
        group.add(base);
      }
    }
    if (low) continue;
    for (const placed of placedOpenings(seg)) {
      if (placed.op.kind === "window") addWindow(group, mats, pickables, placed);
      else if (placed.op.kind === "slider") addSlider(group, mats, pickables, placed);
      else if (placed.op.kind === "door") addDoor(group, mats, pickables, placed);
      else if (placed.op.kind === "garage") addGarageDoor(group, mats, placed);
    }
  }
}

function isPatioWall(_seg: WallSeg): boolean {
  return false;
}

function isGreenhouseWall(seg: WallSeg): boolean {
  return Math.min(seg.y1, seg.y2) >= 50 && Math.max(seg.x1, seg.x2) <= 15;
}

interface WallPiece {
  cx: number;
  cy: number;
  length: number;
  height: number;
  y: number;
  rot: number;
}

interface PlacedOpening {
  op: Opening;
  cx: number;
  cy: number;
  yaw: number;
  width: number;
  hx: number;
  hy: number;
}

function wallAxes(seg: WallSeg): { len: number; ux: number; uy: number; yaw: number } {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const len = Math.hypot(dx, dy) || 1;
  return { len, ux: dx / len, uy: dy / len, yaw: Math.atan2(-(seg.y2 - seg.y1), seg.x2 - seg.x1) };
}

function placedOpenings(seg: WallSeg): PlacedOpening[] {
  const { len, ux, uy, yaw } = wallAxes(seg);
  return [...(seg.openings ?? [])]
    .sort((a, b) => a.at - b.at)
    .map((op) => {
      const a = Math.max(0, op.at);
      const b = Math.min(len, op.at + op.width);
      const mid = a + (b - a) / 2;
      return {
        op,
        cx: seg.x1 + ux * mid,
        cy: seg.y1 + uy * mid,
        yaw,
        width: b - a,
        hx: seg.x1 + ux * a,
        hy: seg.y1 + uy * a,
      };
    })
    .filter((p) => p.width > 0.2);
}

function splitWall(seg: WallSeg, fullH: number): WallPiece[] {
  const { len, ux, uy, yaw } = wallAxes(seg);
  const openings = [...(seg.openings ?? [])].sort((a, b) => a.at - b.at);
  const pieces: WallPiece[] = [];
  let cursor = 0;
  const pointAt = (dist: number) => ({
    x: seg.x1 + ux * dist,
    y: seg.y1 + uy * dist,
  });
  const pushSolid = (a: number, b: number, h: number, y: number) => {
    if (b - a < 0.05 || h < 0.05) return;
    const mid = pointAt((a + b) / 2);
    pieces.push({ cx: mid.x, cy: mid.y, length: b - a, height: h, y, rot: yaw });
  };
  for (const op of openings) {
    const a = Math.max(0, op.at);
    const b = Math.min(len, op.at + op.width);
    pushSolid(cursor, a, fullH, fullH / 2);
    const sill = op.sill ?? 0;
    const oh = op.height ?? (op.kind === "window" ? 4.75 : op.kind === "door" ? DOOR_H : SLIDER_H);
    if (sill > 0) pushSolid(a, b, sill, sill / 2);
    const headBase = sill + oh;
    if (headBase < fullH) pushSolid(a, b, fullH - headBase, headBase + (fullH - headBase) / 2);
    cursor = b;
  }
  pushSolid(cursor, len, fullH, fullH / 2);
  return pieces;
}

function addOrientedBox(
  group: THREE.Group,
  mat: THREE.Material,
  cx: number,
  y: number,
  cy: number,
  yaw: number,
  length: number,
  height: number,
  depth: number,
  shadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(length, height, depth), mat);
  mesh.position.set(wx(cx), y, wz(cy));
  mesh.rotation.y = yaw;
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addWindow(
  group: THREE.Group,
  mats: Record<string, THREE.Material>,
  pickables: THREE.Object3D[],
  placed: PlacedOpening,
): void {
  const sill = placed.op.sill ?? 3;
  const height = placed.op.height ?? 4.75;
  const frame = 0.14;
  const glassMat = placed.op.frosted ? mats.frost : mats.glass;
  const midY = sill + height / 2;
  addOrientedBox(group, mats.frame, placed.cx, sill + frame / 2, placed.cy, placed.yaw, placed.width, frame, WALL_T + 0.06);
  addOrientedBox(group, mats.frame, placed.cx, sill + height - frame / 2, placed.cy, placed.yaw, placed.width, frame, WALL_T + 0.06);
  const { ux, uy } = axesFromYaw(placed.yaw);
  const jamb = placed.width / 2 - frame / 2;
  addOrientedBox(group, mats.frame, placed.cx - ux * jamb, midY, placed.cy - uy * jamb, placed.yaw, frame, height, WALL_T + 0.06);
  addOrientedBox(group, mats.frame, placed.cx + ux * jamb, midY, placed.cy + uy * jamb, placed.yaw, frame, height, WALL_T + 0.06);
  if (placed.width >= 3.4) {
    addOrientedBox(group, mats.frame, placed.cx, midY, placed.cy, placed.yaw, 0.08, height - frame * 2, 0.1, false);
  }
  if (height >= 3.6) {
    addOrientedBox(group, mats.frame, placed.cx, midY, placed.cy, placed.yaw, placed.width - frame * 2, 0.08, 0.1, false);
  }
  const glass = addOrientedBox(
    group,
    glassMat,
    placed.cx,
    midY,
    placed.cy,
    placed.yaw,
    Math.max(0.3, placed.width - frame * 2),
    Math.max(0.3, height - frame * 2),
    0.06,
    false,
  );
  glass.userData.inspect = {
    title: placed.op.frosted ? "Frosted bath window" : "Residential window",
    lines: placed.op.frosted
      ? [`Sill ${sill}' · head ${(sill + height).toFixed(2)}'`, "Obscure glass for privacy"]
      : [`Sill ${sill}' · head ${(sill + height).toFixed(2)}'`, "Frame, mullion, and insulated glass"],
  };
  pickables.push(glass);
}

function addSlider(
  group: THREE.Group,
  mats: Record<string, THREE.Material>,
  pickables: THREE.Object3D[],
  placed: PlacedOpening,
): void {
  const height = placed.op.height ?? SLIDER_H;
  const frame = 0.16;
  const { ux, uy } = axesFromYaw(placed.yaw);
  addOrientedBox(group, mats.frame, placed.cx, 0.06, placed.cy, placed.yaw, placed.width + 0.1, 0.12, WALL_T + 0.18);
  addOrientedBox(group, mats.frame, placed.cx, height - 0.08, placed.cy, placed.yaw, placed.width + 0.1, 0.16, WALL_T + 0.12);
  const jamb = placed.width / 2 - frame / 2;
  addOrientedBox(group, mats.frame, placed.cx - ux * jamb, height / 2, placed.cy - uy * jamb, placed.yaw, frame, height, WALL_T + 0.08);
  addOrientedBox(group, mats.frame, placed.cx + ux * jamb, height / 2, placed.cy + uy * jamb, placed.yaw, frame, height, WALL_T + 0.08);

  const panels = placed.width >= 16 ? 4 : 3;
  const panelW = (placed.width - frame * 2) / panels;
  for (let i = 0; i < panels; i++) {
    const along = -placed.width / 2 + frame + panelW * (i + 0.5);
    const slid = i === panels - 1 ? panelW * 0.42 : 0;
    const px = placed.cx + ux * (along + slid);
    const py = placed.cy + uy * (along + slid);
    const stile = 0.07;
    addOrientedBox(group, mats.frame, px - ux * (panelW / 2 - stile / 2), height / 2, py - uy * (panelW / 2 - stile / 2), placed.yaw, stile, height - 0.28, 0.08, false);
    addOrientedBox(group, mats.frame, px + ux * (panelW / 2 - stile / 2), height / 2, py + uy * (panelW / 2 - stile / 2), placed.yaw, stile, height - 0.28, 0.08, false);
    addOrientedBox(group, mats.frame, px, 0.22, py, placed.yaw, panelW - 0.04, stile, 0.08, false);
    addOrientedBox(group, mats.frame, px, height - 0.28, py, placed.yaw, panelW - 0.04, stile, 0.08, false);
    const glass = addOrientedBox(
      group,
      mats.glass,
      px,
      height / 2,
      py,
      placed.yaw,
      panelW - 0.18,
      height - 0.42,
      0.04,
      false,
    );
    glass.userData.inspect = {
      title: "Patio sliding glass door",
      lines: [`${placed.width}' multi-panel slider`, "Floor to 8 ft header", "Dark frames, tracks, and handles"],
    };
    pickables.push(glass);
    const handleAlong = i === panels - 1 ? panelW * 0.28 : -panelW * 0.28;
    addOrientedBox(
      group,
      mats.metal,
      px + ux * handleAlong,
      3.4,
      py + uy * handleAlong,
      placed.yaw,
      0.08,
      0.7,
      0.12,
      false,
    );
  }
}

function addDoor(
  group: THREE.Group,
  mats: Record<string, THREE.Material>,
  pickables: THREE.Object3D[],
  placed: PlacedOpening,
): void {
  const height = placed.op.height ?? DOOR_H;
  const frame = 0.12;
  const { ux, uy } = axesFromYaw(placed.yaw);
  addOrientedBox(group, mats.frame, placed.cx, height + frame / 2, placed.cy, placed.yaw, placed.width + frame * 2, frame, WALL_T + 0.04);
  const jamb = placed.width / 2 + frame / 2;
  addOrientedBox(group, mats.frame, placed.cx - ux * jamb, height / 2, placed.cy - uy * jamb, placed.yaw, frame, height, WALL_T + 0.04);
  addOrientedBox(group, mats.frame, placed.cx + ux * jamb, height / 2, placed.cy + uy * jamb, placed.yaw, frame, height, WALL_T + 0.04);

  const hinge = new THREE.Group();
  hinge.position.set(wx(placed.hx), 0, wz(placed.hy));
  hinge.rotation.y = Math.atan2(uy, ux) + 0.55;
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(placed.width - 0.08, height - 0.08, 0.12), mats.door);
  leaf.position.set((placed.width - 0.08) / 2, (height - 0.08) / 2, 0);
  leaf.castShadow = true;
  leaf.userData.inspect = {
    title: "Door",
    lines: [`${placed.width}' × ${height}' residential door`, "Framed opening with lever handle"],
  };
  hinge.add(leaf);
  pickables.push(leaf);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.08), mats.metal);
  handle.position.set(placed.width - 0.38, 3.15, 0.1);
  hinge.add(handle);
  group.add(hinge);
}

function addGarageDoor(
  group: THREE.Group,
  mats: Record<string, THREE.Material>,
  placed: PlacedOpening,
): void {
  const height = placed.op.height ?? 8;
  addOrientedBox(group, mats.dark, placed.cx, height / 2, placed.cy, placed.yaw, placed.width - 0.1, height - 0.1, 0.12);
  for (let i = 1; i < 4; i++) {
    addOrientedBox(group, mats.metal, placed.cx, (height / 4) * i, placed.cy, placed.yaw, placed.width - 0.3, 0.05, 0.14, false);
  }
}

function axesFromYaw(yaw: number): { ux: number; uy: number } {
  return { ux: Math.cos(yaw), uy: -Math.sin(yaw) };
}

function buildRoof(group: THREE.Group, mats: Record<string, THREE.Material>): void {
  for (const plate of ROOF_PLATES) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(plate.w + 0.6, 0.45, plate.d + 0.6), mats.roof);
    roof.position.set(wx(plate.x + plate.w / 2), WALL_H + 0.25, wz(plate.y + plate.d / 2));
    roof.castShadow = true;
    roof.receiveShadow = true;
    group.add(roof);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(plate.w + 0.9, 0.55, plate.d + 0.9), mats.frame);
    fascia.position.set(wx(plate.x + plate.w / 2), WALL_H + 0.08, wz(plate.y + plate.d / 2));
    group.add(fascia);
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(plate.w + 0.7, 0.7, 0.18), mats.wallExt);
    parapet.position.set(wx(plate.x + plate.w / 2), WALL_H + 0.7, wz(plate.y - 0.2));
    group.add(parapet);

    const cols = Math.max(1, Math.round(plate.w / 3.3));
    const rows = Math.max(1, Math.round(plate.d / 5.2));
    const cellW = plate.w / cols;
    const cellD = plate.d / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = plate.x + cellW * (c + 0.5);
        const py = plate.y + cellD * (r + 0.5);
        const panel = new THREE.Mesh(new THREE.BoxGeometry(cellW - 0.04, 0.1, cellD - 0.04), mats.solar);
        panel.position.set(wx(px), WALL_H + 0.54, wz(py));
        panel.userData.inspect = {
          title: "Solar PV",
          lines: ["Full-coverage flat-roof array", "Patio stays open under the screen cage", "Feeds inverters and battery wall"],
        };
        group.add(panel);
      }
    }
  }
}

function buildWireframe(group: THREE.Group): void {
  const mat = new THREE.LineBasicMaterial({ color: "#d7c4a3" });
  const addRect = (x: number, y: number, w: number, d: number, h: number) => {
    const pts = [
      [x, 0, y],
      [x + w, 0, y],
      [x + w, 0, y + d],
      [x, 0, y + d],
      [x, 0, y],
      [x, h, y],
      [x + w, h, y],
      [x + w, 0, y],
      [x + w, h, y],
      [x + w, h, y + d],
      [x + w, 0, y + d],
      [x + w, h, y + d],
      [x, h, y + d],
      [x, 0, y + d],
      [x, h, y + d],
      [x, h, y],
    ].map(([px, py, pz]) => new THREE.Vector3(wx(px), py, wz(pz)));
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
  };
  for (const room of ROOMS) addRect(room.x, room.y, room.w, room.d, room.kind === "outdoor" ? 0.2 : WALL_H);
  addRect(0, 0, 80, 50, WALL_H);
}

function pipe(
  group: THREE.Group,
  points: [number, number, number][],
  color: string,
  markers: { mesh: THREE.Mesh; curve: THREE.Curve<THREE.Vector3>; speed: number; t: number }[],
  radius = 0.22,
  flow = true,
): void {
  const vecs = points.map(([x, y, zPlan]) => new THREE.Vector3(wx(x), y, wz(zPlan)));
  const curve = new THREE.CatmullRomCurve3(vecs, false, "catmullrom", 0.02);
  const geo = new THREE.TubeGeometry(curve, Math.max(8, points.length * 4), radius, 5, false);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.12, emissive: color, emissiveIntensity: 0.18 }),
  );
  group.add(mesh);
  if (!flow) return;
  const marker = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 8, 8),
    new THREE.MeshStandardMaterial({ color: "#fff6e8", emissive: color, emissiveIntensity: 0.6 }),
  );
  group.add(marker);
  markers.push({ mesh: marker, curve, speed: 0.18, t: Math.random() });
}

function buildPlumbing(
  group: THREE.Group,
  markers: { mesh: THREE.Mesh; curve: THREE.Curve<THREE.Vector3>; speed: number; t: number }[],
): void {
  const hot = "#e07a3d";
  const cold = "#3db8c5";
  const pex = "#e23b2f";
  // Rack to CDU to buffer
  pipe(group, [[5.4, 3.2, 17.2], [8.2, 3.2, 17], [11.4, 2.6, 16.8]], hot, markers);
  pipe(group, [[11.4, 1.6, 16.8], [8.2, 1.8, 17], [5.4, 1.8, 17.2]], cold, markers);
  // Buffer to DHW
  pipe(group, [[11.4, 2.4, 16.8], [1.6, 2.4, 17.2]], hot, markers);
  // Zone manifold beside the buffer, then trunks to each radiant slab
  pipe(group, [[11.4, 1.15, 16.2], [20, 0.7, 16], [20, 0.55, 8]], hot, markers);
  pipe(group, [[20, 0.4, 8], [18, 0.35, 8], [11.4, 0.7, 16.2]], cold, markers);
  const manifold = (x: number, y: number) => {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.55, 0.45),
      new THREE.MeshStandardMaterial({ color: "#c45a32", roughness: 0.45, metalness: 0.2 }),
    );
    box.position.set(wx(x), 0.7, wz(y));
    group.add(box);
  };
  manifold(20.2, 16.4);
  manifold(56.6, 22);
  manifold(7.2, 51.2);

  for (const zone of RADIANT_ZONES) {
    const loop = serpentine(zone, zone.id === "hall" ? 0.7 : 1.2);
    if (loop.length < 2) continue;
    const pts: [number, number, number][] = loop.map(([x, y]) => [x, 0.22, y]);
    pipe(group, pts, pex, markers, 0.11, false);
    const start = loop[0];
    const feedY = zone.id === "greenhouse" ? 51.2 : zone.y < 20 ? 16 : 22;
    const feedX = zone.id === "greenhouse" ? 7.2 : zone.x > 50 ? 56.6 : 20.2;
    pipe(group, [[feedX, 0.55, feedY], [start[0], 0.28, start[1]]], hot, markers, 0.08, false);
  }

  // Dryer
  pipe(group, [[20, 0.8, 16], [40, 0.8, 22], [60, 1.4, 22.5]], hot, markers);
  // Pool / spa / sauna
  pipe(group, [[20, 1.0, 18], [28, 0.8, 28], [40, 0.4, 32], [52, 1.2, 36], [52, 1.6, 43]], hot, markers);
  // Greenhouse trunk
  pipe(group, [[11.4, 2.0, 18], [8, 1.2, 36], [7.2, 0.8, 51.2]], hot, markers);
  // Dry cooler rejection
  pipe(group, [[8.2, 4.2, 17], [-3.4, 3.2, 11]], "#8aa0b8", markers);
}

function conduit(group: THREE.Group, pts: [number, number, number][], color: string, radius: number): void {
  const vecs = pts.map(([x, h, y]) => new THREE.Vector3(wx(x), h, wz(y)));
  const curve = new THREE.CatmullRomCurve3(vecs, false, "catmullrom", 0);
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.max(6, pts.length * 3), radius, 5, false),
    new THREE.MeshBasicMaterial({ color }),
  );
  group.add(mesh);
}

function buildElectrical(group: THREE.Group): void {
  const gold = "#e0a31a";
  const amber = "#f0c14a";
  const light = "#ffe14a";
  const branch = "#ff9a2e";

  // Rooftop PV strings into DC combiners, then down to the inverter / battery wall.
  conduit(group, [[8, 10.7, 12], [8, 10.7, 28], [8, 10.7, 44]], gold, 0.11);
  conduit(group, [[18, 10.7, 8], [18, 10.7, 24], [18, 10.7, 42]], gold, 0.11);
  conduit(group, [[40, 10.7, 6], [40, 10.7, 18]], gold, 0.11);
  conduit(group, [[62, 10.7, 10], [62, 10.7, 28], [62, 10.7, 44]], gold, 0.11);
  conduit(group, [[74, 10.7, 8], [74, 10.7, 24], [74, 10.7, 42]], gold, 0.11);
  conduit(group, [[8, 10.7, 12], [18, 10.7, 12], [18, 10.4, 6], [6.2, 8.4, 6], [5.0, 5.4, 7.2]], amber, 0.12);
  conduit(group, [[40, 10.7, 6], [40, 10.4, 3.2], [6.2, 7.6, 3.2], [5.0, 5.2, 7.2]], amber, 0.12);
  conduit(group, [[62, 10.7, 10], [74, 10.7, 10], [74, 10.4, 3.2], [6.2, 6.8, 3.2], [5.0, 5.0, 7.2]], amber, 0.12);
  const combiner = (x: number, y: number) => {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.45, 0.35),
      new THREE.MeshBasicMaterial({ color: gold }),
    );
    box.position.set(wx(x), 10.15, wz(y));
    group.add(box);
  };
  combiner(8, 12);
  combiner(40, 6);
  combiner(68, 10);

  // Battery / inverters to 400A switchgear, then heavy feeders.
  conduit(group, [[5.0, 4.2, 7.2], [5.1, 4.6, 11.6]], gold, 0.11);
  conduit(group, [[5.1, 5.2, 11.6], [5.4, 5.6, 17.2]], gold, 0.12);
  conduit(group, [[5.1, 4.4, 11.6], [8.2, 4.8, 16.8]], gold, 0.1);
  conduit(group, [[5.1, 3.4, 11.6], [22.6, 3.6, 4.5]], gold, 0.09);
  conduit(group, [[5.1, 3.2, 11.6], [22.6, 3.4, 8.5]], gold, 0.09);
  conduit(group, [[5.1, 2.6, 11.6], [6.3, 2.2, 3.3]], gold, 0.08);

  // Lighting circuits from the switchgear along the ceiling.
  conduit(group, [[5.1, 9.35, 11.6], [12, 9.35, 11.6], [12, 9.35, 28], [12, 9.35, 40]], light, 0.07);
  conduit(group, [[12, 9.35, 28], [12.5, 9.35, 28]], light, 0.06);
  conduit(group, [[12, 9.35, 22], [7.5, 9.2, 22], [7.5, 8.6, 57.5]], light, 0.06);
  conduit(group, [[12, 9.35, 12], [14, 9.35, 10]], light, 0.06);
  conduit(group, [[12, 9.35, 16], [40, 9.35, 16], [40, 9.35, 8]], light, 0.07);
  conduit(group, [[40, 9.35, 16], [32, 9.2, 27], [48, 9.2, 27]], light, 0.06);
  conduit(group, [[40, 9.35, 16], [56.5, 9.35, 22], [64, 9.35, 42], [76, 9.35, 45.5]], light, 0.07);
  conduit(group, [[56.5, 9.35, 22], [70, 9.35, 30], [70, 9.35, 13], [63, 9.35, 4]], light, 0.06);
  conduit(group, [[70, 9.35, 22], [74, 9.35, 21.5]], light, 0.055);
  conduit(group, [[63, 9.35, 4], [76, 9.35, 2.4]], light, 0.055);

  for (const [x, y] of LIGHTS) {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.06, 8),
      new THREE.MeshBasicMaterial({ color: light }),
    );
    can.position.set(wx(x), 9.45, wz(y));
    group.add(can);
  }

  // Receptacle and appliance branch circuits around room perimeters.
  const outletRun = (pts: [number, number][]) => {
    conduit(
      group,
      pts.map(([x, y]) => [x, 1.15, y] as [number, number, number]),
      branch,
      0.065,
    );
  };
  conduit(group, [[5.1, 2.2, 11.6], [2.2, 1.15, 22], [2.2, 1.15, 36.5], [2.2, 1.15, 48]], branch, 0.07);
  outletRun([
    [2.2, 48.2],
    [16.5, 48.2],
    [22.2, 48.2],
  ]);
  outletRun([
    [12.5, 40],
    [12.5, 28],
  ]);
  outletRun([
    [26.4, 2.2],
    [40, 2.2],
    [53.6, 2.2],
    [53.6, 12],
    [53.6, 22],
  ]);
  outletRun([
    [56.4, 36.4],
    [56.4, 42],
    [70.6, 42],
    [70.6, 48.6],
  ]);
  outletRun([
    [78.6, 42.2],
    [78.6, 48.4],
  ]);
  outletRun([
    [64.4, 26.2],
    [78.6, 26.2],
    [78.6, 33.6],
  ]);
  outletRun([
    [64.4, 10.2],
    [78.6, 10.2],
    [78.6, 16.6],
  ]);
  outletRun([
    [56.4, 1.2],
    [70.6, 1.2],
    [70.6, 7.6],
  ]);
  outletRun([
    [73.2, 1.2],
    [78.6, 1.2],
    [78.6, 3.6],
  ]);
  conduit(group, [[5.1, 2.0, 11.6], [40, 1.15, 22], [60.2, 1.15, 22.6], [63.2, 1.15, 22.6]], branch, 0.07);

  for (const [x, y] of RECEPTACLES) {
    const outlet = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.28, 0.08),
      new THREE.MeshBasicMaterial({ color: branch }),
    );
    outlet.position.set(wx(x), 1.2, wz(y));
    group.add(outlet);
  }
}

function buildHvac(group: THREE.Group): void {
  const ductMat = new THREE.MeshStandardMaterial({ color: "#c5ced6", roughness: 0.5, metalness: 0.3 });
  const duct = (x: number, y: number, w: number, d: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.45, d), ductMat);
    mesh.position.set(wx(x), 8.6, wz(y));
    group.add(mesh);
  };
  duct(12, 24, 18, 1.1);
  duct(40, 12, 1.1, 18);
  duct(56.5, 22, 1.0, 24);
  duct(68, 30, 16, 0.9);
  duct(68, 14, 16, 0.9);
  duct(66, 4.5, 14, 0.9);

  const zones: [number, number, number, number, string][] = [
    [0, 21, 25, 29, "#e07a3d"],
    [25, 0, 30, 25, "#d9844a"],
    [55, 0, 25, 50, "#c46b3a"],
    [3, 0, 22, 21, "#3db8c5"],
    [0, 50, 15, 15, "#7dba6a"],
    [25, 25, 30, 25, "#4aa3b5"],
  ];
  for (const [x, y, w, d, color] of zones) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.4, d - 0.4),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, side: THREE.DoubleSide }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(wx(x + w / 2), 0.2, wz(y + d / 2));
    group.add(mesh);
  }
}

function buildDimensions(group: THREE.Group): void {
  const mat = new THREE.LineBasicMaterial({ color: "#f0e2c8" });
  const line = (pts: [number, number, number][]) => {
    const v = pts.map(([x, h, y]) => new THREE.Vector3(wx(x), h, wz(y)));
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), mat));
  };
  line([[0, 0.3, -3], [80, 0.3, -3]]);
  line([[-3, 0.3, 0], [-3, 0.3, 50]]);
  line([[0, 0.3, 67], [15, 0.3, 67]]);
  const tags: [string, number, number][] = [
    ["80'-0\"", 40, -4.2],
    ["50'-0\"", -5.5, 25],
    ["15'-0\"", 7.5, 68],
  ];
  for (const [text, x, y] of tags) {
    const el = document.createElement("div");
    el.className = "dim-label";
    el.textContent = text;
    const obj = new CSS2DObject(el);
    obj.position.set(wx(x), 0.6, wz(y));
    group.add(obj);
  }
}
