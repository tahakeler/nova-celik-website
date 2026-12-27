import * as THREE from 'three';
import { heat } from '@/lib/heat';
import { createStage, ease, sunlight } from '@/lib/scene/stage';

const STEP = 0.54;
const GAP = 3.3;
const SCALE = 0.047;
const HALF = 0.62;
const ROUND = 0.42;
const FINE = 10;

export type Cell = { row: number; slot: number };
export type Ridges = { select: (cell: Cell) => void; dispose: () => void };

/** Smooth curve through every value that never goes beyond its neighbours. */
export function smooth(values: number[], x: number) {
  const last = values.length - 1;
  const i = Math.min(last, Math.max(0, Math.floor(x)));
  const j = Math.min(last, i + 1);
  const u = Math.min(1, Math.max(0, x - i));
  return values[i] + (values[j] - values[i]) * u * u * (3 - 2 * u);
}

/** A rounded wall whose top follows the readings, coloured by power from the ground up. */
function wall(kw: number[]) {
  const around: [number, number][] = [];
  const RISE = 14;
  const ARC = 10;
  for (let i = 0; i <= RISE; i++) around.push([HALF, i / RISE]);
  for (let i = 1; i < ARC; i++) around.push([Math.cos((i / ARC) * Math.PI), 1 + Math.sin((i / ARC) * Math.PI)]);
  for (let i = RISE; i >= 0; i--) around.push([-HALF, i / RISE]);

  const length = kw.length * STEP;
  const steps = kw.length * FINE;
  const place: number[] = [];
  const paint: number[] = [];
  const tint = new THREE.Color();
  for (let s = 0; s <= steps; s++) {
    const along = (s / steps) * length;
    const top = smooth(kw, s / FINE - 0.5) * SCALE;
    // Both ends are rounded off like the top.
    const edge = Math.min(along, length - along);
    const pinch = edge < ROUND ? Math.sqrt(1 - (1 - edge / ROUND) ** 2) : 1;
    around.forEach(([side, up]) => {
      const body = Math.max(0.02, top - ROUND);
      const onTop = up > 1;
      const y = onTop ? body + (up - 1) * ROUND : up * body;
      const z = (onTop ? side * HALF : side) * (0.25 + 0.75 * pinch);
      place.push(along, y, z);
      const [r, g, b] = heat(y / SCALE);
      tint.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
      paint.push(tint.r, tint.g, tint.b);
    });
  }
  const n = around.length;
  const faces: number[] = [];
  for (let s = 0; s < steps; s++) {
    for (let i = 0; i < n - 1; i++) {
      const a = s * n + i;
      faces.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  }
  // Flat ends, with their own corners so the light breaks cleanly.
  [0, steps].forEach((s) => {
    const from = place.length / 3;
    for (let i = 0; i < n; i++) {
      const k = (s * n + i) * 3;
      place.push(place[k], place[k + 1], place[k + 2]);
      paint.push(paint[k], paint[k + 1], paint[k + 2]);
    }
    for (let i = 0; i < Math.floor(n / 2); i++) {
      const [a, b, c, d] = [from + i, from + i + 1, from + n - 1 - i, from + n - 2 - i];
      if (s === 0) faces.push(a, b, c, b, d, c);
      else faces.push(a, c, b, b, c, d);
    }
  });
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/**
 * One ridge for every day. Breaks in the ridge are gaps in the recording.
 * `onLabel` gets the place of each label: first the rows, then the hours in `marks`.
 */
export function createRidges(
  canvas: HTMLCanvasElement,
  rows: (number | null)[][],
  marks: number[],
  first: Cell,
  onPick: (cell: Cell) => void,
  onLabel: (index: number, x: number, y: number) => void
): Ridges {
  const slots = rows[0].length;
  const xOf = (slot: number) => (slot - (slots - 1) / 2) * STEP;
  const zOf = (row: number) => (row - (rows.length - 1) / 2) * GAP;
  let picked = first;
  let grown = 0;

  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector3();
  const walls: THREE.Mesh[] = [];
  const stage = createStage(canvas, {
    pose: { yaw: -22, pitch: 34, distance: 38, target: [0, 0.6, 0] },
    wide: 2.05,
    environment: 0.3,
    reach: { yaw: 65, pitch: [10, 80] },
    onFrame(t, d) {
      grown += d;
      walls.forEach((node) => {
        const x = Math.min(1, Math.max(0, (grown - node.userData.row * 0.16) / 1.5));
        node.scale.y = Math.max(0.001, 1 - (1 - x) ** 4);
      });
      const height = (rows[picked.row][picked.slot] ?? 0) * SCALE;
      const speed = stage.still ? 1000 : 13;
      pin.position.x = ease(pin.position.x, xOf(picked.slot), speed, d);
      pin.position.y = ease(pin.position.y, height, speed, d);
      pin.position.z = ease(pin.position.z, zOf(picked.row), speed, d);
      ring.scale.setScalar(1 + 0.16 * Math.sin(t * 2.6));
    },
    onPlaced() {
      const edge = zOf(rows.length - 1) + 2;
      rows.forEach((_, r) => label(r, spot.set(xOf(0) - 1.5, 0, zOf(r))));
      marks.forEach((slot, i) => label(rows.length + i, spot.set(xOf(slot), 0, edge)));
    },
    onPoint(point) {
      if (!point) return;
      ray.setFromCamera(point, stage.camera);
      const hit = ray.intersectObjects(walls)[0];
      if (!hit) return;
      const { row, from, to } = hit.object.userData;
      const slot = Math.min(to, Math.max(from, Math.round(hit.point.x / STEP + (slots - 1) / 2)));
      if (row !== picked.row || slot !== picked.slot) onPick({ row, slot });
    },
  });
  const label = (index: number, at: THREE.Vector3) => {
    at.project(stage.camera);
    onLabel(index, (at.x + 1) / 2, (1 - at.y) / 2);
  };
  const { scene } = stage;

  scene.add(new THREE.HemisphereLight(0xe4eaff, 0x2a3c80, 1.15));
  scene.add(sunlight(0xffffff, 2.6, [-14, 22, 16], 18, 13));

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(slots * STEP + 1.6, rows.length * GAP + 1),
    new THREE.MeshStandardMaterial({ color: 0x1a2a5e, roughness: 0.6, transparent: true })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  // Thin lines at the labelled hours lead the eye from the scale to the ridges.
  marks.forEach((slot) => {
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(0.035, rows.length * GAP + 1),
      new THREE.MeshBasicMaterial({ color: 0x6f86d6, transparent: true, opacity: 0.5 })
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(xOf(slot), 0.012, 0);
    scene.add(line);
  });

  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  rows.forEach((row, r) => {
    let from = -1;
    for (let s = 0; s <= slots; s++) {
      const kw = s < slots ? row[s] : null;
      if (kw !== null && from < 0) from = s;
      if (kw === null && from >= 0) {
        const node = new THREE.Mesh(wall(row.slice(from, s) as number[]), skin);
        node.position.set(xOf(from) - STEP / 2, 0, zOf(r));
        node.castShadow = true;
        node.receiveShadow = true;
        node.userData = { row: r, from, to: s - 1 };
        walls.push(node);
        scene.add(node);
        from = -1;
      }
    }
  });

  const pin = new THREE.Group();
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 24), white);
  ball.position.y = 1.15;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 12), white);
  stem.position.y = 0.58;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 12, 64), white);
  ring.position.y = 1.15;
  pin.add(ball, stem, ring);
  pin.position.set(xOf(first.slot), 0, zOf(first.row));
  scene.add(pin);

  return {
    select(cell) {
      picked = cell;
      stage.refresh();
    },
    dispose: stage.dispose,
  };
}
