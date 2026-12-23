import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import {
  DOOR_H,
  EQUIPMENT,
  GREENHOUSE,
  ROOF_PLATES,
  ROOMS,
  SLIDER_H,
  WALL_H,
  WALL_T,
  WALLS,
  type Equipment,
  type Opening,
  type Room,
  type WallSeg,
} from "./plan";

export type LayerId = "realistic" | "wireframe" | "plumbing" | "electrical" | "hvac" | "dimensions";

export interface ViewerHandle {
  setLayer: (id: LayerId, on: boolean) => void;
  setCutaway: (on: boolean) => void;
  setPreset: (name: string) => void;
  resize: () => void;
  dispose: () => void;
}

interface Inspectable {
  title: string;
  lines: string[];
}

const OX = 40;
const OZ = 30;

function wx(x: number): number {
  return x - OX;
}
function wz(y: number): number {
  return -(y - OZ);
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

  scene.add(new THREE.HemisphereLight("#f4efe6", "#6d7c6a", 0.95));
  const fill = new THREE.PointLight("#fff4e4", 18, 70, 1.6);
  fill.position.set(0, 7, 4);
  scene.add(fill);
  const patioFill = new THREE.PointLight("#eef6ff", 14, 55, 1.7);
  patioFill.position.set(0, 7, -8);
  scene.add(patioFill);
  const sun = new THREE.DirectionalLight("#fff6e8", 1.35);
  sun.position.set(40, 70, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -80;
  sun.shadow.camera.right = 80;
  sun.shadow.camera.top = 80;
  sun.shadow.camera.bottom = -80;
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(160, 48),
    new THREE.MeshStandardMaterial({ color: "#7f8f78", roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  scene.add(ground);

  const realistic = new THREE.Group();
  const architecture = new THREE.Group();
  const wire = new THREE.Group();
  const plumbing = new THREE.Group();
  const electrical = new THREE.Group();
  const hvac = new THREE.Group();
  const dimensions = new THREE.Group();
  const roofGroup = new THREE.Group();
  scene.add(realistic, wire, plumbing, electrical, hvac, dimensions);
  realistic.add(architecture, roofGroup);

  const pickables: THREE.Object3D[] = [];
  const flowMarkers: { mesh: THREE.Mesh; curve: THREE.Curve<THREE.Vector3>; speed: number; t: number }[] = [];

  const mats = {
    wall: new THREE.MeshStandardMaterial({ color: "#efe8dc", roughness: 0.86 }),
    wallExt: new THREE.MeshStandardMaterial({ color: "#e7dfd2", roughness: 0.9 }),
    glass: new THREE.MeshStandardMaterial({
      color: "#8ec9d8",
      transparent: true,
      opacity: 0.38,
      roughness: 0.12,
      metalness: 0.15,
    }),
    frost: new THREE.MeshStandardMaterial({
      color: "#d5e2e4",
      transparent: true,
      opacity: 0.72,
      roughness: 0.7,
      metalness: 0.04,
    }),
    roof: new THREE.MeshStandardMaterial({ color: "#3a4148", roughness: 0.7 }),
    solar: new THREE.MeshStandardMaterial({ color: "#2f6fbf", metalness: 0.25, roughness: 0.32 }),
    solarFrame: new THREE.MeshStandardMaterial({ color: "#d5dde6", metalness: 0.4, roughness: 0.4 }),
    oak: new THREE.MeshStandardMaterial({ color: "#c4a574", roughness: 0.7 }),
    tile: new THREE.MeshStandardMaterial({ color: "#d9d3c8", roughness: 0.55 }),
    concrete: new THREE.MeshStandardMaterial({ color: "#b7b3ab", roughness: 0.9 }),
    paver: new THREE.MeshStandardMaterial({ color: "#cbbba6", roughness: 0.85 }),
    water: new THREE.MeshPhysicalMaterial({
      color: "#1f8aa0",
      transparent: true,
      opacity: 0.82,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.25,
    }),
    metal: new THREE.MeshStandardMaterial({ color: "#8d949c", metalness: 0.6, roughness: 0.35 }),
    dark: new THREE.MeshStandardMaterial({ color: "#1c2128", roughness: 0.45 }),
    frame: new THREE.MeshStandardMaterial({ color: "#2a3138", metalness: 0.35, roughness: 0.38 }),
    door: new THREE.MeshStandardMaterial({ color: "#8d5a34", roughness: 0.62 }),
    accent: new THREE.MeshStandardMaterial({ color: "#c4a574", roughness: 0.5 }),
    plant: new THREE.MeshStandardMaterial({ color: "#3f7a45", roughness: 0.8 }),
    car: new THREE.MeshStandardMaterial({ color: "#e7edf2", metalness: 0.25, roughness: 0.4 }),
  };

  buildFloors(realistic, mats, pickables);
  buildWalls(architecture, mats, pickables);
  buildRoof(roofGroup, mats);
  buildGreenhouse(realistic, mats, pickables);
  buildPool(realistic, mats, pickables);
  buildFurniture(realistic, mats);
  buildEquipment(realistic, mats, pickables);
  buildWireframe(wire);
  buildPlumbing(plumbing, flowMarkers);
  buildElectrical(electrical);
  buildHvac(hvac);
  buildDimensions(dimensions);

  const layers: Record<LayerId, boolean> = {
    realistic: true,
    wireframe: false,
    plumbing: false,
    electrical: false,
    hvac: false,
    dimensions: true,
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
    const mepOn = layers.plumbing || layers.electrical || layers.hvac;
    roofGroup.visible = !cutaway && (layers.realistic || layers.wireframe);
    roofGroup.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const mat = obj.material;
      if (Array.isArray(mat)) return;
      mat.transparent = mepOn;
      mat.opacity = mepOn ? 0.18 : 1;
      mat.depthWrite = !mepOn;
    });
    wire.visible = layers.wireframe;
    plumbing.visible = layers.plumbing;
    electrical.visible = layers.electrical;
    hvac.visible = layers.hvac;
    dimensions.visible = layers.dimensions;
    labelRoot.style.display = layers.dimensions ? "block" : "none";
    architecture.scale.y = 1;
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
  const water = realistic.getObjectByName("pool-water");

  function frame(): void {
    raf = requestAnimationFrame(frame);
    const dt = clock.getDelta();
    const t = clock.elapsedTime;
    controls.update();
    if (camAnim) {
      camAnim.t = Math.min(1, camAnim.t + dt * 1.6);
      const k = 1 - Math.pow(1 - camAnim.t, 3);
      camera.position.lerpVectors(camAnim.from, camAnim.to, k);
      controls.target.lerpVectors(camAnim.tFrom, camAnim.tTo, k);
      if (camAnim.t >= 1) camAnim = null;
    }
    if (water) {
      water.position.y = 0.34 + Math.sin(t * 1.4) * 0.025;
      const mat = (water as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
      mat.opacity = 0.78 + Math.sin(t * 1.7) * 0.05;
    }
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
    resize,
    dispose() {
      cancelAnimationFrame(raf);
      controls.dispose();
      renderer.dispose();
    },
  };
}

function roomMaterial(room: Room, mats: Record<string, THREE.Material>): THREE.Material {
  if (room.kind === "wet") return mats.tile;
  if (room.kind === "garage" || room.kind === "service") return mats.concrete;
  if (room.kind === "outdoor") return mats.paver;
  if (room.id === "kitchen") return mats.tile;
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

function isPatioWall(seg: WallSeg): boolean {
  return seg.y1 === 50 && seg.y2 === 50 && seg.x1 >= 25 && seg.x2 <= 55;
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
    addOrientedBox(group, mats.frame, px, height / 2, py, placed.yaw, panelW - 0.04, height - 0.28, 0.08, false);
    const glass = addOrientedBox(
      group,
      mats.glass,
      px,
      height / 2,
      py,
      placed.yaw,
      panelW - 0.22,
      height - 0.5,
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

    const cols = Math.floor((plate.w - 2) / 3.4);
    const rows = Math.floor((plate.d - 2) / 5.4);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = plate.x + 1.4 + c * 3.4 + 1.55;
        const py = plate.y + 1.4 + r * 5.4 + 2.5;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.08, 5.15), mats.solarFrame);
        frame.position.set(wx(px), WALL_H + 0.54, wz(py));
        group.add(frame);
        const panel = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.1, 4.95), mats.solar);
        panel.position.set(wx(px), WALL_H + 0.64, wz(py));
        panel.userData.inspect = {
          title: "Solar PV",
          lines: ["Flat-roof array on enclosed roof plates", "Patio and pool stay open to sky", "Feeds inverters and battery wall"],
        };
        group.add(panel);
      }
    }
  }
}

