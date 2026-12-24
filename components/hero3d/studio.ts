import {
  Color,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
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

export function sharpen(texture: Texture | null) {
  if (!texture) return;
  texture.anisotropy = 4;
  texture.magFilter = LinearFilter;
}
