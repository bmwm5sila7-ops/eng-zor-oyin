import * as THREE from 'three';
import {
  createClockDialTexture,
  createDocumentTexture,
  createPaintingTexture,
  createParquetFloorTexture,
  createPlasterWallTexture,
  createRugTexture,
  createWoodTexture,
} from './textures';
import { RoomId, RoomPuzzleState } from '../types/game';

export interface InteractableTarget {
  id: string;
  label: string;
  object: THREE.Object3D;
  focusPosition?: [number, number, number];
  focusTarget?: [number, number, number];
}

export interface RoomBuildResult {
  group: THREE.Group;
  interactables: InteractableTarget[];
  disposables: Array<{ dispose: () => void }>;
  update: (dt: number, elapsed: number, state: RoomPuzzleState) => void;
}

interface SharedMaterials {
  darkWood: THREE.MeshStandardMaterial;
  warmWood: THREE.MeshStandardMaterial;
  oakWood: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  warmGlow: THREE.MeshStandardMaterial;
  paper: THREE.MeshStandardMaterial;
}

function createMaterials(maxAnisotropy: number, isSoftwareGl: boolean, disposables: Array<{ dispose: () => void }>): SharedMaterials {
  const darkTex = createWoodTexture('#3b2416', '#1e1008', maxAnisotropy, 1, 1);
  const warmTex = createWoodTexture('#6b4226', '#3e210e', maxAnisotropy, 1, 1);
  const oakTex = createWoodTexture('#8a5a36', '#56331a', maxAnisotropy, 1, 1);
  disposables.push(darkTex, warmTex, oakTex);

  const darkWood = new THREE.MeshStandardMaterial({ map: darkTex, roughness: 0.58, metalness: 0.04 });
  const warmWood = new THREE.MeshStandardMaterial({ map: warmTex, roughness: 0.52, metalness: 0.05 });
  const oakWood = new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.48, metalness: 0.04 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xcfa24e, roughness: 0.24, metalness: 0.88 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2d34, roughness: 0.48, metalness: 0.78 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9c2cc, roughness: 0.22, metalness: 0.92 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe6b84d, roughness: 0.18, metalness: 0.94 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff,
    roughness: 0.08,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.68,
    transparent: true,
    opacity: isSoftwareGl ? 0.32 : 0.92,
    ior: 1.5,
    depthWrite: false,
  });
  const warmGlow = new THREE.MeshStandardMaterial({
    color: 0xffdf9e,
    emissive: 0xffb84d,
    emissiveIntensity: 1.3,
    roughness: 0.35,
  });
  const paper = new THREE.MeshStandardMaterial({ color: 0xede0c8, roughness: 0.85, metalness: 0.0 });

  disposables.push(darkWood, warmWood, oakWood, brass, iron, steel, gold, glass, warmGlow, paper);
  return { darkWood, warmWood, oakWood, brass, iron, steel, gold, glass, warmGlow, paper };
}

function tagInteractive(
  list: InteractableTarget[],
  object: THREE.Object3D,
  id: string,
  label: string,
  focusPosition?: [number, number, number],
  focusTarget?: [number, number, number]
) {
  object.traverse((child) => {
    child.userData.interactId = id;
    child.userData.interactLabel = label;
  });
  list.push({ id, label, object, focusPosition, focusTarget });
}

function setShadow(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function createRoomShell(
  opts: {
    wallBase: string;
    wallAccent: string;
    floorA: string;
    floorB: string;
    grout: string;
    rugPrimary: string;
    rugBorder: string;
    rugGold: string;
    ceilingColor: number;
    windowTint: number;
  },
  mats: SharedMaterials,
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const shell = new THREE.Group();
  const W = 9;
  const D = 9;
  const H = 3.8;

  const floorTex = createParquetFloorTexture(opts.floorA, opts.floorB, opts.grout, maxAnisotropy, 5);
  const wallTex = createPlasterWallTexture(opts.wallBase, opts.wallAccent, maxAnisotropy);
  const rugTex = createRugTexture(opts.rugPrimary, opts.rugBorder, opts.rugGold, maxAnisotropy);
  disposables.push(floorTex, wallTex, rugTex);

  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.56, metalness: 0.05 });
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86, metalness: 0.02 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: opts.ceilingColor, roughness: 0.9, metalness: 0.0 });
  const rugMat = new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92, metalness: 0.0 });
  disposables.push(floorMat, wallMat, ceilingMat, rugMat);

  // Floor
  const floorGeo = new THREE.PlaneGeometry(W, D);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.castShadow = false;
  shell.add(floor);

  // Center Rug (offset by +0.02 in Y so zero z-fighting)
  const rugGeo = new THREE.BoxGeometry(4.4, 0.02, 3.4);
  const rug = new THREE.Mesh(rugGeo, rugMat);
  rug.position.set(0, 0.012, 0.15);
  rug.receiveShadow = true;
  shell.add(rug);

  // Ceiling
  const ceilGeo = new THREE.PlaneGeometry(W, D);
  const ceiling = new THREE.Mesh(ceilGeo, ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  shell.add(ceiling);

  // 4 Walls
  const wallConfigs: Array<{ pos: [number, number, number]; rotY: number; w: number }> = [
    { pos: [0, H / 2, -D / 2], rotY: 0, w: W }, // Back
    { pos: [0, H / 2, D / 2], rotY: Math.PI, w: W }, // Front (Exit Door wall)
    { pos: [-W / 2, H / 2, 0], rotY: Math.PI / 2, w: D }, // Left
    { pos: [W / 2, H / 2, 0], rotY: -Math.PI / 2, w: D }, // Right
  ];

  const wallGeo = new THREE.PlaneGeometry(W, H);
  const wainscotGeo = new THREE.BoxGeometry(W, 0.92, 0.06);
  const baseboardGeo = new THREE.BoxGeometry(W, 0.14, 0.09);
  const crownGeo = new THREE.BoxGeometry(W, 0.16, 0.12);
  disposables.push(floorGeo, rugGeo, ceilGeo, wallGeo, wainscotGeo, baseboardGeo, crownGeo);

  wallConfigs.forEach((wc) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(...wc.pos);
    wGroup.rotation.y = wc.rotY;

    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.receiveShadow = true;
    wGroup.add(wallMesh);

    const wainscot = new THREE.Mesh(wainscotGeo, mats.darkWood);
    wainscot.position.set(0, -H / 2 + 0.46, 0.03);
    wainscot.receiveShadow = true;
    wGroup.add(wainscot);

    const baseboard = new THREE.Mesh(baseboardGeo, mats.darkWood);
    baseboard.position.set(0, -H / 2 + 0.07, 0.045);
    wGroup.add(baseboard);

    const crown = new THREE.Mesh(crownGeo, mats.darkWood);
    crown.position.set(0, H / 2 - 0.08, 0.06);
    wGroup.add(crown);

    shell.add(wGroup);
  });

  // Recessed Window on Right Wall (x = +4.46, z = 1.6)
  const winGroup = new THREE.Group();
  winGroup.position.set(4.44, 2.05, 1.5);
  winGroup.rotation.y = -Math.PI / 2;

  const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.85, 0.1), mats.darkWood);
  const paneMat = new THREE.MeshStandardMaterial({
    color: opts.windowTint,
    emissive: opts.windowTint,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  disposables.push(paneMat);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.6), paneMat);
  pane.position.z = 0.055;
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.65, 0.12), mats.darkWood);
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.05, 0.12), mats.darkWood);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.24), mats.darkWood);
  sill.position.set(0, -0.94, 0.06);
  winGroup.add(frameOuter, pane, mullionV, mullionH, sill);
  shell.add(winGroup);

  // Overhead Ceiling Chandelier (4-part composite)
  const chandelier = new THREE.Group();
  chandelier.position.set(0, H, 0);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 10), mats.brass);
  rod.position.y = -0.375;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 0.12, 16), mats.brass);
  hub.position.y = -0.78;
  chandelier.add(rod, hub);

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.03), mats.brass);
    arm.position.set(Math.cos(angle) * 0.28, -0.78, Math.sin(angle) * 0.28);
    arm.rotation.y = -angle;
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.16, 12), mats.warmGlow);
    shade.position.set(Math.cos(angle) * 0.54, -0.68, Math.sin(angle) * 0.54);
    chandelier.add(arm, shade);
  }
  shell.add(chandelier);

  return shell;
}