function buildGreenhouse(group: THREE.Group, mats: Record<string, THREE.Material>, pickables: THREE.Object3D[]): void {
  const g = GREENHOUSE;
  const glass = mats.glass;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(g.w, 0.08, g.d), glass);
  roof.position.set(wx(g.x + g.w / 2), 8.2, wz(g.y + g.d / 2));
  group.add(roof);
  for (const [x, y] of [
    [3.5, 54],
    [3.5, 61],
    [11, 54],
    [11, 61],
  ] as const) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.7, 3.2), mats.plant);
    bed.position.set(wx(x), 0.4, wz(y));
    bed.userData.inspect = {
      title: "Greenhouse planter",
      lines: ["Hydronic bench heat", "Consumer on the compute loop"],
    };
    group.add(bed);
    pickables.push(bed);
  }
}

function buildPool(group: THREE.Group, mats: Record<string, THREE.Material>, pickables: THREE.Object3D[]): void {
  const basin = new THREE.Mesh(
    new THREE.BoxGeometry(20.8, 0.35, 14.8),
    new THREE.MeshStandardMaterial({ color: "#e7eef0", roughness: 0.4 }),
  );
  basin.position.set(wx(40), 0.22, wz(39));
  group.add(basin);
  const water = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.18, 13.6), mats.water);
  water.name = "pool-water";
  water.position.set(wx(40), 0.34, wz(39));
  water.userData.inspect = {
    title: "Pool",
    lines: ["20' × 14'", "Thermal role: consumer", "Heated by compute-loop plate exchanger"],
  };
  group.add(water);
  pickables.push(water);
}

