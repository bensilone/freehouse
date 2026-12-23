import * as THREE from "three";
import { BEDS } from "./mep";
import { EQUIPMENT, GREENHOUSE, type Equipment } from "./plan";

const OX = 40;
const OZ = 30;

export function wx(x: number): number {
  return x - OX;
}
export function wz(y: number): number {
  return -(y - OZ);
}

export interface ArchMats {
  oak: THREE.Material;
  tile: THREE.Material;
  wall: THREE.Material;
  paver: THREE.Material;
  concrete: THREE.Material;
  metal: THREE.Material;
  dark: THREE.Material;
  frame: THREE.Material;
  glass: THREE.Material;
  plant: THREE.Material;
  fabric: THREE.Material;
  linen: THREE.Material;
  steel: THREE.Material;
  cabinet: THREE.Material;
  counter: THREE.Material;
  glow: THREE.MeshStandardMaterial;
  led: THREE.MeshStandardMaterial;
  poolLed: THREE.MeshStandardMaterial;
}

export interface Inspectable {
  title: string;
  lines: string[];
}

function box(
  group: THREE.Group,
  mat: THREE.Material,
  x: number,
  y: number,
  planY: number,
  w: number,
  d: number,
  h: number,
  shadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(wx(x), y, wz(planY));
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function cyl(
  group: THREE.Group,
  mat: THREE.Material,
  x: number,
  y: number,
  planY: number,
  r: number,
  h: number,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), mat);
  mesh.position.set(wx(x), y, wz(planY));
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}

export function contactShadow(group: THREE.Group, x: number, planY: number, w: number, d: number): void {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(Math.max(w, d) * 0.55, 16),
    new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.18, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(wx(x), 0.09, wz(planY));
  mesh.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  group.add(mesh);
}

export function buildLandscape(group: THREE.Group, mats: ArchMats, grass: THREE.Material, gravel: THREE.Material, driveway: THREE.Material): void {
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(150, 48), grass);
  lawn.name = "lawn";
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.06;
  lawn.receiveShadow = true;
  group.add(lawn);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(18, 0.08, 16), driveway);
  apron.position.set(wx(13), -0.01, wz(-7));
  apron.receiveShadow = true;
  group.add(apron);

  const walk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 10), mats.paver);
  walk.position.set(wx(38), 0.02, wz(-4));
  walk.receiveShadow = true;
  group.add(walk);
  const patioWalk = new THREE.Mesh(new THREE.BoxGeometry(26, 0.05, 3.2), mats.paver);
  patioWalk.position.set(wx(40), 0.03, wz(28.2));
  group.add(patioWalk);

  const border = new THREE.Mesh(new THREE.RingGeometry(52, 58, 48), gravel);
  border.rotation.x = -Math.PI / 2;
  border.position.set(0, -0.03, -2);
  border.receiveShadow = true;
  group.add(border);
}

export function buildScreenCage(structure: THREE.Group, roof: THREE.Group, mats: ArchMats): void {
  const screen = new THREE.MeshPhysicalMaterial({
    color: "#d5dde2",
    transparent: true,
    opacity: 0.16,
    roughness: 0.55,
    metalness: 0,
    transmission: 0.55,
    thickness: 0.04,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const post = (x: number, y: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 10, 0.16), mats.frame);
    mesh.position.set(wx(x), 5, wz(y));
    mesh.castShadow = true;
    structure.add(mesh);
  };
  for (const x of [25, 32.5, 40, 47.5, 55]) post(x, 50);
  post(25, 37.5);
  post(55, 37.5);

  const header = (x: number, y: number, w: number, d: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), mats.frame);
    mesh.position.set(wx(x), 10.05, wz(y));
    structure.add(mesh);
  };
  header(40, 50, 30.2, 0.16);
  header(25, 37.5, 0.16, 25.2);
  header(55, 37.5, 0.16, 25.2);

  const back = new THREE.Mesh(new THREE.PlaneGeometry(26.2, 9.6), screen);
  back.position.set(wx(40), 5, wz(50));
  structure.add(back);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 7.1, 0.1), mats.frame);
  doorFrame.position.set(wx(40), 3.55, wz(49.92));
  structure.add(doorFrame);
  const doorScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 6.7), screen);
  doorScreen.position.set(wx(40), 3.5, wz(49.86));
  structure.add(doorScreen);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), mats.metal);
  handle.position.set(wx(41.2), 3.4, wz(49.8));
  structure.add(handle);

  for (let i = 0; i <= 6; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(30.1, 0.1, 0.1), mats.frame);
    rib.position.set(wx(40), 10.12, wz(25 + (25 / 6) * i));
    roof.add(rib);
  }
  for (let i = 0; i <= 6; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 25.1), mats.frame);
    rib.position.set(wx(25 + (30 / 6) * i), 10.12, wz(37.5));
    roof.add(rib);
  }
  const cageRoof = new THREE.Mesh(new THREE.PlaneGeometry(30, 25), screen);
  cageRoof.rotation.x = -Math.PI / 2;
  cageRoof.position.set(wx(40), 10.08, wz(37.5));
  roof.add(cageRoof);
}