function createExitDoor(mats: SharedMaterials, doubleDoor = false): {
  group: THREE.Group;
  leftLeafPivot: THREE.Group;
  rightLeafPivot?: THREE.Group;
  lockBolt: THREE.Mesh;
} {
  const group = new THREE.Group();
  const doorW = doubleDoor ? 1.9 : 1.25;
  const doorH = 2.45;

  // Frame
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.28, 0.14, 0.18), mats.darkWood);
  topFrame.position.set(0, doorH + 0.07, 0);
  const leftFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH, 0.18), mats.darkWood);
  leftFrame.position.set(-doorW / 2 - 0.07, doorH / 2, 0);
  const rightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH, 0.18), mats.darkWood);
  rightFrame.position.set(doorW / 2 + 0.07, doorH / 2, 0);
  group.add(topFrame, leftFrame, rightFrame);

  const buildLeaf = (w: number, hingeSide: 'left' | 'right') => {
    const pivot = new THREE.Group();
    const xOffset = hingeSide === 'left' ? w / 2 : -w / 2;
    pivot.position.set(hingeSide === 'left' ? -w / 2 : w / 2, 0, 0);

    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, doorH, 0.09), mats.warmWood);
    slab.position.set(xOffset, doorH / 2, 0);
    pivot.add(slab);

    // Recessed molded panels (top & bottom)
    const pTop = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.85, 0.12), mats.darkWood);
    pTop.position.set(xOffset, 1.78, 0);
    const pBot = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.85, 0.12), mats.darkWood);
    pBot.position.set(xOffset, 0.68, 0);
    pivot.add(pTop, pBot);

    // Hinges
    [0.45, 1.25, 2.05].forEach((hy) => {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8), mats.brass);
      hinge.position.set(0, hy, 0.055);
      pivot.add(hinge);
    });

    // Brass handle & escutcheon
    const handleX = hingeSide === 'left' ? w - 0.14 : -w + 0.14;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.12), mats.brass);
    plate.position.set(handleX, 1.08, 0);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), mats.brass);
    knob.position.set(handleX, 1.12, 0.09);
    pivot.add(plate, knob);

    return pivot;
  };

  if (!doubleDoor) {
    const leftLeafPivot = buildLeaf(doorW, 'left');
    group.add(leftLeafPivot);
    const lockBolt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.13), mats.iron);
    lockBolt.position.set(doorW / 2 - 0.08, 1.0, 0.01);
    group.add(lockBolt);
    setShadow(group);
    return { group, leftLeafPivot, lockBolt };
  }

  const leftLeafPivot = buildLeaf(doorW / 2, 'left');
  leftLeafPivot.position.x = -doorW / 2;
  const rightLeafPivot = buildLeaf(doorW / 2, 'right');
  rightLeafPivot.position.x = doorW / 2;
  const lockBolt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.14), mats.gold);
  lockBolt.position.set(0, 1.12, 0.04);
  group.add(leftLeafPivot, rightLeafPivot, lockBolt);
  setShadow(group);
  return { group, leftLeafPivot, rightLeafPivot, lockBolt };
}

