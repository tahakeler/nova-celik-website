import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ServiceId } from '@/data/services';
import { demand, shapeOf, unpack } from '@/lib/curves';
import { createStage, ease, sunlight, type Pose } from '@/lib/scene/stage';

const COBALT = 0x1d4ed8;
const LEAF = 0x2f9a22;
const SUN = 0xffc53d;
const HOT = 0xff5a1f;
const COOL = 0x35a7ff;

const poses: Record<ServiceId, Pose> = {
  consulting: { yaw: -26, pitch: 27, distance: 72, target: [0, 2, 1] },
  hvac: { yaw: 30, pitch: 30, distance: 63, target: [4, 2.6, 0] },
  renewables: { yaw: 24, pitch: 34, distance: 62, target: [4, 2.6, 2] },
  monitoring: { yaw: -14, pitch: 24, distance: 72, target: [0, 4.4, 0] },
  automation: { yaw: -6, pitch: 27, distance: 62, target: [2, 4, 0] },
  compliance: { yaw: -4, pitch: 17, distance: 64, target: [0, 2.6, 4] },
};

/** Closer views for the services page, where each service has the screen to itself. */
const closePoses: Record<ServiceId, Pose> = {
  consulting: { yaw: -30, pitch: 25, distance: 62, target: [0, 2.4, 1] },
  hvac: { yaw: 38, pitch: 30, distance: 40, target: [8.6, 4.2, -2] },
  renewables: { yaw: 28, pitch: 31, distance: 40, target: [7.6, 1.6, 5] },
  monitoring: { yaw: -18, pitch: 18, distance: 60, target: [0, 5.2, 0] },
  automation: { yaw: -12, pitch: 20, distance: 44, target: [2, 4.6, -1] },
  compliance: { yaw: -22, pitch: 15, distance: 48, target: [-1, 2, 6] },
};

/** Where the clickable marker of each service floats. */
export const anchors: Record<ServiceId, [number, number, number]> = {
  consulting: [-12, 5.6, 5.5],
  hvac: [13.6, 6.2, -3.4],
  renewables: [10, 2.6, 6.6],
  monitoring: [-10.8, 12, -3.4],
  automation: [2, 3.2, 1.8],
  compliance: [0, 3.6, 11.6],
};

export type Factory = {
  show: (id: ServiceId) => void;
  shift: (x: number, y: number) => void;
  dispose: () => void;
};

type Marker = (id: ServiceId, x: number, y: number, visible: boolean) => void;

/** A white dot that fades out evenly, for glows and for the shade under things. */
function softDot() {
  const size = 128;
  const surface = document.createElement('canvas');
  surface.width = surface.height = size;
  const pen = surface.getContext('2d');
  if (pen) {
    const fade = pen.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (let i = 0; i <= 10; i++) fade.addColorStop(i / 10, `rgba(255,255,255,${((1 + Math.cos((Math.PI * i) / 10)) / 2) ** 1.3})`);
    pen.fillStyle = fade;
    pen.fillRect(0, 0, size, size);
  }
  return new THREE.CanvasTexture(surface);
}