export function buildGreenhousePlants(group: THREE.Group, mats: ArchMats, pickables: THREE.Object3D[]): void {
  for (const [x, y] of [
    [3.5, 54],
    [3.5, 61],
    [11, 54],
    [11, 61],
  ] as const) {
    const bed = box(group, mats.oak, x, 0.45, y, 4.2, 3.2, 0.9);
    bed.userData.inspect = { title: "Greenhouse planter", lines: ["Hydronic bench heat", "Consumer on the compute loop"] };
    pickables.push(bed);
    for (let i = 0; i < 5; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), mats.plant);
      leaf.position.set(wx(x - 1.4 + i * 0.7), 1.15, wz(y + ((i % 2) - 0.5) * 0.6));
      leaf.userData.foliage = true;
      group.add(leaf);
    }
  }
}

export function buildWinterAccents(group: THREE.Group): void {
  const snow = new THREE.MeshStandardMaterial({ color: "#eef3f6", roughness: 0.85 });
  const frost = new THREE.Mesh(
    new THREE.CircleGeometry(58, 40),
    new THREE.MeshStandardMaterial({ color: "#f4f7f8", transparent: true, opacity: 0.42, roughness: 0.9 }),
  );
  frost.rotation.x = -Math.PI / 2;
  frost.position.y = -0.02;
  group.add(frost);
  for (const [x, y, w, d] of [
    [12.5, -0.4, 26, 0.7],
    [40, -0.4, 31, 0.7],
    [67.5, -0.4, 26, 0.7],
    [-0.4, 25, 0.7, 51],
    [80.4, 25, 0.7, 51],
  ] as const) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), snow);
    cap.position.set(wx(x), 10.55, wz(y));
    group.add(cap);
  }
  const steamMat = new THREE.MeshBasicMaterial({ color: "#f4fbff", transparent: true, opacity: 0.18, depthWrite: false });
  for (const [x, y, h] of [
    [40, 39, 1.6],
    [52.3, 36.3, 2.2],
    [7.5, 57.5, 3.4],
  ] as const) {
    const steam = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), steamMat);
    steam.position.set(wx(x), h, wz(y));
    steam.scale.set(1.4, 0.7, 1.4);
    steam.name = "winter-steam";
    group.add(steam);
  }
}

