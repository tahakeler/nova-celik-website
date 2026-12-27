import * as THREE from 'three';
import { change } from '@/lib/estimate';
import { createStage, ease, sunlight } from '@/lib/scene/stage';

export type Coins = { show: (amount: number) => void; dispose: () => void };

const kinds = [
  { color: 0xffc233, radius: 1.3, thick: 0.4, x: -5.6, most: 48 },
  { color: 0xe9eefc, radius: 1.15, thick: 0.36, x: 0, most: 9 },
  { color: 0xf09a5b, radius: 0.98, thick: 0.32, x: 3, most: 9 },
  { color: 0x9cc4ff, radius: 0.8, thick: 0.28, x: 5.5, most: 9 },
];
/** Places for the stacks of ten million-baht coins. */
const piles = [[1.2, 0.4], [-1.7, 0.7], [-0.3, -2.1], [2.7, -2.1], [-3.2, -1.9]];

/** `onLabel` gets the place below each stack, and how strongly to show its label. */
export function createCoins(canvas: HTMLCanvasElement, amount: number, onLabel: (index: number, x: number, y: number, show: number) => void): Coins {
  let counts = change(amount);
  const pose = () => (counts[0] ? { yaw: 14, pitch: 22, distance: 27, target: [0.2, 1.6, 0] } : { yaw: 14, pitch: 20, distance: 17, target: [2.8, 1.1, 0] }) as { yaw: number; pitch: number; distance: number; target: [number, number, number] };
  const spot = new THREE.Vector3();
  const at = new THREE.Object3D();
  const strength = kinds.map(() => 0);

  const stage = createStage(canvas, {
    pose: pose(),
    wide: 1.3,
    environment: 0.95,
    reach: { yaw: 50, pitch: [8, 60] },
    onFrame(_, d) {
      stacks.forEach(({ mesh, lift, kind }, k) => {
        for (let i = 0; i < kind.most; i++) {
          const wanted = i < counts[k] ? 1 : 0;
          // Coins land one after another, and leave from the top.
          const ready = stage.still || (wanted ? i === 0 || i % 10 === 0 || lift[i - 1] > 0.35 : i === kind.most - 1 || lift[i + 1] < 0.65);
          if (ready) lift[i] = ease(lift[i], wanted, stage.still ? 1000 : 11, d);
          const s = lift[i];
          const pile = k === 0 ? piles[Math.floor(i / 10)] : [0, 0];
          at.position.set(kind.x + pile[0] + Math.sin(i * 2.4) * 0.045, (i % 10) * kind.thick + (1 - s) * 3.2, pile[1] + Math.cos(i * 1.7) * 0.045);
          at.scale.setScalar(s < 0.02 ? 0.0001 : Math.min(1, s * 1.6));
          at.updateMatrix();
          mesh.setMatrixAt(i, at.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
        strength[k] = ease(strength[k], counts[k] ? 1 : 0, stage.still ? 1000 : 9, d);
      });
    },
    onPlaced() {
      kinds.forEach((kind, k) => {
        spot.set(kind.x, 0, k === 0 ? 2.6 : kind.radius + 0.35).project(stage.camera);
        onLabel(k, (spot.x + 1) / 2, (1 - spot.y) / 2, strength[k]);
      });
    },
  });
  const { scene } = stage;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2f55d8, 1));
  scene.add(sunlight(0xfff4dc, 2.6, [-10, 18, 12], 13, 10));

  const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 96), new THREE.ShadowMaterial({ color: 0x0b2674, opacity: 0.55 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const stacks = kinds.map((kind) => {
    const { radius: r, thick: h } = kind;
    const e = h * 0.2;
    // Half a coin in profile: rounded rim, then a sunken face.
    const profile = ([[0, 0], [r - e, 0], [r - e * 0.3, e * 0.3], [r, e], [r, h - e], [r - e * 0.3, h - e * 0.3], [r - e, h], [r * 0.84, h], [r * 0.8, h - e * 0.7], [0, h - e * 0.7]] as const).map(([x, y]) => new THREE.Vector2(x, y));
    const mesh = new THREE.InstancedMesh(
      new THREE.LatheGeometry(profile, 80),
      new THREE.MeshStandardMaterial({ color: kind.color, metalness: 0.5, roughness: 0.3 }),
      kind.most
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, kind, lift: Array<number>(kind.most).fill(0) };
  });

  return {
    show(next) {
      const had = counts[0] > 0;
      counts = change(next);
      if (had !== counts[0] > 0) stage.look(pose());
      stage.refresh();
    },
    dispose: stage.dispose,
  };
}