/** A small industrial site. Each service has a strength from 0 to 1 that fades its own changes in. */
export function createFactory(canvas: HTMLCanvasElement, first: ServiceId, onMarker?: Marker): Factory {
  // Without markers this is the guided tour, which moves in closer.
  const views = onMarker ? poses : closePoses;
  let active = first;
  const on = Object.fromEntries(Object.keys(poses).map((id) => [id, id === first ? 1 : 0])) as Record<ServiceId, number>;
  const ids = Object.keys(poses) as ServiceId[];
  const beats: ((t: number, d: number) => void)[] = [];

  const spot = new THREE.Vector3();
  const stage = createStage(canvas, {
    pose: views[first],
    wide: 1.26,
    exposure: 1.02,
    environment: 0.42,
    onFrame(t, d) {
      ids.forEach((id) => (on[id] = ease(on[id], id === active ? 1 : 0, 3.4, d)));
      beats.forEach((beat) => beat(t, d));
    },
    onPlaced() {
      if (!onMarker) return;
      ids.forEach((id) => {
        spot.set(...anchors[id]).project(stage.camera);
        onMarker(id, (spot.x + 1) / 2, (1 - spot.y) / 2, spot.z < 1);
      });
    },
  });
  const { scene } = stage;

  const paint = (color: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...extra });
  /** Walls darken slightly towards the ground, as they do outdoors. */
  const grounded = (material: THREE.MeshStandardMaterial) => {
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vUp;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvUp = (modelMatrix * vec4(transformed, 1.0)).y;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vUp;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(0.76, 0.81, 0.95), vec3(1.0), smoothstep(-0.9, 3.4, vUp));');
    };
    return material;
  };
  const clay = grounded(paint(0xf4f6fe));
  const clayWarm = grounded(paint(0xe2e8f9));
  const steel = paint(0xb9c4e2, { roughness: 0.38, metalness: 0.45 });
  const navy = paint(0x1a2752, { roughness: 0.5 });
  const blue = paint(COBALT, { roughness: 0.42 });
  const glass = paint(0x7fa2ff, { roughness: 0.12, metalness: 0.2 });

  const add = <T extends THREE.Object3D>(node: T, x = 0, y = 0, z = 0, parent: THREE.Object3D = scene) => {
    node.position.set(x, y, z);
    parent.add(node);
    return node;
  };
  const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, cast = true) => {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  };
  /** A box standing on y, with softened edges. */
  const block = (w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D, r = 0.13) =>
    add(mesh(new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), material), x, y + h / 2, z, parent);
  const post = (radius: number, h: number, material: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D) =>
    add(mesh(new THREE.CylinderGeometry(radius, radius, h, 48), material), x, y + h / 2, z, parent);
  const tube = (points: [number, number, number][], radius: number, material: THREE.Material, tension = 0.5) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension);
    add(mesh(new THREE.TubeGeometry(curve, 160, radius, 16), material));
    return curve;
  };
  /** Beads of light that travel along a line. */
  const pulses = (curve: THREE.Curve<THREE.Vector3>, count: number, size: number, color: number, speed: number, strength: () => number) => {
    const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 20, 16), new THREE.MeshBasicMaterial({ color, toneMapped: false }), count);
    beads.frustumCulled = false;
    scene.add(beads);
    const at = new THREE.Object3D();
    beats.push((t) => {
      const s = strength();
      beads.visible = s > 0.02;
      if (!beads.visible) return;
      for (let i = 0; i < count; i++) {
        const u = (i / count + t * speed) % 1;
        curve.getPointAt(u, at.position);
        at.scale.setScalar(s * Math.min(1, Math.sin(u * Math.PI) * 4));
        at.updateMatrix();
        beads.setMatrixAt(i, at.matrix);
      }
      beads.instanceMatrix.needsUpdate = true;
    });
  };

  const blur = softDot();

  // Light
  scene.add(new THREE.HemisphereLight(0xffffff, 0xa9bdf5, 0.95));
  scene.add(sunlight(0xfff1d8, 2.7, [-20, 30, 22], 24, 22));

  // Ground
  block(36, 1.1, 26, clay, 0, -1.1, 1, undefined, 0.5);
  block(35.2, 0.06, 2.3, paint(0xc4cee9), 0, 0, 3.4, undefined, 0.03);
  for (let i = 0; i < 12; i++) block(1.1, 0.02, 0.12, clay, -15.4 + i * 2.8, 0.06, 3.4, undefined, 0.01);
  const grass = paint(0x74a268, { roughness: 0.95 });
  block(13.4, 0.12, 5.2, grass, 10, 0, 7.7, undefined, 0.06);
  block(6, 0.12, 3.2, grass, -13.4, 0, 8.6, undefined, 0.06);

  // Hall with an open front
  block(16, 0.12, 9, paint(0xdde5fb), 2, 0, -3, undefined, 0.04);
  block(16, 4.6, 0.25, clay, 2, 0, -7.4);
  block(0.25, 4.6, 9, clay, -5.9, 0, -3);
  block(0.25, 4.6, 9, clay, 9.9, 0, -3);
  for (let i = 0; i < 5; i++) block(0.32, 4.6, 0.32, clay, -5.85 + i * 3.93, 0, 1.34);
  const roof = add(new THREE.Group(), 0, 4.6, 0);
  block(16.3, 0.35, 0.5, blue, 2, -0.1, 1.4, roof);
  const tooth = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(4, 0), new THREE.Vector2(0.15, 1.9), new THREE.Vector2(0, 1.9)]);
  for (let i = 0; i < 4; i++) {
    const body = mesh(new THREE.ExtrudeGeometry(tooth, { depth: 8.9, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 5 }), clay);
    add(body, -6 + i * 4, 0.1, -7.4, roof);
    for (let k = 0; k < 4; k++) block(0.08, 1.15, 1.9, glass, -6.08 + i * 4, 0.45, -6.2 + k * 2.13, roof, 0.03);
  }
  beats.push(() => (roof.position.y = 4.6 + on.automation * 6.2));

  // Inside: lamps, machines, belt
  const lamps: THREE.MeshStandardMaterial[] = [];
  const machines: { material: THREE.MeshStandardMaterial; arm: THREE.Object3D; x: number }[] = [];
  [-3.4, 0.4, 4.2, 8].forEach((x) => {
    const lamp = paint(0xfff4d6, { emissive: SUN, emissiveIntensity: 1.6 });
    lamps.push(lamp);
    const bar = block(2, 0.14, 0.5, lamp, x - 0.4, 3.9, -2.6);
    bar.castShadow = false;
  });
  [-3.2, 1.6, 6.4].forEach((x) => {
    const light = paint(COBALT, { emissive: COBALT, emissiveIntensity: 0.4, roughness: 0.4 });
    block(2.5, 1.9, 2.1, clayWarm, x, 0.1, -5);
    block(1.5, 0.8, 0.1, light, x, 0.75, -3.94, undefined, 0.04);
    block(2.7, 0.3, 2.3, navy, x, 2, -5);
    const arm = add(new THREE.Group(), x, 2.6, -3.2);
    block(0.34, 1.1, 0.34, blue, 0, -1.1, 0, arm);
    block(0.9, 0.24, 0.7, navy, 0, -1.25, 0, arm);
    block(0.3, 0.3, 2.2, steel, 0, -0.1, -0.9, arm);
    machines.push({ material: light, arm, x });
  });
  block(14.8, 0.55, 1.35, navy, 2, 0.1, -1.5, undefined, 0.2);
  block(14.4, 0.1, 1.1, paint(0x3a4a80), 2, 0.62, -1.5, undefined, 0.04);
  const crates = Array.from({ length: 5 }, () => {
    const crate = add(new THREE.Group());
    block(0.95, 0.75, 0.85, paint(0xe9b872), 0, 0, 0, crate, 0.05);
    block(0.22, 0.77, 0.87, paint(0xfff1cf), 0, 0, 0, crate, 0.03);
    return crate;
  });
  beats.push((t) => {
    const places = crates.map((crate, i) => {
      const u = (i / crates.length + t * 0.045) % 1;
      crate.position.set(-4.8 + u * 13.6, 0.72, -1.5);
      crate.scale.setScalar(Math.min(1, Math.sin(u * Math.PI) * 9) || 0.001);
      return crate.position.x;
    });
    const near = (x: number) => Math.max(0, ...places.map((p) => 1 - Math.abs(p - x) / 1.7));
    machines.forEach((m) => {
      // With automation, a machine wakes for a crate and rests in between.
      const work = near(m.x);
      m.arm.position.y = 2.75 - Math.min(1, work * 1.6) * 0.42;
      m.material.emissiveIntensity = THREE.MathUtils.lerp(0.5, 0.05 + work * 2.4, on.automation);
      m.material.emissive.setHex(on.automation > 0.5 ? LEAF : COBALT);
    });
    lamps.forEach((lamp, i) => {
      const x = [-3.4, 0.4, 4.2, 8][i];
      lamp.emissiveIntensity = THREE.MathUtils.lerp(1.5, near(x) > 0.05 ? 2.2 : 0.05, on.automation);
    });
  });

  // Office
  block(5, 9, 6, clay, -10.8, 0, -3.4, undefined, 0.22);
  block(5.3, 0.4, 6.3, blue, -10.8, 9, -3.4);
  const opening = new THREE.Shape();
  opening.moveTo(-0.22, -0.52).lineTo(0.22, -0.52).quadraticCurveTo(0.36, -0.52, 0.36, -0.38);
  opening.lineTo(0.36, 0.38).quadraticCurveTo(0.36, 0.52, 0.22, 0.52);
  opening.lineTo(-0.22, 0.52).quadraticCurveTo(-0.36, 0.52, -0.36, 0.38);
  opening.lineTo(-0.36, -0.38).quadraticCurveTo(-0.36, -0.52, -0.22, -0.52);
  const panes = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(opening, { depth: 0.04, bevelEnabled: false, curveSegments: 8 }), paint(0xffffff, { roughness: 0.2, metalness: 0.1 }), 60);
  const pane = new THREE.Object3D();
  const tint = new THREE.Color();
  let n = 0;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 12; col++) {
      const front = col < 5;
      const left = col >= 5 && col < 11;
      if (!front && !left) continue;
      if (front) pane.position.set(-12.72 + col * 0.96, 1.5 + row * 1.6, -0.38);
      else pane.position.set(-13.32, 1.5 + row * 1.6, -5.75 + (col - 5) * 0.94);
      pane.rotation.y = front ? 0 : -Math.PI / 2;
      pane.updateMatrix();
      panes.setMatrixAt(n, pane.matrix);
      panes.setColorAt(n, tint.setHex((row * 7 + col * 5) % 4 === 0 ? 0xffdf8a : 0x6f93f5));
      n++;
    }
  }
  panes.count = n;
  scene.add(panes);
  block(1.5, 1.5, 0.2, navy, -10.8, 0, -0.32);

  // Annex, tanks and pipes
  block(5.4, 3.2, 7, clay, 13.6, 0, -3.6, undefined, 0.2);
  block(5.6, 0.25, 7.2, clayWarm, 13.6, 3.2, -3.6);
  for (let i = 0; i < 3; i++) block(1.2, 1.7, 0.1, steel, 11.9 + i * 1.7, 0, -0.08, undefined, 0.03);
  [-14.2, -11].forEach((x) => {
    post(1.3, 3.6, clayWarm, x, 0, 5.4 + 0.2);
    add(mesh(new THREE.SphereGeometry(1.3, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), clayWarm), x, 3.6, 5.6).scale.y = 0.45;
    const band = add(mesh(new THREE.TorusGeometry(1.32, 0.07, 16, 96), blue), x, 2.7, 5.6);
    band.rotation.x = Math.PI / 2;
  });
  tube([[-11, 1.1, 4.3], [-9, 1.1, 4.1], [-7.2, 1.1, 2.4], [-7, 1.1, 0.4], [-6, 1.1, -0.6]], 0.17, steel);

  // Cooling units with fans
  const coolMaterial = paint(0xe6ebfa);
  const fans: THREE.Object3D[] = [];
  const cooler = (x: number, y: number, z: number, size: number) => {
    block(size, size * 0.62, size, coolMaterial, x, y, z, undefined, 0.12);
    post(size * 0.42, 0.1, navy, x, y + size * 0.62, z);
    const fan = add(new THREE.Group(), x, y + size * 0.62 + 0.13, z);
    for (let i = 0; i < 5; i++) {
      const blade = mesh(new THREE.SphereGeometry(1, 24, 12), clay);
      blade.scale.set(size * 0.16, 0.035, size * 0.075);
      blade.position.x = size * 0.2;
      blade.rotation.x = 0.35;
      const holder = new THREE.Group();
      holder.rotation.y = (i * Math.PI * 2) / 5;
      holder.add(blade);
      fan.add(holder);
    }
    fan.add(mesh(new THREE.SphereGeometry(size * 0.07, 24, 16), clay));
    const guard = add(mesh(new THREE.TorusGeometry(size * 0.42, 0.06, 12, 64), clay), x, y + size * 0.62 + 0.1, z);
    guard.rotation.x = Math.PI / 2;
    fans.push(fan);
  };
  cooler(12.6, 3.45, -5.2, 2);
  cooler(14.8, 3.45, -5.2, 2);
  cooler(12.6, 3.45, -2.2, 2);
  cooler(14.8, 3.45, -2.2, 2);
  cooler(-10.8, 9.4, -3.4, 2.4);
  const plain = new THREE.Color(0xe6ebfa);
  const chilled = new THREE.Color(0x5e9bff);
  beats.push((_, d) => {
    fans.forEach((fan, i) => (fan.rotation.y += d * (i % 2 ? -1 : 1) * THREE.MathUtils.lerp(9, 2.4, on.hvac)));
    coolMaterial.color.lerpColors(plain, chilled, on.hvac);
  });
  const air = paint(COOL, { transparent: true, opacity: 0, roughness: 0.3 });
  beats.push(() => {
    air.opacity = on.hvac * 0.4;
    air.visible = on.hvac > 0.02;
  });
  (
    [
      [[12.6, 5.2, -2.2], [11, 7.6, -2], [8, 7.6, -2], [6.6, 5.4, -1.4], [6.2, 2.8, 0.6], [4, 1.4, 1.9]],
      [[12.6, 5.2, -5.2], [10.6, 8.7, -5], [5.4, 8.7, -4], [2.6, 6.8, -2.4], [1.6, 3, 0.8], [-0.6, 1.4, 1.9]],
      [[14.8, 5.2, -2.2], [16.6, 6.4, -1], [17, 4.4, 0.8], [15.8, 2, 1.5], [13.4, 1.2, 1.6]],
    ] as [number, number, number][][]
  ).forEach((points) => pulses(tube(points, 0.13, air), 9, 0.2, COOL, 0.13, () => on.hvac));

  // Solar field rises from the lawn
  const cells = paint(0x16307f, { roughness: 0.16, metalness: 0.35 });
  const field: { node: THREE.Group; delay: number }[] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      const node = add(new THREE.Group(), 5 + col * 2.5, 0.12, 6.5 + row * 2.5);
      const board = add(new THREE.Group(), 0, 1, 0, node);
      board.rotation.x = 0.5;
      block(2.2, 0.1, 1.7, clay, 0, -0.05, 0, board, 0.04);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) block(0.64, 0.05, 0.74, cells, -0.7 + a * 0.7, 0.05, -0.4 + b * 0.8, board, 0.02);
      post(0.08, 1, steel, 0, 0, 0, node);
      field.push({ node, delay: (row * 5 + col) / 14 });
    }
  }
  beats.push(() =>
    field.forEach(({ node, delay }) => {
      const s = THREE.MathUtils.smoothstep(on.renewables, delay * 0.8, delay * 0.8 + 0.35);
      node.visible = s > 0.01;
      node.scale.setScalar(Math.max(0.001, s));
      node.position.y = 0.12 - (1 - s) * 0.8;
    })
  );
  const feed = paint(SUN, { emissive: SUN, emissiveIntensity: 0.3, transparent: true, opacity: 0 });
  beats.push(() => {
    feed.opacity = on.renewables;
    feed.visible = on.renewables > 0.02;
  });
  pulses(tube([[10, 0.24, 5.6], [10, 0.24, 4], [9.4, 0.24, 2.4], [8, 0.3, 1.6], [6.4, 0.4, 0.4]], 0.09, feed), 9, 0.2, SUN, 0.24, () => on.renewables);

  // Grid supply
  const wood = paint(0x8391bd);
  [[-16.6, 10.6], [-9.6, 10.6]].forEach(([x, z]) => {
    post(0.13, 5.4, wood, x, 0, z);
    block(0.16, 0.16, 1.9, wood, x, 4.7, z, undefined, 0.04);
  });
  block(2.2, 1.6, 1.7, steel, -5.6, 0, 7.6, undefined, 0.12);
  block(0.8, 1.1, 0.12, blue, -5.6, 0.25, 8.47, undefined, 0.04);
  const wire = paint(0x47558c, { roughness: 0.5 });
  const supply = tube([[-16.6, 5, 10.6], [-13.1, 4.2, 10.6], [-9.6, 5, 10.6], [-7.4, 3.2, 9.2], [-5.6, 1.7, 7.6]], 0.05, wire);
  const line = tube([[-5.6, 0.16, 6.7], [-5.6, 0.16, 4], [-4.6, 0.16, 2.2], [-3.4, 0.2, 0.6]], 0.07, wire);
  // Fewer beads arrive when a service takes load off the grid.
  const draw = () => 1 - 0.45 * Math.max(on.renewables, on.hvac, on.automation);
  pulses(supply, 7, 0.17, SUN, 0.16, draw);
  pulses(line, 5, 0.17, SUN, 0.26, draw);

  // Audit: a scan passes over the site and leaves the waste glowing
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(25, 12),
    new THREE.MeshBasicMaterial({ color: COBALT, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  sheet.rotation.y = Math.PI / 2;
  add(sheet, 0, 6, 1);
  const waste = ([[-7, 1.1, 0.6], [14.8, 5.2, -2.2], [6.4, 2.6, -3.6], [-10.8, 6.3, -0.2], [-3.2, 4.2, -2.4]] as [number, number, number][]).map((p) => {
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 24), new THREE.MeshBasicMaterial({ color: HOT, transparent: true, depthTest: false }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: HOT, map: blur, transparent: true, depthWrite: false, depthTest: false }));
    core.renderOrder = 4;
    halo.renderOrder = 3;
    add(core, ...p);
    add(halo, ...p);
    return { core, halo, x: p[0] };
  });
  beats.push((t) => {
    const cycle = stage.still ? 1 : (t * 0.17) % 1;
    const x = -18 + Math.min(1, cycle / 0.55) * 36;
    sheet.position.x = x;
    sheet.material.opacity = on.consulting * (cycle < 0.55 ? 0.2 : 0);
    sheet.visible = sheet.material.opacity > 0.01;
    waste.forEach(({ core, halo, x: at }, i) => {
      const found = x > at ? on.consulting * (cycle > 0.92 && !stage.still ? (1 - cycle) / 0.08 : 1) : 0;
      core.visible = halo.visible = found > 0.02;
      const beat = 1 + 0.18 * Math.sin(t * 4 + i);
      core.scale.setScalar(found);
      halo.scale.setScalar(found * beat * 4.2 + 0.001);
      core.material.opacity = found;
      halo.material.opacity = found * 0.85;
    });
  });

  // Monitoring: sensors report to a hub above the site
  const hub = add(new THREE.Group(), 1, 10.8, -1);
  const dial = mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.4, 96), blue);
  dial.rotation.x = Math.PI / 2 - 0.3;
  hub.add(dial);
  const face = mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.1, 96), clay, false);
  face.rotation.x = Math.PI / 2 - 0.3;
  add(face, 0, 0.06, 0.2, hub);
  const needle = add(new THREE.Group(), 0, 0.09, 0.29, hub);
  needle.rotation.x = -0.3;
  const hand = block(0.12, 1, 0.06, paint(HOT), 0, -0.1, 0, needle, 0.02);
  hand.castShadow = false;
  beats.push((t) => {
    hub.visible = on.monitoring > 0.02;
    hub.scale.setScalar(Math.max(0.001, on.monitoring));
    needle.rotation.z = Math.sin(t * 1.3) * 0.5 + Math.sin(t * 3.1) * 0.16;
  });
  const thread = paint(COBALT, { transparent: true, opacity: 0 });
  beats.push(() => {
    thread.opacity = on.monitoring * 0.5;
    thread.visible = on.monitoring > 0.02;
  });
  ([[-5.6, 1.8, 7.6], [-11, 4.4, 5.6], [-10.8, 11.2, -3.4], [14.8, 5, -2.2], [6.4, 6.7, -3], [-3.2, 6.7, -3]] as [number, number, number][]).forEach((p, i) => {
    const pin = add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), new THREE.MeshBasicMaterial({ color: COBALT })), ...p);
    beats.push((t) => {
      pin.visible = on.monitoring > 0.02;
      pin.scale.setScalar(Math.max(0.001, on.monitoring * (1 + 0.22 * Math.sin(t * 3 + i))));
    });
    const top = Math.max(p[1], 10.8) + 1.4;
    pulses(tube([p, [p[0] * 0.8, top - 0.5, p[2] * 0.7], [p[0] * 0.35 + 0.6, top, p[2] * 0.3 - 0.6], [1, 11, -1.1]], 0.035, thread), 4, 0.14, COBALT, 0.3, () => on.monitoring);
  });

  // The day in 24 bars along the front edge: used, covered by sun, and saved
  const HOURS = 24;
  const bar = new RoundedBoxGeometry(0.92, 1, 0.92, 5, 0.13);
  bar.translate(0, 0.5, 0);
  const stack = (material: THREE.Material) => {
    const m = new THREE.InstancedMesh(bar, material, HOURS);
    m.castShadow = material !== ghost;
    m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const ghost = paint(LEAF, { transparent: true, opacity: 0.34, depthWrite: false });
  const used = stack(blue);
  const sunny = stack(paint(SUN));
  const saved = stack(ghost);
  const heights = shapeOf[first].slice();
  const limit = block(29.4, 0.12, 0.16, paint(LEAF, { emissive: LEAF, emissiveIntensity: 0.4 }), 0, 0, 12.35);
  limit.userData.moves = true;
  const at = new THREE.Object3D();
  const put = (m: THREE.InstancedMesh, i: number, from: number, to: number) => {
    at.position.set(-14.1 + i * 1.226, from, 11.8);
    at.scale.set(1, Math.max(0.001, to - from), 1);
    if (to - from < 0.02) at.scale.setScalar(0.0001);
    at.updateMatrix();
    m.setMatrixAt(i, at.matrix);
  };
  const SCALE = 0.031;
  beats.push((_, d) => {
    const goal = shapeOf[active];
    for (let i = 0; i < heights.length; i++) heights[i] = ease(heights[i], goal[i], 4 - (i % 49) * 0.03, d);
    const shape = unpack(heights);
    for (let h = 0; h < HOURS; h++) {
      const use = shape.use[h * 2 + 1] * SCALE;
      const solar = shape.solar[h * 2 + 1] * SCALE;
      put(used, h, 0, use - solar);
      put(sunny, h, use - solar, use);
      put(saved, h, use, demand[h * 2 + 1] * SCALE);
    }
    [used, sunny, saved].forEach((m) => (m.instanceMatrix.needsUpdate = true));
    limit.visible = on.compliance > 0.02;
    limit.scale.x = Math.max(0.001, on.compliance);
    limit.position.y = 62 * SCALE + 0.1;
  });

  // Life around the site
  const leaves = paint(0x4a8f45, { roughness: 0.9 });
  const trees = [[-15.6, 8.4, 1], [-13.6, 9.2, 0.8], [-11.8, 8.2, 1.1], [-16, 1, 0.9], [-16.2, -1.6, 1.1], [-16, -7, 1], [16.6, 1.2, 0.8], [-7.2, 9.4, 0.7]] as const;
  trees.forEach(([x, z, s]) => {
    post(0.12 * s, 0.9 * s, wood, x, 0, z);
    add(mesh(new THREE.SphereGeometry(0.95 * s, 40, 28), leaves), x, 1.6 * s, z);
    add(mesh(new THREE.SphereGeometry(0.65 * s, 36, 24), leaves), x + 0.35 * s, 2.35 * s, z);
  });
  // Soft shade where things meet the ground
  const shade = (w: number, d: number, x: number, z: number, strength = 0.4, parent: THREE.Object3D = scene) => {
    const patch = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ color: 0x24356f, map: blur, transparent: true, opacity: strength, depthWrite: false })
    );
    patch.rotation.x = -Math.PI / 2;
    return add(patch, x, 0.14, z, parent);
  };
  shade(10, 11.5, -10.8, -3.4, 0.55);
  shade(23, 14, 2, -3, 0.4);
  shade(10.5, 12, 13.6, -3.6, 0.5);
  shade(4.6, 4.6, -14.2, 5.6);
  shade(4.6, 4.6, -11, 5.6);
  shade(4.2, 3.6, -5.6, 7.6);
  shade(36, 3, 0, 11.8, 0.3);
  trees.forEach(([x, z, s]) => shade(3.2 * s, 3.2 * s, x, z, 0.45));

  const truck = add(new THREE.Group());
  shade(6, 3, 0.3, 0, 0.5, truck);
  block(3, 1.6, 1.4, clay, -0.5, 0.45, 0, truck);
  block(1.1, 1.25, 1.35, blue, 1.75, 0.4, 0, truck, 0.2);
  block(0.1, 0.5, 1.1, glass, 2.3, 1, 0, truck, 0.04);
  [-1.4, 0.2, 1.7].forEach((x) => {
    const wheel = add(mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.5, 40), navy), x, 0.4, 0, truck);
    wheel.rotation.x = Math.PI / 2;
  });
  beats.push((t) => {
    const u = stage.still ? 0.8 : (t * 0.055 + 0.3) % 1;
    truck.position.set(-15.4 + u * 31, 0.06, 3.35);
    truck.scale.setScalar(Math.max(0.001, Math.min(1, u * 14, (1 - u) * 14)));
  });

  // Parts that never move become one mesh per material, which is far quicker to draw.
  const fixed = new Map<THREE.Material, THREE.Mesh[]>();
  scene.children.forEach((node) => {
    const m = node as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !m.castShadow || m.userData.moves) return;
    const material = m.material as THREE.Material;
    fixed.set(material, [...(fixed.get(material) ?? []), m]);
  });
  fixed.forEach((meshes, material) => {
    if (meshes.length < 2) return;
    const parts = meshes.map((m) => {
      m.updateMatrix();
      const flat = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      return flat.applyMatrix4(m.matrix);
    });
    const joined = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    if (!joined) return;
    meshes.forEach((m) => {
      scene.remove(m);
      m.geometry.dispose();
    });
    add(mesh(joined, material));
  });

  return {
    show(id) {
      active = id;
      stage.look(views[id]);
    },
    shift: stage.shift,
    dispose: stage.dispose,
  };
}