export function buildGreenhouseGlass(
  walls: THREE.Group,
  roof: THREE.Group,
  mats: ArchMats,
  pickables: THREE.Object3D[],
): void {
  const g = GREENHOUSE;
  const eave = 8.05;
  const posts: [number, number][] = [
    [0, 50],
    [0, 65],
    [15, 50],
    [15, 65],
  ];
  for (const [x, y] of posts) box(walls, mats.frame, x, eave / 2, y, 0.16, 0.16, eave);

  const wallGlass = (x: number, y: number, w: number, d: number, h: number, cy: number) => {
    const glass = box(walls, mats.glass, x, cy, y, w, d, h, false);
    glass.userData.inspect = {
      title: "Greenhouse glass",
      lines: ["Aluminum-framed glass house", "Clear walls and pitched glass roof", "Hydronic bench heat"],
    };
    pickables.push(glass);
  };

  // West, east, and north glass walls.
  wallGlass(0, 57.5, 0.05, 14.7, eave - 0.2, eave / 2);
  wallGlass(15, 57.5, 0.05, 14.7, eave - 0.2, eave / 2);
  wallGlass(7.5, 65, 14.7, 0.05, eave - 0.2, eave / 2);
  // South glass flanks the kitchen door at x 5.4–8.6.
  wallGlass(2.55, 50.08, 4.7, 0.05, eave - 0.2, eave / 2);
  wallGlass(11.9, 50.08, 5.8, 0.05, eave - 0.2, eave / 2);
  wallGlass(7.0, 50.08, 3.3, 0.05, 0.9, 7.55);

  const mullion = (x: number, y: number, w: number, d: number, h: number, cy: number) => {
    box(walls, mats.frame, x, cy, y, w, d, h, false);
  };
  for (const y of [53.2, 56.4, 59.6, 62.8]) {
    mullion(0, y, 0.08, 0.08, eave, eave / 2);
    mullion(15, y, 0.08, 0.08, eave, eave / 2);
  }
  for (const x of [3.2, 7.5, 11.8]) mullion(x, 65, 0.08, 0.08, eave, eave / 2);
  mullion(2.4, 50.08, 0.08, 0.08, eave, eave / 2);
  mullion(12.6, 50.08, 0.08, 0.08, eave, eave / 2);
  for (const y of [50, 65]) {
    box(walls, mats.frame, 7.5, 4.05, y, 14.8, 0.07, 0.07, false);
    box(walls, mats.frame, 7.5, eave, y, 14.9, 0.1, 0.1, false);
  }
  for (const x of [0, 15]) {
    box(walls, mats.frame, x, 4.05, 57.5, 0.07, 14.8, 0.07, false);
    box(walls, mats.frame, x, eave, 57.5, 0.1, 14.9, 0.1, false);
  }

  // Pitched glass roof, ridge running east-west. Clone glass so roof fading cannot opaque the windows.
  const roofGlass = (mats.glass as THREE.MeshPhysicalMaterial).clone();
  const ridgeY = 57.5;
  const rise = 2.15;
  const half = g.d / 2;
  const slope = Math.atan2(rise, half);
  const slopeLen = Math.hypot(half, rise);
  for (const side of [-1, 1] as const) {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(g.w - 0.15, 0.05, slopeLen), roofGlass);
    pane.position.set(wx(g.x + g.w / 2), eave + rise / 2, wz(ridgeY + side * half * 0.5));
    pane.rotation.x = side * slope;
    pane.userData.inspect = {
      title: "Greenhouse glass roof",
      lines: ["Pitched clear glass", "Hides with the roof cutaway"],
    };
    roof.add(pane);
    pickables.push(pane);
  }
  box(roof, mats.frame, g.x + g.w / 2, eave + rise, ridgeY, g.w + 0.1, 0.12, 0.12, false);
  for (const x of [0.2, 3.75, 7.5, 11.25, 14.8]) {
    for (const side of [-1, 1] as const) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, slopeLen), mats.frame);
      rib.position.set(wx(x), eave + rise / 2, wz(ridgeY + side * half * 0.5));
      rib.rotation.x = side * slope;
      roof.add(rib);
    }
  }
  box(roof, mats.frame, 0, eave, ridgeY, 0.1, g.d, 0.1, false);
  box(roof, mats.frame, 15, eave, ridgeY, 0.1, g.d, 0.1, false);
}

