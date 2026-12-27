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

export const canDraw3d = () => {
  if (typeof WebGL2RenderingContext === 'undefined') return false;
  const context = document.createElement('canvas').getContext('webgl2');
  context?.getExtension('WEBGL_lose_context')?.loseContext();
  return Boolean(context);
};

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
  const now = { yaw: goal.yaw, pitch: goal.pitch, distance: goal.distance, target: new THREE.Vector3(...goal.target) };
  const hand = { yaw: 0, pitch: 0 };
  /** A small lean towards the pointer. */
  let lean = 0;
  const offset = { x: 0, y: 0, atX: 0, atY: 0 };
  let width = 1;
  let height = 1;

  const place = (delta: number) => {
    const k = still ? 1000 : 3.2;
    const turn = hold && !still ? 14 : k;
    now.yaw = ease(now.yaw, goal.yaw + hand.yaw + lean, turn, delta);
    now.pitch = ease(now.pitch, Math.min(reach.pitch[1], Math.max(reach.pitch[0], goal.pitch + hand.pitch)), turn, delta);
    now.distance = ease(now.distance, goal.distance * fit(), k, delta);
    now.target.x = ease(now.target.x, goal.target[0], k, delta);
    now.target.y = ease(now.target.y, goal.target[1], k, delta);
    now.target.z = ease(now.target.z, goal.target[2], k, delta);
    offset.atX = ease(offset.atX, offset.x, k, delta);
    offset.atY = ease(offset.atY, offset.y, k, delta);
    const yaw = THREE.MathUtils.degToRad(now.yaw);
    const pitch = THREE.MathUtils.degToRad(now.pitch);
    camera.position.set(
      now.target.x + Math.sin(yaw) * Math.cos(pitch) * now.distance,
      now.target.y + Math.sin(pitch) * now.distance,
      now.target.z + Math.cos(yaw) * Math.cos(pitch) * now.distance
    );
    camera.lookAt(now.target);
    camera.setViewOffset(width, height, -offset.atX * width, -offset.atY * height, width, height);
  };

  const fit = () => Math.max(1, (options.wide * height) / width);

  let hold: { id: number; x: number; y: number; yaw: number; pitch: number; moved: boolean } | null = null;
  const point = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    return new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
  };
  const down = (event: PointerEvent) => {
    if (event.button !== 0) return;
    hold = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: hand.yaw, pitch: hand.pitch, moved: false };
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
    hand.yaw = Math.min(reach.yaw, Math.max(-reach.yaw, hold.yaw - dx * 0.32));
    // On touch, up and down belongs to scrolling the page.
    if (event.pointerType === 'mouse') hand.pitch = hold.pitch + dy * 0.2;
    wake();
  };
  const up = (event: PointerEvent) => {
    if (hold && !hold.moved && event.type === 'pointerup') options.onPoint?.(point(event), true);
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
  let ratio = 1;
  let slow = 0;
  const draw = (time: number) => {
    frame = 0;
    const gap = last ? time - last : 16;
    const delta = Math.min(0.05, gap / 1000);
    // Draws fewer pixels on devices that cannot keep up.
    slow = gap > 26 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 24 && ratio > 0.8) {
      slow = 0;
      ratio *= 0.8;
      renderer.setPixelRatio(ratio);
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

  const resize = new ResizeObserver(() => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    ratio = Math.min(window.devicePixelRatio || 1, width < 700 ? 2 : 1.75);
    renderer.setPixelRatio(ratio);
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
      wake();
    },
    shift(x, y) {
      offset.x = x;
      offset.y = y;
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
        mesh.geometry?.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((m) => m?.dispose());
      });
      room.dispose();
      renderer.dispose();
    },
  };
}
