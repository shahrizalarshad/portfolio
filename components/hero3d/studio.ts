import {
  type Camera,
  Color,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  Texture,
  type WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

export const FPS = 25;

export const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function loadModel(name: string) {
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/3d/${name}.glb`);
}

// Lampu studio yang sama dengan render Blender, dijadikan pantulan.
// `ambient` rendah untuk pentas hitam, tinggi untuk latar terang.
export function studio(renderer: WebGLRenderer, ambient: number, power = 1) {
  const room = new Scene();
  room.background = new Color(ambient, ambient, ambient);
  const plane = new PlaneGeometry(1, 1);
  const box = (x: number, y: number, z: number, w: number, h: number, level: number) => {
    const v = level * power;
    const light = new Mesh(plane, new MeshBasicMaterial({ color: new Color(v, v, v) }));
    light.position.set(x, y, z);
    light.scale.set(w, h, 1);
    light.lookAt(0, 0, 0);
    room.add(light);
  };
  box(-7, 11, 9, 8, 8, 7);
  box(11, 5, -3, 2.5, 11, 12);
  box(-11, -1, -5, 2.5, 11, 8);
  box(5, -5, 14, 10, 6, 1.6);
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0.02);
  pmrem.dispose();
  room.traverse((o) => {
    if (o instanceof Mesh) (o.material as MeshBasicMaterial).dispose();
  });
  plane.dispose();
  return target;
}

// Beri laluan kepada scroll dan adegan lain antara kerja berat, supaya skrin tak terhenti.
export const breathe = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

// Sediakan shader dan tekstur sebelum adegan ditunjuk. Tanpa ini, frame pertama setiap objek tersekat.
export async function warm(renderer: WebGLRenderer, scene: Scene, camera: Camera) {
  await renderer.compileAsync(scene, camera);
  const maps = new Set<Texture>();
  scene.traverse((o) => {
    if (o instanceof Mesh && (o.material as MeshStandardMaterial).map) {
      maps.add((o.material as MeshStandardMaterial).map!);
    }
  });
  for (const map of maps) {
    await breathe();
    renderer.initTexture(map);
  }
  await breathe();
}

// Peranti perlahan: turunkan resolusi, bukan kelancaran. Kalau ia tak membantu, had itu datang dari
// browser (contohnya 30 fps dalam mod jimat kuasa), jadi pulangkan resolusi asal dan berhenti mencuba.
export function adaptive(renderer: WebGLRenderer, most: number) {
  const WINDOW = 45;
  let ratio = Math.min(window.devicePixelRatio, most);
  let sum = 0;
  let count = 0;
  let previous: { ratio: number; frame: number } | null = null;
  let settled = false;
  renderer.setPixelRatio(ratio);
  const change = (next: number) => {
    ratio = next;
    renderer.setPixelRatio(ratio);
  };
  return (dt: number) => {
    if (settled || dt <= 0 || dt >= 0.1) return;
    sum += dt;
    if (++count < WINDOW) return;
    const frame = sum / count;
    sum = count = 0;
    if (previous && frame > previous.frame * 0.88) {
      change(previous.ratio);
      settled = true;
    } else if (frame > 0.03 && ratio > 1) {
      previous = { ratio, frame };
      change(Math.max(1, ratio - 0.35));
    } else previous = null;
  };
}

export function sharpen(texture: Texture | null) {
  if (!texture) return;
  texture.anisotropy = 4;
  texture.magFilter = LinearFilter;
}