export function buildPoolAndSpa(
  group: THREE.Group,
  mats: ArchMats,
  pickables: THREE.Object3D[],
): { pool: THREE.Mesh; spa: THREE.Mesh } {
  const tile = mats.tile;
  // Pool shell with visible interior walls and a shallow step
  box(group, tile, 40, -0.55, 39, 20.8, 14.8, 1.3);
  box(group, tile, 40, -0.15, 33.2, 20.2, 1.4, 0.35);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: "#b7d8de",
    transparent: true,
    opacity: 0.55,
    roughness: 0.12,
    metalness: 0.02,
    transmission: 0.42,
    thickness: 0.45,
    clearcoat: 0.65,
    clearcoatRoughness: 0.1,
    envMapIntensity: 0.8,
  });
  const pool = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.16, 13.6), waterMat);
  pool.name = "pool-water";
  pool.position.set(wx(40), 0.28, wz(39));
  pool.userData.inspect = {
    title: "Pool",
    lines: ["20' × 14'", "Thermal role: consumer", "Heated by compute-loop plate exchanger"],
  };
  group.add(pool);
  pickables.push(pool);

  const spaBasin = box(group, tile, 52.3, 0.7, 36.3, 4.4, 6.4, 1.6);
  spaBasin.userData.inspect = inspectEq(EQUIPMENT.find((e) => e.id === "spa")!);
  pickables.push(spaBasin);
  const spaMat = waterMat.clone();
  const spa = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.14, 20), spaMat);
  spa.name = "spa-water";
  spa.position.set(wx(52.3), 1.45, wz(36.3));
  group.add(spa);

  const poolLight = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mats.poolLed);
  poolLight.position.set(wx(40), -0.1, wz(39));
  group.add(poolLight);
  const spaLight = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), mats.poolLed);
  spaLight.position.set(wx(52.3), 0.9, wz(36.3));
  group.add(spaLight);

  return { pool, spa };
}

export function buildFurniture(group: THREE.Group, mats: ArchMats): void {
  const cab = mats.cabinet;
  const top = mats.counter;
  const pull = mats.dark;

  // Island: white base, charcoal top, stools on the dining side.
  box(group, cab, 12.5, 1.5, 40, 8.2, 3.2, 3.0);
  box(group, top, 12.5, 3.08, 40, 8.4, 3.4, 0.14);
  box(group, pull, 10.4, 1.7, 38.45, 0.7, 0.06, 0.08);
  box(group, pull, 14.6, 1.7, 38.45, 0.7, 0.06, 0.08);
  for (const x of [10.2, 12.5, 14.8]) {
    cyl(group, mats.dark, x, 0.85, 37.6, 0.38, 1.7);
    contactShadow(group, x, 37.6, 1.1, 1.1);
  }

  // Perimeter bases. The greenhouse door at x 5.4–8.6 stays fully open.
  const base = (x: number, y: number, w: number, d: number) => {
    box(group, cab, x, 1.5, y, w, d, 3.0);
    box(group, top, x, 3.08, y, w + 0.08, d + 0.08, 0.14);
  };
  base(2.5, 48.55, 3.6, 2.15);
  base(16.7, 48.55, 14.2, 2.15);
  base(1.45, 25.0, 2.15, 5.2);
  base(1.45, 37.0, 2.15, 4.6);

  // Uppers on solid runs, clear of windows and the greenhouse door.
  const upper = (x: number, y: number, w: number, d: number) => {
    box(group, cab, x, 6.7, y, w, d, 2.3);
    box(group, pull, x, 5.7, y + (d > w ? 0 : d / 2 - 0.08), Math.min(w, 0.7), 0.06, 0.08);
  };
  upper(2.5, 49.15, 3.4, 1.05);
  upper(12.4, 49.15, 5.2, 1.05);
  upper(1.15, 25.0, 1.05, 4.8);
  upper(1.15, 37.0, 1.05, 4.2);

  // Range, hood, fridge, dishwasher, undermount sink, gooseneck.
  box(group, mats.dark, 16.6, 1.55, 48.45, 2.5, 2.05, 2.9);
  box(group, mats.steel, 16.6, 3.12, 48.45, 2.55, 2.1, 0.08);
  box(group, mats.steel, 16.6, 2.15, 47.45, 2.2, 0.08, 1.5);
  box(group, mats.frame, 16.6, 7.35, 48.7, 2.8, 1.5, 0.7);
  box(group, mats.frame, 16.6, 8.35, 49.15, 1.1, 0.7, 1.3);
  box(group, mats.steel, 22.15, 3.15, 48.35, 2.3, 2.2, 6.2);
  box(group, mats.dark, 22.15, 3.2, 47.3, 0.08, 0.08, 2.4);
  box(group, mats.steel, 11.15, 1.55, 48.4, 2.15, 2.05, 2.85);
  box(group, mats.dark, 11.15, 2.7, 47.42, 1.7, 0.06, 0.12);
  box(group, top, 13.7, 3.1, 48.5, 2.3, 1.7, 0.08);
  box(group, mats.steel, 13.7, 2.98, 48.5, 1.7, 1.15, 0.16);
  cyl(group, mats.steel, 13.7, 3.55, 48.85, 0.045, 0.85);
  box(group, mats.steel, 13.7, 3.95, 48.62, 0.06, 0.42, 0.06);
  box(group, mats.steel, 13.7, 3.78, 48.42, 0.06, 0.06, 0.28);

  // Dining
  box(group, mats.oak, 12.5, 1.25, 28, 8.2, 3.6, 0.16);
  box(group, mats.oak, 12.5, 0.6, 28, 0.3, 0.3, 1.2);
  for (const [x, y] of [
    [9.2, 26.3],
    [12.5, 26.3],
    [15.8, 26.3],
    [9.2, 29.7],
    [12.5, 29.7],
    [15.8, 29.7],
    [7.5, 28],
    [17.5, 28],
  ] as const) {
    box(group, mats.oak, x, 0.75, y, 1.15, 1.15, 0.12);
    box(group, mats.oak, x, 1.35, y + (y < 28 ? -0.45 : 0.45), 1.15, 0.12, 1.1);
  }
  contactShadow(group, 12.5, 28, 9, 5);

  // Living: rug, sectional, coffee table, media wall
  box(group, mats.linen, 40, 0.1, 11, 14, 10, 0.06, false);
  box(group, mats.fabric, 40, 1.05, 8.2, 11, 3.4, 1.5);
  box(group, mats.fabric, 35.2, 1.05, 11.2, 3.2, 6.2, 1.5);
  box(group, mats.fabric, 40, 1.7, 7.3, 11, 0.5, 1.1);
  box(group, mats.oak, 40, 0.7, 13.2, 4.2, 2.1, 0.18);
  box(group, mats.dark, 40, 2.4, 2.2, 8.5, 0.18, 4.6);
  box(group, mats.oak, 40, 0.7, 2.6, 9.2, 1.2, 1.2);
  contactShadow(group, 40, 10, 14, 10);

  // Beds: headboards flush to solid walls, clear of doors, windows, and closets.
  for (const bed of BEDS) dressBed(group, mats, bed.x, bed.y, bed.w, bed.d, bed.head);

  // Bathrooms
  vanity(group, mats, 76, 46.5);
  vanity(group, mats, 74, 22.2);
  vanity(group, mats, 76, 2.2);
  shower(group, mats, 78.2, 43.2);
  shower(group, mats, 78.4, 20.2);

  // Laundry
  box(group, mats.steel, 60.2, 1.6, 22.6, 2.2, 2.2, 3.1);
  box(group, mats.steel, 63.2, 1.6, 22.6, 2.2, 2.2, 3.1);
  box(group, mats.dark, 60.2, 2.7, 22.6, 1.4, 0.08, 1.4);
  box(group, mats.dark, 63.2, 2.7, 22.6, 1.4, 0.08, 1.4);
}