function buildFurniture(group: THREE.Group, mats: Record<string, THREE.Material>): void {
  // Kitchen island, stools, L counter, dining
  addBox(group, mats.accent, 12.5, 1.5, 40, 8, 3, 3.1);
  for (const x of [10.2, 12.5, 14.8]) addBox(group, mats.dark, x, 0.75, 37.6, 1.1, 1.1, 1.5);
  addBox(group, mats.wall, 1.4, 1.5, 36, 2.2, 12, 3);
  addBox(group, mats.wall, 12, 1.5, 48.4, 20, 2.2, 3);
  addBox(group, mats.oak, 12.5, 1.25, 28, 8, 3.4, 2.5);
  for (const [x, y] of [
    [9.2, 26.4],
    [12.5, 26.4],
    [15.8, 26.4],
    [9.2, 29.6],
    [12.5, 29.6],
    [15.8, 29.6],
    [7.6, 28],
    [17.4, 28],
  ] as const) {
    addBox(group, mats.dark, x, 0.7, y, 1, 1, 1.4);
  }

  // Living
  addBox(group, mats.accent, 40, 1.1, 8, 10, 3.2, 2.2);
  addBox(group, mats.oak, 40, 0.7, 13, 4, 2, 1.4);

  // Beds
  addBox(group, mats.wall, 63.5, 0.9, 43, 6.5, 7, 1.8);
  addBox(group, mats.wall, 70, 0.8, 30, 6, 5, 1.6);
  addBox(group, mats.wall, 70, 0.8, 13.2, 6, 5, 1.6);
  addBox(group, mats.wall, 63, 0.8, 4.2, 6, 4.5, 1.6);

  // EV
  addBox(group, mats.car, 16, 1.15, 8, 6.2, 14.5, 1.8);
  addBox(group, mats.glass, 16, 2.35, 8.4, 5.2, 6.4, 1.3);
}