function createStudyDesk(mats: SharedMaterials, maxAnisotropy: number, disposables: Array<{ dispose: () => void }>) {
  const desk = new THREE.Group();
  const topW = 1.8;
  const topD = 0.95;
  const H = 0.78;

  // Tabletop
  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(topW, 0.07, topD), mats.oakWood);
  tabletop.position.y = H;
  desk.add(tabletop);

  // 4 Tapered Legs
  [
    [-topW / 2 + 0.1, -topD / 2 + 0.1],
    [topW / 2 - 0.1, -topD / 2 + 0.1],
    [-topW / 2 + 0.1, topD / 2 - 0.1],
    [topW / 2 - 0.1, topD / 2 - 0.1],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, H - 0.04, 0.09), mats.darkWood);
    leg.position.set(lx, (H - 0.04) / 2, lz);
    desk.add(leg);
  });

  // Apron & Right Pedestal
  const apron = new THREE.Mesh(new THREE.BoxGeometry(topW - 0.2, 0.18, topD - 0.18), mats.darkWood);
  apron.position.set(0, H - 0.12, 0);
  desk.add(apron);

  // Animated Left Drawer
  const drawerGroup = new THREE.Group();
  drawerGroup.position.set(-0.42, H - 0.12, 0);
  const drawerBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.72), mats.warmWood);
  const drawerFront = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.04), mats.oakWood);
  drawerFront.position.z = 0.37;
  const drawerPull = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8), mats.brass);
  drawerPull.rotation.z = Math.PI / 2;
  drawerPull.position.set(0, 0, 0.41);
  const cluePaper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.01, 0.24), mats.paper);
  cluePaper.position.set(0, 0.02, 0.1);
  drawerGroup.add(drawerBox, drawerFront, drawerPull, cluePaper);
  desk.add(drawerGroup);

  // Classic Desk Lamp
  const lamp = new THREE.Group();
  lamp.position.set(0.6, H + 0.035, -0.2);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 16), mats.brass);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.36, 10), mats.brass);
  lampStem.position.y = 0.19;
  const shadeMat = new THREE.MeshStandardMaterial({
    color: 0x1e5c42,
    emissive: 0x3b8a5c,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  disposables.push(shadeMat);
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.17, 0.16, 16), shadeMat);
  lampShade.position.set(-0.06, 0.38, 0);
  lamp.add(lampBase, lampStem, lampShade);
  desk.add(lamp);

  // Open Journal on tabletop
  const docTex = createDocumentTexture(
    "ME'MOR KUNDALIGI",
    [
      '1. Javondagi kitoblar:',
      '   3 Qizil · 5 Yashil · 1 Oltin',
      '2. Rasm ortida seyf bor.',
      '3. Soat raqamlari muhim.',
    ],
    maxAnisotropy
  );
  disposables.push(docTex);
  const journalMat = new THREE.MeshStandardMaterial({ map: docTex, roughness: 0.85 });
  disposables.push(journalMat);
  const journal = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.025, 0.28), journalMat);
  journal.position.set(-0.15, H + 0.045, 0.08);
  journal.rotation.y = 0.18;
  desk.add(journal);

  setShadow(desk);
  return { desk, drawerGroup, journal, cluePaper };
}

function createBookshelf(
  mats: SharedMaterials,
  disposables: Array<{ dispose: () => void }>,
  options: { withCountableColors?: boolean; withLooseBook?: boolean }
) {
  const shelf = new THREE.Group();
  const W = 1.9;
  const H = 2.35;
  const D = 0.44;

  const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.04), mats.darkWood);
  back.position.set(0, H / 2, -D / 2 + 0.02);
  const leftSide = new THREE.Mesh(new THREE.BoxGeometry(0.07, H, D), mats.darkWood);
  leftSide.position.set(-W / 2 + 0.035, H / 2, 0);
  const rightSide = new THREE.Mesh(new THREE.BoxGeometry(0.07, H, D), mats.darkWood);
  rightSide.position.set(W / 2 - 0.035, H / 2, 0);
  const topCrown = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, 0.1, D + 0.06), mats.warmWood);
  topCrown.position.set(0, H + 0.02, 0.02);
  shelf.add(back, leftSide, rightSide, topCrown);

  [0.12, 0.68, 1.24, 1.8].forEach((sy) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.05, D - 0.02), mats.warmWood);
    plank.position.set(0, sy, 0);
    shelf.add(plank);
  });

  // Colored leather book materials
  const redBookMat = new THREE.MeshStandardMaterial({ color: 0x9b2c2c, roughness: 0.72 });
  const greenBookMat = new THREE.MeshStandardMaterial({ color: 0x226846, roughness: 0.72 });
  const goldBookMat = new THREE.MeshStandardMaterial({ color: 0xd9a944, roughness: 0.35, metalness: 0.4 });
  const navyBookMat = new THREE.MeshStandardMaterial({ color: 0x253c59, roughness: 0.75 });
  disposables.push(redBookMat, greenBookMat, goldBookMat, navyBookMat);

  let looseBook: THREE.Mesh | null = null;

  if (options.withCountableColors) {
    // 3 Red books on top shelf (y=1.83)
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.24), redBookMat);
      b.position.set(-0.68 + i * 0.09, 1.99, 0.02);
      shelf.add(b);
    }
    // 5 Green books
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.24), greenBookMat);
      b.position.set(-0.15 + i * 0.09, 1.98, 0.02);
      shelf.add(b);
    }
    // 1 Gold book
    const gb = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.25), goldBookMat);
    gb.position.set(0.55, 2.0, 0.02);
    shelf.add(gb);
  } else {
    // Assorted library books on top shelf
    const palette = [redBookMat, navyBookMat, greenBookMat, redBookMat, navyBookMat];
    for (let i = 0; i < 10; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.3 + (i % 3) * 0.03, 0.24), palette[i % palette.length]);
      b.position.set(-0.7 + i * 0.1, 1.98, 0.02);
      shelf.add(b);
    }
  }

  // Middle & lower books
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.28 + (i % 2) * 0.04, 0.23), i % 2 === 0 ? navyBookMat : redBookMat);
    b.position.set(-0.68 + i * 0.09, 0.85, 0.02);
    shelf.add(b);
  }

  if (options.withLooseBook) {
    looseBook = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.25), goldBookMat);
    looseBook.position.set(0.38, 1.44, 0.1); // protruding slightly
    shelf.add(looseBook);
  }

  setShadow(shelf);
  return { shelf, looseBook };
}