function dressBed(
  group: THREE.Group,
  mats: ArchMats,
  x: number,
  y: number,
  w: number,
  d: number,
  head: "north" | "south",
): void {
  const dir = head === "south" ? -1 : 1;
  const headY = y + dir * (d / 2 - 0.12);
  const pillowY = y + dir * (d / 2 - 0.7);
  box(group, mats.oak, x, 0.45, y, w, d, 0.7);
  box(group, mats.linen, x, 0.95, y, w - 0.2, d - 0.2, 0.35);
  box(group, mats.oak, x, 1.7, headY, w, 0.16, 1.8);
  box(group, mats.linen, x - w * 0.22, 1.25, pillowY, 1.5, 0.9, 0.28);
  box(group, mats.linen, x + w * 0.22, 1.25, pillowY, 1.5, 0.9, 0.28);
  box(group, mats.oak, x - w / 2 - 0.7, 0.7, headY - dir * 0.45, 1.1, 1.1, 1.2);
  box(group, mats.oak, x + w / 2 + 0.7, 0.7, headY - dir * 0.45, 1.1, 1.1, 1.2);
  contactShadow(group, x, y, w + 1.6, d);
}

function vanity(group: THREE.Group, mats: ArchMats, x: number, y: number): void {
  box(group, mats.oak, x, 1.3, y, 3.2, 1.6, 2.4);
  box(group, mats.tile, x, 2.55, y, 3.3, 1.7, 0.12);
  box(group, mats.steel, x, 2.7, y, 1.1, 0.8, 0.16);
  box(group, mats.linen, x + 2.2, 0.7, y, 1.2, 1.5, 1.3);
}