function buildEquipment(
  group: THREE.Group,
  mats: Record<string, THREE.Material>,
  pickables: THREE.Object3D[],
): void {
  for (const eq of EQUIPMENT) {
    const color =
      eq.thermal === "producer" ? "#2c333c" : eq.id === "sauna" ? "#8a5a3a" : eq.id === "spa" ? "#3d8ea0" : "#5c6570";
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(eq.w, eq.h, eq.d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.25 }),
    );
    mesh.position.set(wx(eq.x + eq.w / 2), eq.h / 2, wz(eq.y + eq.d / 2));
    mesh.castShadow = true;
    mesh.userData.inspect = inspectEq(eq);
    group.add(mesh);
    pickables.push(mesh);
  }
  // Humanoid at the dock
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 1.5, 4, 8), mats.metal);
  body.position.set(wx(6.3), 2.2, wz(3.3));
  body.userData.inspect = inspectEq(EQUIPMENT.find((e) => e.id === "robot")!);
  group.add(body);
  pickables.push(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), mats.dark);
  head.position.set(wx(6.3), 3.7, wz(3.3));
  group.add(head);
  void mats;
}

function inspectEq(eq: Equipment): Inspectable {
  return {
    title: eq.name,
    lines: [`Thermal role: ${eq.thermal}`, eq.summary, ...eq.specs],
  };
}

function addBox(
  group: THREE.Group,
  mat: THREE.Material,
  x: number,
  y: number,
  planY: number,
  w: number,
  d: number,
  h: number,
): void {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(wx(x), y, wz(planY));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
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
): void {
  const vecs = points.map(([x, y, zPlan]) => new THREE.Vector3(wx(x), y, wz(zPlan)));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const geo = new THREE.TubeGeometry(curve, Math.max(12, points.length * 8), 0.22, 6, false);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.2 }));
  group.add(mesh);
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
  // Rack to CDU to buffer
  pipe(group, [[5.4, 3.2, 17.2], [8.2, 3.2, 17], [11.4, 2.6, 16.8]], hot, markers);
  pipe(group, [[11.4, 1.6, 16.8], [8.2, 1.8, 17], [5.4, 1.8, 17.2]], cold, markers);
  // Buffer to DHW
  pipe(group, [[11.4, 2.4, 16.8], [1.6, 2.4, 17.2]], hot, markers);
  // Radiant manifold then rooms
  pipe(group, [[11.4, 1.2, 16.2], [20, 0.6, 16], [20, 0.6, 8], [40, 0.5, 10], [62, 0.5, 12], [70, 0.5, 40]], hot, markers);
  pipe(group, [[70, 0.35, 40], [62, 0.35, 12], [40, 0.35, 10], [18, 0.4, 8], [11.4, 0.8, 16.2]], cold, markers);
  // Dryer
  pipe(group, [[20, 0.8, 16], [40, 0.8, 22], [60, 1.4, 22.5]], hot, markers);
  // Pool / spa / sauna
  pipe(group, [[20, 1.0, 18], [28, 0.8, 28], [40, 0.4, 32], [52, 1.2, 36], [52, 1.6, 43]], hot, markers);
  // Greenhouse
  pipe(group, [[11.4, 2.0, 18], [8, 1.2, 36], [7, 1.0, 56]], hot, markers);
  // Dry cooler rejection
  pipe(group, [[8.2, 4.2, 17], [-3.4, 3.2, 11]], "#8aa0b8", markers);
}

function buildElectrical(group: THREE.Group): void {
  const mat = new THREE.LineBasicMaterial({ color: "#e0c15a" });
  const line = (pts: [number, number, number][]) => {
    const v = pts.map(([x, h, y]) => new THREE.Vector3(wx(x), h, wz(y)));
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), mat));
  };
  line([[12, 11.2, 12], [12, 11.2, 6], [5, 8, 6], [5, 4, 7]]);
  line([[40, 11.2, 12], [40, 11.2, 4], [5, 6, 7]]);
  line([[68, 11.2, 20], [68, 11.2, 4], [5, 5, 7]]);
  line([[5, 4, 7], [5, 3, 11.5], [5.4, 4, 17]]);
  line([[5, 3, 11.5], [22.6, 3, 4.5]]);
  line([[5, 3, 11.5], [22.6, 3, 8.5]]);
  line([[5, 3, 7], [6.3, 2, 3.3]]);
  line([[5, 4, 11], [40, 8, 12], [66, 8, 30]]);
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
