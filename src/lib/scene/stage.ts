import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { prefersReducedMotion } from '@/lib/motion';

export type Pose = {
  /** Degrees around the model, and above the ground. */
  yaw: number;
  pitch: number;
  distance: number;
  target: [number, number, number];
};

export type Stage = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  still: boolean;
  /** Turns the camera towards a new pose from wherever it is. */
  look: (pose: Pose) => void;
  /** Shares of the canvas to move the model by, to leave room for words. */
  shift: (x: number, y: number) => void;
  /** Asks for a new picture. Needed only when motion is reduced. */
  refresh: () => void;
  dispose: () => void;
};

type Options = {
  pose: Pose;
  exposure?: number;
  environment?: number;
  /** Largest turn by hand, in degrees either way. */
  reach?: { yaw: number; pitch: [number, number] };
  /** Below this width-to-height ratio the camera steps back to keep the model in view. */
  wide: number;
  onFrame: (seconds: number, delta: number) => void;
  /** Runs once the camera is in place, for anything pinned to the model. */
  onPlaced: () => void;
  /** Called with the pointer in -1 to 1 space, or null when it leaves. */
  onPoint?: (point: THREE.Vector2 | null, tapped: boolean) => void;
};

/** Moves a towards b at a rate that does not depend on the frame rate. */
export const ease = (a: number, b: number, speed: number, delta: number) => b + (a - b) * Math.exp(-speed * delta);

const MOST_PIXELS = 6_000_000;

type Spring = { at: number; speed: number };

/** Glides to a goal without a jerk at the start or an overshoot at the end. `time` is roughly how long it takes. */
export function glide(spring: Spring, goal: number, time: number, delta: number) {
  const omega = 2 / time;
  const x = omega * delta;
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const gap = spring.at - goal;
  const push = (spring.speed + omega * gap) * delta;
  spring.speed = (spring.speed - omega * push) * decay;
  spring.at = goal + (gap + push) * decay;
  return spring.at;
}

// Three rotates its few shadow samples per pixel, which shows up as grain. A fixed, denser set gives a smooth edge.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  /float phi = interleavedGradientNoise[\s\S]*?\) \* 0\.2;/,
  `shadow = 0.0;
  for ( int i = 0; i < 12; i ++ ) {
    shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 12, 0.0 ) * radius, shadowCoord.z ) );
  }
  shadow /= 12.0;`
);

/** Sunlight with a soft shadow over an area of the given half width and half depth. */
export function sunlight(color: number, strength: number, from: [number, number, number], wide: number, deep: number) {
  const sun = new THREE.DirectionalLight(color, strength);
  sun.position.set(...from);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -wide, right: wide, top: deep, bottom: -deep, near: 5, far: 80 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.07;
  sun.shadow.radius = 4;
  return sun;
}