function shower(group: THREE.Group, mats: ArchMats, x: number, y: number): void {
  box(group, mats.glass, x, 3.6, y, 0.08, 3.2, 7.1, false);
  box(group, mats.glass, x - 1.5, 3.6, y + 1.5, 3.1, 0.08, 7.1, false);
  box(group, mats.frame, x, 7.15, y, 0.1, 3.3, 0.1, false);
}

export function buildHeroTech(
  group: THREE.Group,
  mats: ArchMats,
  pickables: THREE.Object3D[],
): void {
  // Detailed EV
  const body = box(group, mats.steel, 16, 1.05, 8, 6.1, 14.2, 1.35);
  body.material = new THREE.MeshStandardMaterial({ color: "#3a3f45", metalness: 0.48, roughness: 0.36 });
  box(group, mats.glass, 16, 2.15, 8.2, 5.3, 6.6, 1.15, false);
  box(group, mats.dark, 16, 1.55, 14.6, 5.6, 0.3, 0.35);
  for (const [x, y] of [
    [13.4, 3.2],
    [18.6, 3.2],
    [13.4, 12.6],
    [18.6, 12.6],
  ] as const) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.55, 16), mats.dark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx(x), 0.85, wz(y));
    wheel.castShadow = true;
    group.add(wheel);
  }
  const lampL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.12), mats.glow);
  lampL.position.set(wx(14.2), 1.25, wz(15.15));
  group.add(lampL);
  const lampR = lampL.clone();
  lampR.position.set(wx(17.8), 1.25, wz(15.15));
  group.add(lampR);
  box(group, mats.dark, 22.4, 2.2, 6.2, 0.25, 0.7, 2.4);
  contactShadow(group, 16, 8, 7, 15);

  // Humanoid robot
  const skin = mats.steel;
  cyl(group, skin, 6.3, 1.15, 3.3, 0.16, 1.5);
  cyl(group, skin, 6.3, 1.15, 3.7, 0.16, 1.5);
  box(group, skin, 6.3, 2.55, 3.5, 0.9, 0.55, 1.5);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mats.dark);
  head.position.set(wx(6.3), 3.55, wz(3.5));
  group.add(head);
  box(group, skin, 5.7, 2.5, 3.5, 0.18, 0.18, 1.3);
  box(group, skin, 6.9, 2.5, 3.5, 0.18, 0.18, 1.3);
  const robot = EQUIPMENT.find((e) => e.id === "robot")!;
  head.userData.inspect = inspectEq(robot);
  pickables.push(head);
  box(group, mats.dark, 6.3, 0.15, 3.3, 2.2, 2.2, 0.3);

  // B300 rack, CDU, buffer with manifolds and LEDs
  dressRack(group, mats, pickables, EQUIPMENT.find((e) => e.id === "b300")!);
  dressPlant(group, mats, pickables, EQUIPMENT.find((e) => e.id === "cdu")!, "#3a4650");
  dressPlant(group, mats, pickables, EQUIPMENT.find((e) => e.id === "buffer")!, "#8a9096");

  for (const eq of EQUIPMENT) {
    if (["b300", "cdu", "buffer", "robot", "spa"].includes(eq.id)) continue;
    const color = eq.id === "sauna" ? "#cbb28f" : "#3a3f45";
    const mesh = box(group, new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.25 }), eq.x + eq.w / 2, eq.h / 2, eq.y + eq.d / 2, eq.w, eq.d, eq.h);
    mesh.userData.inspect = inspectEq(eq);
    pickables.push(mesh);
  }
}