function createChest(mats: SharedMaterials, accentMat: THREE.Material) {
  const chest = new THREE.Group();
  const W = 0.95;
  const H = 0.42;
  const D = 0.56;

  // Base box
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), mats.warmWood);
  body.position.y = H / 2;
  chest.add(body);

  // Metal corner bands
  [-W / 2 + 0.06, W / 2 - 0.06].forEach((bx) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.05, H + 0.02, D + 0.02), accentMat);
    band.position.set(bx, H / 2, 0);
    chest.add(band);
  });

  // Lock clasp on front
  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.04), mats.brass);
  lockPlate.position.set(0, H - 0.05, D / 2 + 0.015);
  chest.add(lockPlate);

  // Hinged Lid Pivot at back top edge
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, H, -D / 2);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, 0.14, D + 0.03), mats.darkWood);
  lid.position.set(0, 0.07, D / 2);
  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.04, 0.06), accentMat);
  lidTrim.position.set(0, 0.14, D / 2);
  lidPivot.add(lid, lidTrim);
  chest.add(lidPivot);

  setShadow(chest);
  return { chest, lidPivot };
}

function createKeyMesh(mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 8, 16), mat);
  bow.rotation.x = Math.PI / 2;
  bow.position.z = -0.05;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.11, 8), mat);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = 0.02;
  const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.01, 0.024), mat);
  teeth.position.set(0.012, 0, 0.065);
  g.add(bow, shaft, teeth);
  setShadow(g);
  return g;
}

function createExtrudedGear(radius: number, teeth: number, thickness: number, mat: THREE.Material, disposables: Array<{ dispose: () => void }>) {
  const shape = new THREE.Shape();
  const innerR = radius * 0.78;
  const outerR = radius;
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.25;
    const a2 = a0 + step * 0.55;
    const a3 = a0 + step * 0.8;
    if (i === 0) shape.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    else shape.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, radius * 0.25, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.center();
  disposables.push(geo);

  const mesh = new THREE.Mesh(geo, mat);
  setShadow(mesh);
  return mesh;
}

