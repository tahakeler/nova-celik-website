import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { heat } from '@/lib/heat';
import { createStage, ease } from '@/lib/scene/stage';

const STEP = 0.54;
const GAP = 3.5;
const SCALE = 0.05;

export type Cell = { row: number; slot: number };
export type Terrain = { select: (cell: Cell) => void; dispose: () => void };

/**
 * One tower for every half hour, one row for every day.
 * `onLabel` gets the place of each label: first the rows, then the hours in `marks`.
 */
export function createTerrain(
  canvas: HTMLCanvasElement,
  rows: (number | null)[][],
  marks: number[],
  first: Cell,
  onPick: (cell: Cell) => void,
  onLabel: (index: number, x: number, y: number) => void
): Terrain {
  const slots = rows[0].length;
  const xOf = (slot: number) => (slot - (slots - 1) / 2) * STEP;
  const zOf = (row: number) => (row - (rows.length - 1) / 2) * GAP;
  const cells = rows.flatMap((row, r) => row.flatMap((kw, s) => (kw === null ? [] : [{ row: r, slot: s, kw }])));
  let picked = first;
  let grown = 0;

  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector3();
  const stage = createStage(canvas, {
    pose: { yaw: -22, pitch: 37, distance: 39, target: [0, 0.4, 0] },
    wide: 2.05,
    environment: 0.12,
    reach: { yaw: 65, pitch: [10, 80] },
    onFrame(t, d) {
      grown = Math.min(1, grown + d * 0.55);
      draw(d);
      beam.scale.y = 1 + 0.12 * Math.sin(t * 3);
    },
    onPlaced() {
      const edge = zOf(rows.length - 1) + 2;
      rows.forEach((_, r) => label(r, spot.set(xOf(0) - 1.5, 0, zOf(r))));
      marks.forEach((slot, i) => label(rows.length + i, spot.set(xOf(slot), 0, edge)));
    },
    onPoint(point) {
      if (!point) return;
      ray.setFromCamera(point, stage.camera);
      const hit = ray.intersectObject(towers)[0];
      if (hit?.instanceId === undefined) return;
      const { row, slot } = cells[hit.instanceId];
      if (row !== picked.row || slot !== picked.slot) onPick({ row, slot });
    },
  });
  const label = (index: number, at: THREE.Vector3) => {
    at.project(stage.camera);
    onLabel(index, (at.x + 1) / 2, (1 - at.y) / 2);
  };
  const { scene } = stage;

  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x24346e, 1));
  const sun = new THREE.DirectionalLight(0xffffff, 3.1);
  sun.position.set(-16, 20, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 12, bottom: -12, near: 5, far: 60 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  const floor = new THREE.Mesh(
    new RoundedBoxGeometry(slots * STEP + 1.4, 0.4, rows.length * GAP + 0.6, 4, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x1b2a5c, roughness: 0.55 })
  );
  floor.position.y = -0.21;
  floor.receiveShadow = true;
  scene.add(floor);

  const shape = new RoundedBoxGeometry(STEP * 0.8, 1, 1.5, 3, 0.07);
  shape.translate(0, 0.5, 0);
  const towers = new THREE.InstancedMesh(shape, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 }), cells.length);
  towers.castShadow = true;
  towers.receiveShadow = true;
  towers.frustumCulled = false;
  scene.add(towers);
  // Picking uses the full height, before the towers have finished growing.
  towers.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);

  const beam = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  beam.rotation.x = Math.PI;
  scene.add(beam);

  const lift = cells.map(() => 0);
  const at = new THREE.Object3D();
  const tint = new THREE.Color();
  const white = new THREE.Color(0xffffff);
  const draw = (d: number) => {
    cells.forEach(({ row, slot, kw }, i) => {
      const on = row === picked.row && slot === picked.slot;
      lift[i] = ease(lift[i], on ? 1 : 0, 12, d);
      const wave = THREE.MathUtils.smoothstep(grown, (slot / slots) * 0.6, (slot / slots) * 0.6 + 0.4);
      at.position.set(xOf(slot), 0, zOf(row));
      at.scale.set(1 + lift[i] * 0.25, Math.max(0.02, kw * SCALE * wave), 1 + lift[i] * 0.12);
      at.updateMatrix();
      towers.setMatrixAt(i, at.matrix);
      const [r, g, b] = heat(kw);
      tint.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
      towers.setColorAt(i, tint.lerp(white, lift[i] * 0.3));
    });
    towers.instanceMatrix.needsUpdate = true;
    if (towers.instanceColor) towers.instanceColor.needsUpdate = true;
    const height = (rows[picked.row][picked.slot] ?? 0) * SCALE;
    beam.position.x = ease(beam.position.x, xOf(picked.slot), 14, d);
    beam.position.y = ease(beam.position.y, height + 0.85, 14, d);
    beam.position.z = ease(beam.position.z, zOf(picked.row), 14, d);
  };

  return {
    select(cell) {
      picked = cell;
      stage.refresh();
    },
    dispose: stage.dispose,
  };
}