function dressRack(group: THREE.Group, mats: ArchMats, pickables: THREE.Object3D[], eq: Equipment): void {
  const rack = box(group, mats.dark, eq.x + eq.w / 2, eq.h / 2, eq.y + eq.d / 2, eq.w, eq.d, eq.h);
  rack.userData.inspect = inspectEq(eq);
  pickables.push(rack);
  box(group, mats.glass, eq.x + eq.w / 2, eq.h / 2, eq.y + eq.d + 0.02, eq.w - 0.15, 0.04, eq.h - 0.2, false);
  for (let i = 0; i < 8; i++) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), mats.led);
    led.position.set(wx(eq.x + 0.25), 0.8 + i * 0.7, wz(eq.y + eq.d + 0.06));
    group.add(led);
  }
  cyl(group, mats.steel, eq.x + eq.w + 0.15, 3.4, eq.y + 1.2, 0.08, 4.2);
  cyl(group, mats.steel, eq.x + eq.w + 0.15, 3.4, eq.y + 2.6, 0.08, 4.2);
}

function dressPlant(group: THREE.Group, mats: ArchMats, pickables: THREE.Object3D[], eq: Equipment, color: string): void {
  const mesh = box(
    group,
    new THREE.MeshStandardMaterial({ color, metalness: 0.45, roughness: 0.32 }),
    eq.x + eq.w / 2,
    eq.h / 2,
    eq.y + eq.d / 2,
    eq.w,
    eq.d,
    eq.h,
  );
  mesh.userData.inspect = inspectEq(eq);
  pickables.push(mesh);
  const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), mats.steel);
  gauge.rotation.x = Math.PI / 2;
  gauge.position.set(wx(eq.x + eq.w / 2), eq.h * 0.7, wz(eq.y + eq.d + 0.06));
  group.add(gauge);
}

export function buildNightLights(group: THREE.Group, mats: ArchMats): THREE.Group {
  const lights = new THREE.Group();
  lights.name = "night-lights";
  const addPoint = (x: number, y: number, planY: number, color: string, intensity: number, dist: number) => {
    const light = new THREE.PointLight(color, intensity, dist, 1.8);
    light.position.set(wx(x), y, wz(planY));
    lights.add(light);
  };
  const can = (x: number, planY: number) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 10), mats.glow);
    mesh.position.set(wx(x), 9.7, wz(planY));
    lights.add(mesh);
  };

  // Recessed cans
  for (const [x, y] of [
    [12, 30],
    [12, 40],
    [40, 8],
    [40, 16],
    [32, 27],
    [48, 27],
    [64, 42],
    [76, 45.5],
    [70, 30],
    [70, 13],
    [63, 4],
    [74, 21.5],
    [76, 2.4],
    [56.5, 22],
    [14, 10],
    [7.5, 57.5],
  ] as const) {
    can(x, y);
  }

  // Pendants and chandelier
  for (const x of [10.4, 12.5, 14.6]) {
    cyl(lights, mats.dark, x, 8.4, 40, 0.03, 2.2);
    const shade = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mats.glow);
    shade.position.set(wx(x), 7.2, wz(40));
    lights.add(shade);
  }
  cyl(lights, mats.dark, 12.5, 8.6, 28, 0.04, 1.8);
  const chandelier = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), mats.glow);
  chandelier.position.set(wx(12.5), 7.5, wz(28));
  lights.add(chandelier);

  // Living accent + patio sconces
  box(lights, mats.glow, 40, 6.5, 2.4, 6, 0.08, 0.12, false);
  box(lights, mats.glow, 30, 6.2, 25.3, 0.2, 0.2, 0.5, false);
  box(lights, mats.glow, 50, 6.2, 25.3, 0.2, 0.2, 0.5, false);

  addPoint(12.5, 7.4, 40, "#ffd7a1", 8, 18);
  addPoint(12.5, 7.6, 28, "#ffd7a1", 7, 16);
  addPoint(40, 6.5, 10, "#ffe2b8", 6, 18);
  addPoint(40, 0.4, 39, "#5ad0e6", 10, 18);
  addPoint(52.3, 1.2, 36.3, "#7be0c8", 6, 12);
  addPoint(32, 6, 27, "#ffcc88", 3, 12);
  addPoint(48, 6, 27, "#ffcc88", 3, 12);

  group.add(lights);
  return lights;
}

export function inspectEq(eq: Equipment): Inspectable {
  return {
    title: eq.name,
    lines: [`Thermal role: ${eq.thermal}`, eq.summary, ...eq.specs],
  };
}