export function buildRoom(
  roomId: RoomId,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): RoomBuildResult {
  const disposables: Array<{ dispose: () => void }> = [];
  const mats = createMaterials(maxAnisotropy, isSoftwareGl, disposables);
  const group = new THREE.Group();
  const interactables: InteractableTarget[] = [];

  if (roomId === 1) {
    // ═══════════════════════════════════════════════
    // ROOM 1: ME'MORNING KABINETI
    // ═══════════════════════════════════════════════
    const shell = createRoomShell(
      {
        wallBase: '#3c342e',
        wallAccent: '#2b241f',
        floorA: '#5a3a24',
        floorB: '#4a2e1b',
        grout: '#24140a',
        rugPrimary: '#6d2323',
        rugBorder: '#2a1616',
        rugGold: '#c99c4a',
        ceilingColor: 0x241d19,
        windowTint: 0x3b5878,
      },
      mats,
      maxAnisotropy,
      disposables
    );
    group.add(shell);

    // Exit Door (Front wall z = +4.42)
    const { group: doorGroup, leftLeafPivot: doorPivot, lockBolt: doorBolt } = createExitDoor(mats, false);
    doorGroup.position.set(0, 0, 4.42);
    doorGroup.rotation.y = Math.PI;
    group.add(doorGroup);
    tagInteractive(interactables, doorGroup, 'r1_exit_door', "Yog'och chiqish eshigi", [0, 1.5, 1.3], [0, 1.25, 4.35]);

    // Study Desk (Right side x=2.3, z=-0.6)
    const { desk, drawerGroup, journal, cluePaper } = createStudyDesk(mats, maxAnisotropy, disposables);
    desk.position.set(2.3, 0, -0.6);
    desk.rotation.y = -Math.PI / 2;
    group.add(desk);
    tagInteractive(interactables, drawerGroup, 'r1_desk_drawer', "Stol tortmasi", [0.45, 1.55, -0.35], [2.25, 0.72, -0.25]);
    tagInteractive(interactables, journal, 'r1_journal', "Me'mor kundaligi", [0.5, 1.6, -0.4], [2.2, 0.88, -0.5]);

    // Bookshelf (Left wall x=-4.22, z=-0.8)
    const { shelf } = createBookshelf(mats, disposables, { withCountableColors: true });
    shelf.position.set(-4.22, 0, -0.8);
    shelf.rotation.y = Math.PI / 2;
    group.add(shelf);
    tagInteractive(interactables, shelf, 'r1_bookshelf', 'Kitob javoni', [-1.5, 1.7, -0.8], [-4.2, 1.75, -0.8]);

    // Small Brass Desk Key on Bookshelf middle shelf
    const deskKey = createKeyMesh(mats.brass);
    deskKey.position.set(-4.08, 1.28, -0.4);
    deskKey.rotation.y = 0.5;
    group.add(deskKey);
    tagInteractive(interactables, deskKey, 'r1_desk_key', 'Tortma kaliti (Latun)', [-2.2, 1.45, -0.4], [-4.08, 1.28, -0.4]);

    // Wooden Chest (Left-front x=-2.3, z=1.6)
    const { chest, lidPivot: chestLid } = createChest(mats, mats.iron);
    chest.position.set(-2.3, 0, 1.6);
    chest.rotation.y = 0.55;
    group.add(chest);
    const chestInsidePlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.14), mats.brass);
    chestInsidePlate.position.set(0, 0.25, 0);
    chest.add(chestInsidePlate);
    tagInteractive(interactables, chest, 'r1_chest', "Yog'och sandiq", [-0.6, 1.35, 1.1], [-2.3, 0.35, 1.6]);

    // Wall Safe behind Sliding Painting (Back wall z=-4.4, x=-1.35)
    const safeGroup = new THREE.Group();
    safeGroup.position.set(-1.35, 1.65, -4.44);
    const safeBox = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.72, 0.16), mats.iron);
    const safeDoorPivot = new THREE.Group();
    safeDoorPivot.position.set(-0.38, 0, 0.08);
    const safeDoor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.64, 0.05), mats.steel);
    safeDoor.position.set(0.38, 0, 0);
    const safeDial = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16), mats.brass);
    safeDial.rotation.x = Math.PI / 2;
    safeDial.position.set(0.38, 0, 0.04);
    safeDoorPivot.add(safeDoor, safeDial);
    const exitKeyInsideSafe = createKeyMesh(mats.iron);
    exitKeyInsideSafe.scale.setScalar(1.35);
    exitKeyInsideSafe.position.set(0, -0.1, 0.02);
    safeGroup.add(safeBox, safeDoorPivot, exitKeyInsideSafe);
    setShadow(safeGroup);
    group.add(safeGroup);
    tagInteractive(interactables, safeGroup, 'r1_wall_safe', 'Yashirin temir seyf', [-1.35, 1.65, -1.9], [-1.35, 1.65, -4.4]);

    // Sliding Painting covering the Safe
    const artTex = createPaintingTexture('study', maxAnisotropy);
    disposables.push(artTex);
    const artMat = new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.65 });
    disposables.push(artMat);
    const painting = new THREE.Group();
    painting.position.set(-1.35, 1.68, -4.28);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.02, 0.07), mats.gold);
    const canvasMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.86), artMat);
    canvasMesh.position.z = 0.04;
    painting.add(frame, canvasMesh);
    setShadow(painting);
    group.add(painting);
    tagInteractive(interactables, painting, 'r1_painting', 'Devor rasmi (Surish mumkin)', [-1.35, 1.68, -1.8], [-1.35, 1.68, -4.28]);

    // Wall Clock (Back wall z=-4.4, x=+1.4) showing 2 and 9 highlighted in red
    const dialTex = createClockDialTexture('2', '9', maxAnisotropy);
    disposables.push(dialTex);
    const dialMat = new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.45 });
    disposables.push(dialMat);
    const clock = new THREE.Group();
    clock.position.set(1.4, 1.85, -4.36);
    const clockCase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 24), mats.darkWood);
    clockCase.rotation.x = Math.PI / 2;
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.39, 24), dialMat);
    clockFace.position.z = 0.075;
    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.22, 0.01), mats.iron);
    hourHand.position.set(0.08, 0.05, 0.085);
    hourHand.rotation.z = -Math.PI / 3;
    const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.31, 0.01), mats.iron);
    minHand.position.set(-0.12, 0.0, 0.09);
    minHand.rotation.z = Math.PI / 2;
    clock.add(clockCase, clockFace, hourHand, minHand);
    setShadow(clock);
    group.add(clock);
    tagInteractive(interactables, clock, 'r1_clock', 'Devor soati', [1.4, 1.85, -2.0], [1.4, 1.85, -4.35]);

    const update = (dt: number, _elapsed: number, s: RoomPuzzleState) => {
      deskKey.visible = !s.r1FoundDeskKey;
      drawerGroup.position.z = THREE.MathUtils.damp(drawerGroup.position.z, s.r1DeskDrawerOpen ? 0.34 : 0, 7, dt);
      cluePaper.visible = s.r1DeskDrawerOpen;
      chestLid.rotation.x = THREE.MathUtils.damp(chestLid.rotation.x, s.r1ChestOpen ? -1.45 : 0, 6, dt);
      chestInsidePlate.visible = s.r1ChestOpen;
      painting.position.x = THREE.MathUtils.damp(painting.position.x, s.r1PaintingSlid ? -2.75 : -1.35, 6, dt);
      safeDoorPivot.rotation.y = THREE.MathUtils.damp(safeDoorPivot.rotation.y, s.r1SafeOpen ? -1.85 : 0, 6, dt);
      exitKeyInsideSafe.visible = s.r1SafeOpen && !s.r1DoorUnlocked;
      doorBolt.position.x = THREE.MathUtils.damp(doorBolt.position.x, s.r1DoorUnlocked ? 0.36 : 0.54, 8, dt);
      doorPivot.rotation.y = THREE.MathUtils.damp(doorPivot.rotation.y, s.r1DoorUnlocked ? -1.45 : 0, 4.5, dt);
    };

    return { group, interactables, disposables, update };
  }

  if (roomId === 2) {
    // ═══════════════════════════════════════════════
    // ROOM 2: SOATSOZNING SIRLI USTAXONASI
    // ═══════════════════════════════════════════════
    const shell = createRoomShell(
      {
        wallBase: '#263840',
        wallAccent: '#1c2a30',
        floorA: '#543c2c',
        floorB: '#442f21',
        grout: '#1d140e',
        rugPrimary: '#244552',
        rugBorder: '#162930',
        rugGold: '#d1a354',
        ceilingColor: 0x1b262b,
        windowTint: 0x628ea8,
      },
      mats,
      maxAnisotropy,
      disposables
    );
    group.add(shell);

    // Exit Door
    const { group: doorGroup, leftLeafPivot: doorPivot, lockBolt: doorBolt } = createExitDoor(mats, false);
    doorGroup.position.set(0, 0, 4.42);
    doorGroup.rotation.y = Math.PI;
    group.add(doorGroup);
    tagInteractive(interactables, doorGroup, 'r2_exit_door', 'Temir qoplamali eshik', [0, 1.5, 1.3], [0, 1.25, 4.35]);

    // Workbench (Left x=-2.25, z=-1.2)
    const workbench = new THREE.Group();
    workbench.position.set(-2.25, 0, -1.2);
    workbench.rotation.y = Math.PI / 2;
    const wbTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.9), mats.oakWood);
    wbTop.position.y = 0.84;
    workbench.add(wbTop);
    [
      [-0.82, -0.35],
      [0.82, -0.35],
      [-0.82, 0.35],
      [0.82, 0.35],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.82, 0.1), mats.iron);
      leg.position.set(lx, 0.41, lz);
      workbench.add(leg);
    });
    const wbNoteTex = createDocumentTexture(
      'USTA QAYDI',
      [
        '1. Shisha shkaf kodi:',
        '   Devor chizmasida yozilgan.',
        '2. Uchta tishli g‘ildirakni',
        '   chap panelga o‘rnating.',
      ],
      maxAnisotropy
    );
    disposables.push(wbNoteTex);
    const wbNoteMat = new THREE.MeshStandardMaterial({ map: wbNoteTex, roughness: 0.85 });
    disposables.push(wbNoteMat);
    const wbNote = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.015, 0.28), wbNoteMat);
    wbNote.position.set(-0.25, 0.89, 0.08);
    workbench.add(wbNote);
    setShadow(workbench);
    group.add(workbench);
    tagInteractive(interactables, wbNote, 'r2_note', 'Usta yozuvi', [-0.4, 1.65, -1.0], [-2.25, 0.9, -1.0]);

    // Bronze Gear on Workbench
    const bronzeGearPickup = createExtrudedGear(0.16, 10, 0.035, mats.brass, disposables);
    bronzeGearPickup.rotation.x = Math.PI / 2;
    bronzeGearPickup.position.set(-2.15, 0.91, -1.65);
    group.add(bronzeGearPickup);
    tagInteractive(interactables, bronzeGearPickup, 'r2_gear_bronze', "Bronza tishli g'ildirak", [-0.5, 1.55, -1.65], [-2.15, 0.91, -1.65]);

    // Blueprint Painting on Back Wall (x=-1.6, y=1.85, z=-4.36) -> MODEL 1894
    const bpTex = createPaintingTexture('workshop', maxAnisotropy);
    disposables.push(bpTex);
    const bpMat = new THREE.MeshStandardMaterial({ map: bpTex, roughness: 0.6 });
    disposables.push(bpMat);
    const bpGroup = new THREE.Group();
    bpGroup.position.set(-1.6, 1.85, -4.36);
    const bpFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 0.06), mats.darkWood);
    const bpPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.94), bpMat);
    bpPlane.position.z = 0.035;
    bpGroup.add(bpFrame, bpPlane);
    setShadow(bpGroup);
    group.add(bpGroup);
    tagInteractive(interactables, bpGroup, 'r2_blueprint', 'Mexanizm chizmasi', [-1.6, 1.85, -2.0], [-1.6, 1.85, -4.36]);

    // Glass Display Cabinet (Back-right x=2.2, z=-3.8)
    const cabinet = new THREE.Group();
    cabinet.position.set(2.2, 0, -3.8);
    const cabBack = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, 0.05), mats.darkWood);
    cabBack.position.set(0, 1.1, -0.25);
    const cabLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 0.55), mats.darkWood);
    cabLeft.position.set(-0.62, 1.1, 0);
    const cabRight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 0.55), mats.darkWood);
    cabRight.position.set(0.62, 1.1, 0);
    const cabTop = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.08, 0.6), mats.warmWood);
    cabTop.position.set(0, 2.22, 0);
    const cabShelf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.04, 0.48), mats.warmWood);
    cabShelf.position.set(0, 1.15, 0);
    const cabBot = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.56), mats.darkWood);
    cabBot.position.set(0, 0.07, 0);
    cabinet.add(cabBack, cabLeft, cabRight, cabTop, cabShelf, cabBot);

    const cabLeftDoor = new THREE.Group();
    cabLeftDoor.position.set(-0.58, 1.15, 0.27);
    const glassL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.0, 0.025), mats.glass);
    glassL.position.set(0.28, 0, 0);
    cabLeftDoor.add(glassL);

    const cabRightDoor = new THREE.Group();
    cabRightDoor.position.set(0.58, 1.15, 0.27);
    const glassR = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.0, 0.025), mats.glass);
    glassR.position.set(-0.28, 0, 0);
    cabRightDoor.add(glassR);

    const silverKeyInCab = createKeyMesh(mats.steel);
    silverKeyInCab.scale.setScalar(1.3);
    silverKeyInCab.position.set(-0.22, 1.21, 0.02);
    const steelGearInCab = createExtrudedGear(0.16, 10, 0.035, mats.steel, disposables);
    steelGearInCab.rotation.x = Math.PI / 2;
    steelGearInCab.position.set(0.24, 1.21, 0.02);
    cabinet.add(cabLeftDoor, cabRightDoor, silverKeyInCab, steelGearInCab);
    setShadow(cabinet);
    group.add(cabinet);
    tagInteractive(interactables, cabinet, 'r2_cabinet', 'Shisha shkaf (Kodli qulf)', [1.1, 1.55, -1.6], [2.2, 1.3, -3.8]);

    // Brass Chest (Right-front x=2.4, z=1.4)
    const { chest: brassChest, lidPivot: brassChestLid } = createChest(mats, mats.brass);
    brassChest.position.set(2.4, 0, 1.4);
    brassChest.rotation.y = -0.6;
    const goldGearInChest = createExtrudedGear(0.16, 10, 0.035, mats.gold, disposables);
    goldGearInChest.rotation.x = Math.PI / 2;
    goldGearInChest.position.set(0, 0.28, 0);
    brassChest.add(goldGearInChest);
    group.add(brassChest);
    tagInteractive(interactables, brassChest, 'r2_chest', 'Latun sandiq', [0.7, 1.35, 1.0], [2.4, 0.35, 1.4]);

    // Clockwork Wall Panel (Left wall x=-4.38, y=1.65, z=0.5)
    const cwPanel = new THREE.Group();
    cwPanel.position.set(-4.38, 1.65, 0.5);
    cwPanel.rotation.y = Math.PI / 2;
    const cwBoard = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 0.08), mats.darkWood);
    cwPanel.add(cwBoard);

    // 3 Axles + Mounted Spinning Gears
    const axlePositions: Array<[number, number]> = [
      [-0.45, 0.2],
      [0.0, 0.2],
      [0.45, 0.2],
    ];
    axlePositions.forEach(([ax, ay]) => {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 12), mats.iron);
      pin.rotation.x = Math.PI / 2;
      pin.position.set(ax, ay, 0.06);
      cwPanel.add(pin);
    });

    const mountedBronze = createExtrudedGear(0.24, 12, 0.04, mats.brass, disposables);
    mountedBronze.position.set(-0.45, 0.2, 0.09);
    const mountedSteel = createExtrudedGear(0.24, 12, 0.04, mats.steel, disposables);
    mountedSteel.position.set(0.0, 0.2, 0.09);
    const mountedGold = createExtrudedGear(0.24, 12, 0.04, mats.gold, disposables);
    mountedGold.position.set(0.45, 0.2, 0.09);

    // Lower Compartment Drawer that pops out when all 3 gears spin
    const cwDrawer = new THREE.Group();
    cwDrawer.position.set(0, -0.38, 0.05);
    const cwBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.22), mats.brass);
    const exitKeyInCw = createKeyMesh(mats.gold);
    exitKeyInCw.position.set(0, 0.08, 0.05);
    cwDrawer.add(cwBox, exitKeyInCw);

    cwPanel.add(mountedBronze, mountedSteel, mountedGold, cwDrawer);
    setShadow(cwPanel);
    group.add(cwPanel);
    tagInteractive(interactables, cwPanel, 'r2_clockwork', 'Soat mexanizmi paneli', [-1.6, 1.65, 0.5], [-4.3, 1.65, 0.5]);

    const update = (dt: number, elapsed: number, s: RoomPuzzleState) => {
      bronzeGearPickup.visible = !s.r2FoundBronzeGear;
      cabLeftDoor.rotation.y = THREE.MathUtils.damp(cabLeftDoor.rotation.y, s.r2CabinetOpen ? -1.75 : 0, 6, dt);
      cabRightDoor.rotation.y = THREE.MathUtils.damp(cabRightDoor.rotation.y, s.r2CabinetOpen ? 1.75 : 0, 6, dt);
      silverKeyInCab.visible = s.r2CabinetOpen && !s.r2ChestOpen;
      steelGearInCab.visible = s.r2CabinetOpen && !s.r2GearsPlaced.steel;

      brassChestLid.rotation.x = THREE.MathUtils.damp(brassChestLid.rotation.x, s.r2ChestOpen ? -1.45 : 0, 6, dt);
      goldGearInChest.visible = s.r2ChestOpen && !s.r2GearsPlaced.gold;

      mountedBronze.visible = s.r2GearsPlaced.bronze;
      mountedSteel.visible = s.r2GearsPlaced.steel;
      mountedGold.visible = s.r2GearsPlaced.gold;

      if (s.r2GearsPlaced.bronze && s.r2GearsPlaced.steel && s.r2GearsPlaced.gold) {
        mountedBronze.rotation.z = elapsed * 1.3;
        mountedSteel.rotation.z = -elapsed * 1.3;
        mountedGold.rotation.z = elapsed * 1.3;
      }

      cwDrawer.position.z = THREE.MathUtils.damp(cwDrawer.position.z, s.r2CompartmentOpen ? 0.26 : 0.03, 6, dt);
      exitKeyInCw.visible = s.r2CompartmentOpen && !s.r2DoorUnlocked;

      doorBolt.position.x = THREE.MathUtils.damp(doorBolt.position.x, s.r2DoorUnlocked ? 0.36 : 0.54, 8, dt);
      doorPivot.rotation.y = THREE.MathUtils.damp(doorPivot.rotation.y, s.r2DoorUnlocked ? -1.45 : 0, 4.5, dt);
    };

    return { group, interactables, disposables, update };
  }

  // ═══════════════════════════════════════════════
  // ROOM 3: SIRLI KUTUBXONA VA XAZINA XONASI
  // ═══════════════════════════════════════════════
  const shell = createRoomShell(
    {
      wallBase: '#2d1c24',
      wallAccent: '#1f1218',
      floorA: '#352b2a',
      floorB: '#28201f',
      grout: '#120d0d',
      rugPrimary: '#4d1b2c',
      rugBorder: '#240b14',
      rugGold: '#e0b354',
      ceilingColor: 0x191015,
      windowTint: 0x5c4b75,
    },
    mats,
    maxAnisotropy,
    disposables
  );
  group.add(shell);

  // Grand Double Vault Door
  const {
    group: doorGroup,
    leftLeafPivot: leftDoorPivot,
    rightLeafPivot: rightDoorPivot,
    lockBolt: vaultBolt,
  } = createExitDoor(mats, true);
  doorGroup.position.set(0, 0, 4.42);
  doorGroup.rotation.y = Math.PI;
  group.add(doorGroup);
  tagInteractive(interactables, doorGroup, 'r3_exit_door', "Katta qo'sh xazina eshigi", [0, 1.5, 1.3], [0, 1.3, 4.35]);

  // Grand Bookshelf with Loose Book (Left wall x=-4.22, z=-0.6)
  const { shelf: grandShelf, looseBook } = createBookshelf(mats, disposables, { withLooseBook: true });
  grandShelf.position.set(-4.22, 0, -0.6);
  grandShelf.rotation.y = Math.PI / 2;
  const hiddenChestKey = createKeyMesh(mats.brass);
  hiddenChestKey.scale.setScalar(1.25);
  hiddenChestKey.position.set(0.38, 1.3, 0.14);
  grandShelf.add(hiddenChestKey);
  group.add(grandShelf);
  tagInteractive(interactables, grandShelf, 'r3_bookshelf', 'Sirli kitob javoni', [-1.6, 1.65, -0.6], [-4.15, 1.45, -0.6]);

  // Ornate Chest (Left-front x=-2.2, z=1.8)
  const { chest: ornateChest, lidPivot: ornateLid } = createChest(mats, mats.gold);
  ornateChest.position.set(-2.2, 0, 1.8);
  ornateChest.rotation.y = 0.55;
  const prismGeo = new THREE.OctahedronGeometry(0.11, 0);
  disposables.push(prismGeo);
  const prismMat = new THREE.MeshPhysicalMaterial({
    color: 0x99e6ff,
    emissive: 0x1b5e7a,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.1,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.65 : 0.95,
  });
  disposables.push(prismMat);
  const prismInChest = new THREE.Mesh(prismGeo, prismMat);
  prismInChest.position.set(0, 0.3, 0);
  ornateChest.add(prismInChest);
  group.add(ornateChest);
  tagInteractive(interactables, ornateChest, 'r3_chest', 'Qimmatbaho sandiq', [-0.6, 1.35, 1.15], [-2.2, 0.35, 1.8]);

  // Archive Desk with Prism Pedestal Lamp (Right x=2.25, z=-0.8)
  const { desk: archiveDesk } = createStudyDesk(mats, maxAnisotropy, disposables);
  archiveDesk.position.set(2.25, 0, -0.8);
  archiveDesk.rotation.y = -Math.PI / 2;
  const pedestalMount = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.14, 16), mats.gold);
  pedestalMount.position.set(0.05, 0.88, -0.18);
  const placedPrism = new THREE.Mesh(prismGeo, prismMat);
  placedPrism.position.set(0.05, 1.06, -0.18);
  archiveDesk.add(pedestalMount, placedPrism);
  group.add(archiveDesk);
  tagInteractive(interactables, archiveDesk, 'r3_prism_pedestal', 'Arxiv stoli va prizma tagligi', [0.4, 1.55, -0.75], [2.25, 0.95, -0.8]);

  // Constellation Triptych Painting on Back Wall (x=0, y=2.25, z=-4.36)
  const constTex = createPaintingTexture('archive', maxAnisotropy);
  disposables.push(constTex);
  const constMat = new THREE.MeshStandardMaterial({
    map: constTex,
    roughness: 0.55,
    emissive: 0x000000,
    emissiveMap: constTex,
    emissiveIntensity: 0.0,
  });
  disposables.push(constMat);
  const triptych = new THREE.Group();
  triptych.position.set(0, 2.22, -4.36);
  const tripFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.25, 0.08), mats.gold);
  const tripArt = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 1.08), constMat);
  tripArt.position.z = 0.045;
  triptych.add(tripFrame, tripArt);
  setShadow(triptych);
  group.add(triptych);
  tagInteractive(interactables, triptych, 'r3_constellation', 'Yulduzlar xaritasi', [0, 2.0, -1.7], [0, 2.2, -4.35]);

  // Central Vault Pedestal Box (x=0, z=-2.6)
  const vaultPed = new THREE.Group();
  vaultPed.position.set(0, 0, -2.6);
  const pedCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.95, 12), mats.darkWood);
  pedCol.position.y = 0.475;
  const vaultBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.46), mats.iron);
  vaultBox.position.y = 1.08;
  const vaultLidPivot = new THREE.Group();
  vaultLidPivot.position.set(0, 1.22, -0.23);
  const vaultLid = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 0.48), mats.gold);
  vaultLid.position.set(0, 0.035, 0.23);
  vaultLidPivot.add(vaultLid);
  const masterKey = createKeyMesh(mats.gold);
  masterKey.scale.setScalar(1.45);
  masterKey.position.set(0, 1.24, 0);
  vaultPed.add(pedCol, vaultBox, vaultLidPivot, masterKey);
  setShadow(vaultPed);
  group.add(vaultPed);
  tagInteractive(interactables, vaultPed, 'r3_vault_box', 'Xazina qutisi (Kodli qulf)', [0, 1.55, -0.6], [0, 1.12, -2.6]);

  const update = (dt: number, elapsed: number, s: RoomPuzzleState) => {
    if (looseBook) {
      looseBook.position.z = THREE.MathUtils.damp(looseBook.position.z, s.r3LooseBookPulled ? 0.24 : 0.1, 6, dt);
    }
    hiddenChestKey.visible = s.r3LooseBookPulled && !s.r3ChestOpen;

    ornateLid.rotation.x = THREE.MathUtils.damp(ornateLid.rotation.x, s.r3ChestOpen ? -1.45 : 0, 6, dt);
    prismInChest.visible = s.r3ChestOpen && !s.r3PrismPlaced;

    placedPrism.visible = s.r3PrismPlaced;
    if (s.r3PrismPlaced) {
      placedPrism.rotation.y = elapsed * 0.85;
    }
    constMat.emissive.setHex(s.r3PrismPlaced ? 0xffd27d : 0x000000);
    constMat.emissiveIntensity = THREE.MathUtils.damp(constMat.emissiveIntensity, s.r3PrismPlaced ? 0.95 : 0, 4, dt);

    vaultLidPivot.rotation.x = THREE.MathUtils.damp(vaultLidPivot.rotation.x, s.r3VaultBoxOpen ? -1.45 : 0, 6, dt);
    masterKey.visible = s.r3VaultBoxOpen && !s.r3DoorUnlocked;

    vaultBolt.scale.x = THREE.MathUtils.damp(vaultBolt.scale.x, s.r3DoorUnlocked ? 0.2 : 1, 7, dt);
    leftDoorPivot.rotation.y = THREE.MathUtils.damp(leftDoorPivot.rotation.y, s.r3DoorUnlocked ? -1.35 : 0, 4.5, dt);
    if (rightDoorPivot) {
      rightDoorPivot.rotation.y = THREE.MathUtils.damp(rightDoorPivot.rotation.y, s.r3DoorUnlocked ? 1.35 : 0, 4.5, dt);
    }
  };

  return { group, interactables, disposables, update };
}