/** Renderer, camera and hand control. Draws only while the canvas is on screen. */
export function createStage(canvas: HTMLCanvasElement, options: Options): Stage {
  const still = prefersReducedMotion();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = options.exposure ?? 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const maker = new THREE.PMREMGenerator(renderer);
  const room = maker.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = room.texture;
  scene.environmentIntensity = options.environment ?? 0.5;
  maker.dispose();

  const camera = new THREE.PerspectiveCamera(28, 1, 1, 300);
  const reach = options.reach ?? { yaw: 75, pitch: [8, 70] };
  let goal = options.pose;
  const spring = (at: number): Spring => ({ at, speed: 0 });
  const now = {
    yaw: spring(goal.yaw),
    pitch: spring(goal.pitch),
    distance: spring(goal.distance),
    target: goal.target.map(spring),
    offset: [spring(0), spring(0)],
  };
  const hand = { yaw: 0, pitch: 0, speed: 0 };
  /** A small lean towards the pointer. */
  let lean = 0;
  const offset = [0, 0];
  const centre = new THREE.Vector3();
  const spare = new THREE.Vector3();
  let width = 1;
  let height = 1;
  let settled = false;

  const place = (delta: number) => {
    // The first picture starts in place instead of gliding in from nowhere.
    const slow = still || !settled ? 0.0001 : 0.62;
    const turn = still || !settled ? 0.0001 : hold ? 0.09 : 0.55;
    if (!hold && !still) {
      // Keeps turning for a moment after letting go.
      hand.yaw = Math.min(reach.yaw, Math.max(-reach.yaw, hand.yaw + hand.speed * delta));
      hand.speed *= Math.exp(-3.2 * delta);
    }
    glide(now.yaw, goal.yaw + hand.yaw + lean, turn, delta);
    glide(now.pitch, Math.min(reach.pitch[1], Math.max(reach.pitch[0], goal.pitch + hand.pitch)), turn, delta);
    glide(now.distance, goal.distance * fit(), slow, delta);
    now.target.forEach((axis, i) => glide(axis, goal.target[i], slow, delta));
    now.offset.forEach((axis, i) => glide(axis, offset[i], slow, delta));
    settled = true;
    centre.set(now.target[0].at, now.target[1].at, now.target[2].at);
    const yaw = THREE.MathUtils.degToRad(now.yaw.at);
    const pitch = THREE.MathUtils.degToRad(now.pitch.at);
    spare.setFromSphericalCoords(now.distance.at, Math.PI / 2 - pitch, yaw);
    camera.position.copy(centre).add(spare);
    camera.lookAt(centre);
    camera.setViewOffset(width, height, -now.offset[0].at * width, -now.offset[1].at * height, width, height);
  };

  const fit = () => Math.max(1, (options.wide * height) / width);

  let hold: { id: number; x: number; y: number; yaw: number; pitch: number; moved: boolean; time: number } | null = null;
  const point = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    return new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
  };
  const down = (event: PointerEvent) => {
    if (event.button !== 0) return;
    hold = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: hand.yaw, pitch: hand.pitch, moved: false, time: event.timeStamp };
    hand.speed = 0;
    canvas.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent) => {
    if (!hold) {
      const at = point(event);
      if (!still && event.pointerType === 'mouse') lean = at.x * -4;
      options.onPoint?.(at, false);
      wake();
      return;
    }
    const dx = event.clientX - hold.x;
    const dy = event.clientY - hold.y;
    if (Math.hypot(dx, dy) > 6) hold.moved = true;
    if (!hold.moved) return;
    const before = hand.yaw;
    hand.yaw = Math.min(reach.yaw, Math.max(-reach.yaw, hold.yaw - dx * 0.32));
    const passed = Math.max(4, event.timeStamp - hold.time) / 1000;
    hold.time = event.timeStamp;
    hand.speed = hand.speed * 0.6 + ((hand.yaw - before) / passed) * 0.4;
    // On touch, up and down belongs to scrolling the page.
    if (event.pointerType === 'mouse') hand.pitch = Math.min(reach.pitch[1] - goal.pitch, Math.max(reach.pitch[0] - goal.pitch, hold.pitch + dy * 0.2));
    wake();
  };
  const up = (event: PointerEvent) => {
    if (hold && !hold.moved && event.type === 'pointerup') options.onPoint?.(point(event), true);
    // A pause before letting go means the visitor wants it to stay there.
    if (hold && event.timeStamp - hold.time > 80) hand.speed = 0;
    hold = null;
    wake();
  };
  const leave = () => {
    lean = 0;
    if (!hold) options.onPoint?.(null, false);
    wake();
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', leave);

  let frame = 0;
  let last = 0;
  let seconds = 0;
  let visible = false;
  /** Share of the full resolution. Only drops on devices that keep missing frames. */
  let quality = 1;
  let slow = 0;
  let step = 1 / 60;
  let shown = 0;
  const draw = (time: number) => {
    frame = 0;
    const gap = last ? time - last : 16;
    // Averaging the step hides small hiccups in the browser's timing.
    step += (Math.min(0.05, gap / 1000) - step) * 0.25;
    const delta = step;
    shown += 1;
    // Loading causes a few slow frames, so those do not count.
    slow = shown > 90 && gap > 30 && gap < 400 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 50 && quality > 0.7) {
      slow = 0;
      quality *= 0.84;
      sharpen();
    }
    last = time;
    seconds += delta;
    options.onFrame(still ? 0 : seconds, still ? 10 : delta);
    place(still ? 10 : delta);
    renderer.render(scene, camera);
    options.onPlaced();
    if (visible && !still) frame = requestAnimationFrame(draw);
  };
  const wake = () => {
    if (!frame && visible) frame = requestAnimationFrame(draw);
  };

  const sharpen = () => {
    // Ordinary screens get extra pixels too, so thin edges do not look jagged.
    const full = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
    // Very large windows get a cap on the total, which keeps movement fluid.
    const most = Math.sqrt(MOST_PIXELS / (width * height));
    renderer.setPixelRatio(Math.max(1, Math.min(full, most) * quality));
  };

  const resize = new ResizeObserver(() => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    sharpen();
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    wake();
  });
  resize.observe(canvas);
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    if (visible) wake();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  watch.observe(canvas);

  return {
    scene,
    camera,
    still,
    look(pose) {
      goal = pose;
      hand.yaw = 0;
      hand.pitch = 0;
      hand.speed = 0;
      wake();
    },
    shift(x, y) {
      offset[0] = x;
      offset[1] = y;
      wake();
    },
    refresh: wake,
    dispose() {
      cancelAnimationFrame(frame);
      visible = false;
      resize.disconnect();
      watch.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('pointerleave', leave);
      scene.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if ((node as THREE.InstancedMesh).isInstancedMesh) (node as THREE.InstancedMesh).dispose();
        mesh.geometry?.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((m) => m?.dispose());
      });
      room.dispose();
      renderer.dispose();
    },
  };
}
